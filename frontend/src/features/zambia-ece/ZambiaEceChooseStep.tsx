import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { useEffect, useRef, useState } from 'react';
import type { ModelProvider, ZambiaEceActivityPreview, ZambiaEceCatalogueRecord, ZambiaEcePack } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { drawSheetPictures, generateZambiaEcePack } from '../../lib/api/index.ts';
import { MuseWorking } from '../../components/MuseWorking.tsx';
import { describeError } from '../../lib/errors.ts';
import { ObjectPicture } from './ObjectPicture.tsx';
import { packPages } from './pack-pages.ts';
import { useChoiceStep } from '../../lib/useHashStep.ts';

type Level = 'class' | 'area' | 'activity' | 'pack';
const LEVELS: readonly Level[] = ['class', 'area', 'activity', 'pack'];
const QUESTIONS: Record<Exclude<Level, 'pack'>, string> = { class: 'Which class?', area: 'Which learning area?', activity: 'Which activity?' };
type Choice = { section: 'A' | 'B'; area: string; chosenId: string | null };
function readChoice(value: unknown): Choice | null {
  if (typeof value !== 'object' || value === null || !('section' in value) || (value.section !== 'A' && value.section !== 'B')
    || !('area' in value) || typeof value.area !== 'string' || !('chosenId' in value) || !(value.chosenId === null || typeof value.chosenId === 'string')) return null;
  return { section: value.section, area: value.area, chosenId: value.chosenId };
}
/** A big tappable card for one answer to a question, as in the Uganda studio. */
const PICK_CARD = 'flex min-h-20 w-full cursor-pointer flex-col items-start gap-1 rounded-card border-[1.5px] border-line-soft bg-surface p-5 text-left shadow-panel transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-action aria-pressed:border-action aria-pressed:bg-action-tint max-md:p-4';

export function ZambiaEceChooseStep({ records, previews, provider, onCreated, initialCompetenceId }: {
  records: ZambiaEceCatalogueRecord[]; previews: ZambiaEceActivityPreview[]; provider: ModelProvider | null; onCreated: (pack: ZambiaEcePack, pictureNotice?: string) => void; initialCompetenceId?: string;
}) {
  const initial = records.find((record) => record.id === initialCompetenceId);
  const [level, choice, setLevel] = useChoiceStep(LEVELS, 'pack', {
    section: initial?.section ?? 'A', chosenId: initial?.id ?? null,
    area: initial?.learningArea ?? records.find((record) => record.section === 'A')?.learningArea ?? '',
  }, readChoice);
  const { section, chosenId, area } = choice;
  const [phase, setPhase] = useState<'idle' | 'wording' | 'drawing'>('idle');
  const busy = phase !== 'idle';
  const drawing = phase === 'drawing';
  const prepared = useRef<ZambiaEcePack | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const [error, setError] = useState<string | null>(null);
  // One question per screen: class, learning area, activity, then the pack. An example pack is ready first.
  const available = records.filter((record) => record.section === section);
  const areas = [...new Set(available.map((record) => record.learningArea))];
  const areaRecords = available.filter((record) => record.learningArea === area);
  const selected = available.find((record) => record.id === chosenId) ?? areaRecords[0] ?? available[0];
  const ask = (next: Level) => setLevel(next);
  const previousLevel = useRef(level);
  useEffect(() => {
    if (previousLevel.current === level) return;
    previousLevel.current = level;
    const frame = requestAnimationFrame(() => { const heading = document.getElementById(level === 'pack' ? 'pack-title' : 'question-heading'); heading?.scrollIntoView?.({ block: 'start' }); heading?.focus({ preventScroll: true }); });
    return () => cancelAnimationFrame(frame);
  }, [level]);
  const chooseClass = (next: 'A' | 'B') => {
    const options = [...new Set(records.filter((record) => record.section === next).map((record) => record.learningArea))];
    // A class with one learning area skips that question.
    setLevel(options.length === 1 ? 'activity' : 'area', { section: next, chosenId: null, area: options.length === 1 ? options[0] ?? '' : '' });
  };
  const chooseArea = (next: string) => setLevel('activity', { ...choice, area: next, chosenId: null });
  const chooseActivity = (id: string) => setLevel('pack', { ...choice, chosenId: id });
  const previewFor = (id: string) => previews.find((item) => item.competenceId === id);
  const chosen = selected ? previewFor(selected.id) : undefined;
  const pages = packPages(chosen?.pictureSheet ?? true);
  const create = async () => {
    if (!selected || !provider || busy) return;
    const controller = new AbortController();
    request.current = controller;
    setPhase('wording'); setError(null); prepared.current = null;
    try {
      const result = await generateZambiaEcePack({ competenceId: selected.id, provider }, controller.signal);
      if (controller.signal.aborted) return;
      let pack = result.pack;
      let pictureNotice: string | undefined;
      prepared.current = pack;
      if (pack.provider === 'meta' && pack.learnerSheet.tasks.some((task) => task.kind === 'count-and-circle')) {
        setPhase('drawing');
        try {
          const pictures = await drawSheetPictures(pack, controller.signal);
          if (controller.signal.aborted) return;
          pack = { ...pack, learnerSheet: { ...pack.learnerSheet, rowPictures: pictures.rowPictures } };
          const refused = pictures.rows.find((row) => !row.accepted);
          if (refused) pictureNotice = `Some counting rows use backup icons. ${refused.message}`;
          else if (!pictures.rowPictures.length) pictureNotice = 'No Muse counting pictures were available. Backup icons are in use; you can try drawing again here.';
        } catch {
          if (controller.signal.aborted) return;
          pictureNotice = 'Muse counting pictures could not be drawn and checked. Backup icons are in use. Your pack is ready to review; you can try drawing again here.';
        }
      }
      if (!controller.signal.aborted) onCreated(pack, pictureNotice);
    }
    catch (cause) { if (!controller.signal.aborted) { const friendly = describeError(cause); setError(`${friendly.title}. ${friendly.detail}`); } }
    finally { if (!controller.signal.aborted) { setPhase('idle'); prepared.current = null; } }
  };
  const useBackup = () => {
    const pack = prepared.current;
    if (!pack) return;
    request.current?.abort(); setPhase('idle'); prepared.current = null;
    onCreated(pack, 'You continued with backup counting icons. You can draw the pictures with Muse here when ready.');
  };
  const cancel = () => { request.current?.abort(); setPhase('idle'); prepared.current = null; };
  const className = (value: 'A' | 'B') => value === 'A' ? 'Nursery' : 'Reception';
  const trail: { level: Level; label: string }[] = [
    { level: 'class', label: className(section) },
    ...(level !== 'class' && level !== 'area' && area ? [{ level: areas.length > 1 ? 'area' as const : 'class' as const, label: area }] : []),
    ...(level === 'pack' && selected ? [{ level: 'activity' as const, label: previewFor(selected.id)?.title ?? selected.exactCompetence }] : []),
  ];
  const previous: Level | null = level === 'pack' ? 'activity' : level === 'activity' ? areas.length > 1 ? 'area' : 'class' : level === 'area' ? 'class' : null;
  return <div>
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Choose an activity pack</h1><p>{level === 'pack' ? 'An activity is selected. Read its curriculum source and page list, then press Create activity pack.' : 'Choose the class, learning area and activity, one step at a time.'} Next, check and edit the pages before signing off and downloading.</p></div>
    {previous && <button className="button secondary mb-4" disabled={busy} onClick={() => ask(previous)}>Back to {previous === 'class' ? 'Class' : previous === 'area' ? 'Learning areas' : 'Activities'}</button>}
    {level !== 'pack' && <p className="text-sm text-ink-muted">Select an option to continue. Your current pack is kept.</p>}
    <nav aria-label="Your choices" className="mb-5">
      <ol className="m-0 flex list-none flex-wrap items-center gap-2 p-0 text-sm">
        {trail.map((step, index) => <li key={`${step.level}-${index}`} className="flex items-center gap-2">
          {index > 0 && <span className="text-line" aria-hidden="true">›</span>}
          <button type="button" className="min-h-11 cursor-pointer rounded-pill border-[1.5px] border-action bg-action-tint px-3 font-display font-bold text-action hover:bg-surface"
            aria-label={`Change ${step.level}: ${step.label}`} onClick={() => ask(step.level)}>{step.label}</button>
        </li>)}
      </ol>
    </nav>

    {level !== 'pack' && <section aria-labelledby="question-heading">
      <h2 id="question-heading" tabIndex={-1} className="mb-4 text-xl max-md:text-lg">{QUESTIONS[level]}</h2>
      {level === 'class' && <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Class">
        {(['A', 'B'] as const).map((value) => {
          const count = records.filter((record) => record.section === value).length;
          return <button key={value} type="button" className={PICK_CARD} aria-pressed={value === section} onClick={() => chooseClass(value)}>
            <strong className="font-display text-lg">{className(value)}</strong><span className="text-sm text-ink-muted">{value === 'A' ? '3–4 years' : '4–5 years'} · {count} activity {count === 1 ? 'pack' : 'packs'}</span>
          </button>;
        })}
      </div>}
      {level === 'area' && <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Learning area">
        {areas.map((value) => {
          const count = available.filter((record) => record.learningArea === value).length;
          return <button key={value} type="button" className={PICK_CARD} aria-pressed={value === area} onClick={() => chooseArea(value)}>
            <strong className="font-display text-lg">{value}</strong><span className="text-sm text-ink-muted">{count} activity {count === 1 ? 'pack' : 'packs'}</span>
          </button>;
        })}
      </div>}
      {level === 'activity' && <div className="grid gap-3 md:grid-cols-2" role="group" aria-label="Activity">
        {areaRecords.map((record) => {
          const preview = previewFor(record.id);
          return <button key={record.id} type="button" className={`${PICK_CARD} flex-row! items-center! gap-4!`} aria-pressed={record.id === selected?.id} onClick={() => chooseActivity(record.id)}>
            <span className="flex shrink-0 gap-1 rounded-control bg-official-bg p-2 text-official empty:hidden">{(preview?.iconKeys ?? []).map((key) => <ObjectPicture key={key} iconKey={key} size={40} />)}</span>
            <span className="flex min-w-0 flex-col gap-0.5"><strong className="font-display text-md">{preview?.title ?? record.exactCompetence}</strong><small>{preview?.purpose ?? record.learningArea}</small></span>
          </button>;
        })}
      </div>}
    </section>}

    {level === 'pack' && (!selected ? <section className="panel"><h2>Activity</h2><p className="message message-info">No activities yet for this class.</p></section> : <>
      <section className="panel" aria-labelledby="pack-title">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex shrink-0 gap-1 rounded-control bg-official-bg p-2 text-official empty:hidden">{(chosen?.iconKeys ?? []).map((key) => <ObjectPicture key={key} iconKey={key} size={48} />)}</span>
          <div className="min-w-0 flex-1"><h2 id="pack-title" tabIndex={-1} className="mb-1 scroll-mt-24 text-lg">{chosen?.title ?? selected.exactCompetence}</h2><p className="m-0 text-ink-muted">{chosen?.purpose ?? selected.learningArea}</p></div>
          <button type="button" className="button quiet" onClick={() => ask('activity')}>Choose another activity</button>
        </div>
      </section>
      <section className="panel grid gap-3" aria-labelledby="pack-contents-heading">
        {/* The materials change with each activity, so they lead; the page list is the same every time, so it is one line with the details folded away. */}
        <h2 id="pack-contents-heading" className="m-0 text-lg">{chosen ? 'Collect before the lesson' : 'What you get'}</h2>
        {chosen && <ul className="m-0 grid gap-1 pl-6">{chosen.materials.map((item) => <li key={item}>{item}</li>)}</ul>}
        <details className="rounded-control bg-surface-subtle px-3 open:pb-3">
          <summary className="flex min-h-11 cursor-pointer items-center gap-1 font-semibold">You will get {pages.length} pages to print: <span className="font-normal text-ink-muted">{pages.map((page) => page.name).join(' · ')}</span></summary>
          {chosen && !chosen.pictureSheet && <p className="field-help">This activity is done by speaking and doing, so there is no picture sheet.</p>}
          <ol className="m-0 grid list-none gap-2 p-0">{pages.map((page, index) => <li key={page.part} className="flex items-start gap-2"><span className="inline-grid h-6 w-6 flex-none place-items-center rounded-full bg-action text-sm font-bold text-on-action" aria-hidden="true">{index + 1}</span><div><strong>{page.name}</strong> <span>{page.help}</span></div></li>)}</ol>
        </details>
        {/* A details element does not lay its content out as a grid, so the spacing is margins. */}
        <details className="rounded-control border border-line-soft bg-surface-subtle px-4 open:pb-4 [&_.provenance]:mb-0 [&_.provenance]:mt-3">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Syllabus details</summary>
          <dl className="mb-0 mt-1 grid gap-2"><Detail term="Learning area">{selected.learningArea}</Detail><Detail term="Topic">{selected.topic.code} {selected.topic.exactName}</Detail><Detail term="Sub-topic">{selected.subTopic.code} {selected.subTopic.exactName}</Detail></dl>
          <ProvenanceBlock kind="official" label="Specific competence — exact syllabus wording" source={<span>{selected.source.title} ({selected.source.year}), printed pages {selected.source.printedPages.join('–')}</span>}><p>{selected.canonicalCode} {selected.exactCompetence}</p></ProvenanceBlock>
          <ProvenanceBlock kind="official" label="Expected standard — exact syllabus wording"><p>{selected.exactExpectedStandard}</p></ProvenanceBlock>
        </details>
      </section>
      <section className="panel" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-[1.5px] border-action-border bg-surface-subtle px-4 py-3">
          <div>
            <strong>Ready to build: {chosen?.title ?? selected.exactCompetence}</strong>
            <small>{selected.level} ({selected.ageBand}) · {pages.length} printable A4 pages including a take-home assignment</small>
          </div>
          <div className="flex flex-wrap gap-2 max-xs:w-full">
            {phase === 'wording' && <button className="button secondary" onClick={cancel}>Cancel</button>}
            <button className="button primary button-lg max-xs:w-full" disabled={busy || !provider} aria-busy={busy} onClick={() => void create()}><BusyButtonLabel busy={busy} pending={drawing ? 'Drawing and checking pictures…' : 'Creating activity pack…'}>Create activity pack</BusyButtonLabel></button>
          </div>
        </div>
        {!provider && <p className="field-help">Choose a drafting mode when the service is available.</p>}
        {provider === 'meta' && !busy && <p className="field-help">For counting sheets, Muse Image draws the pictures and SAM 3.1 checks the counts. Backup icons are used for rows that cannot be accepted.</p>}
        {drawing && <><MuseWorking title="Muse is drawing the counting pictures…" expected="The text is ready. Drawing and checking usually takes 20 to 40 seconds."
          steps={['Muse Image draws each counting row.', 'SAM 3.1 checks the count, separate objects, people and text.', 'Accepted drawings become the main pictures; other rows use backup icons.']}
          onCancel={cancel} />
          <button type="button" className="button secondary mt-3" onClick={useBackup}>Continue with backup icons</button></>}
        {error && <p className="message message-error" role="alert">{error}</p>}
      </section>
    </>)}
  </div>;
}

function Detail({ term, children }: { term: string; children: React.ReactNode }) {
  return <div className="grid gap-2 xs:grid-cols-[minmax(100px,140px)_minmax(0,1fr)] max-xs:gap-0"><dt className="font-semibold text-ink-muted">{term}</dt><dd className="m-0">{children}</dd></div>;
}
