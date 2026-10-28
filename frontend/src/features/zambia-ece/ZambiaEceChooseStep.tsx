import { useState } from 'react';
import type { ModelProvider, ZambiaEceActivityPreview, ZambiaEceCatalogueRecord, ZambiaEcePack } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { generateZambiaEcePack } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { ObjectPicture } from './ObjectPicture.tsx';
import { packPages } from './pack-pages.ts';

/** The Nursery and Reception choice: taller than the Uganda pills, with the ages underneath. */
const CLASS_OPTION = 'class-option flex min-h-[68px] min-w-[164px] flex-col items-start justify-center rounded-card text-md max-xs:min-w-0 max-xs:flex-1';
const SUMMARY_BOX = 'rounded-control border border-line-soft bg-surface-subtle px-4 py-3 [&_h3]:mb-2 [&_h3]:text-md [&_h3]:text-official';

export function ZambiaEceChooseStep({ records, previews, provider, onCreated }: {
  records: ZambiaEceCatalogueRecord[]; previews: ZambiaEceActivityPreview[]; provider: ModelProvider | null; onCreated: (pack: ZambiaEcePack) => void;
}) {
  const [section, setSection] = useState<'A' | 'B'>('A');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const available = records.filter((record) => record.section === section);
  const selected = available.find((record) => record.id === chosenId) ?? available[0];
  const previewFor = (id: string) => previews.find((item) => item.competenceId === id);
  const chosen = selected ? previewFor(selected.id) : undefined;
  const pages = packPages(chosen?.pictureSheet ?? true);
  const create = async () => {
    if (!selected || !provider || busy) return;
    const controller = new AbortController();
    setBusy(true); setError(null);
    try { onCreated((await generateZambiaEcePack({ competenceId: selected.id, provider }, controller.signal)).pack); }
    catch (cause) { const friendly = describeError(cause); setError(`${friendly.title}. ${friendly.detail}`); }
    finally { setBusy(false); }
  };
  return <div>
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Choose an activity pack</h1><p>Pick the class, then an activity. Each pack gives you pages to print for the lesson, the checklist and home.</p></div>
    <section className="panel" aria-labelledby="section-heading">
      <div className="panel-step-head">
        <span className="step-badge" aria-hidden="true">Step 1</span>
        <h2 id="section-heading">1. Class</h2>
      </div>
      <div className="class-picker mb-0" role="group" aria-label="Class">
        <button className={`${CLASS_OPTION}${section === 'A' ? ' selected' : ''}`} aria-pressed={section === 'A'} onClick={() => { setSection('A'); setChosenId(null); }}><strong>Nursery</strong><small className={section === 'A' ? 'text-on-action' : ''}>3–4 years</small></button>
        <button className={`${CLASS_OPTION}${section === 'B' ? ' selected' : ''}`} aria-pressed={section === 'B'} onClick={() => { setSection('B'); setChosenId(null); }}><strong>Reception</strong><small className={section === 'B' ? 'text-on-action' : ''}>4–5 years</small></button>
      </div>
    </section>
    {!selected ? <section className="panel"><h2>2. Activity</h2><p className="message message-info">No activities yet for this class.</p></section> : <>
      <section className="panel" aria-labelledby="pack-choice-heading">
        <div className="panel-step-head">
          <span className="step-badge" aria-hidden="true">Step 2</span>
          <h2 id="pack-choice-heading">2. Activity</h2>
        </div>
        <div className="grid gap-3" role="radiogroup" aria-labelledby="pack-choice-heading">{available.map((record) => {
          const preview = previewFor(record.id);
          const isSelected = record.id === selected.id;
          return <label key={record.id} className={`flex min-h-[92px] cursor-pointer items-center gap-4 rounded-card border-[1.5px] px-4 py-3 transition-[border-color,background-color,box-shadow] duration-150 hover:border-action hover:bg-surface-subtle has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-focus max-xs:items-start max-xs:gap-3 max-xs:p-3 ${isSelected ? 'border-[2.5px] border-action bg-action-tint shadow-[0_4px_12px_rgb(10_107_107_/_0.1)]' : 'border-line-soft bg-surface'}`}>
            <input type="radio" className="sr-only" name="zambia-competence" checked={isSelected} onChange={() => setChosenId(record.id)} />
            <span className="flex shrink-0 gap-1 rounded-control bg-official-bg p-2 text-official empty:hidden">{(preview?.iconKeys ?? []).map((key) => <ObjectPicture key={key} iconKey={key} size={42} />)}</span>
            <span className="flex min-w-0 flex-col gap-0.5"><strong className="text-md">{preview?.title ?? record.exactCompetence}</strong><small>{preview?.purpose ?? record.learningArea}</small><small className="text-sm font-semibold text-official">{record.learningArea}</small></span>
          </label>;
        })}</div>
      </section>
      <section className="panel grid gap-3" aria-labelledby="pack-contents-heading">
        <div className="panel-step-head mb-0">
          <span className="step-badge" aria-hidden="true">Step 3</span>
          <h2 id="pack-contents-heading">3. What you get and what you need</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={SUMMARY_BOX}>
            <h3>You will get {pages.length} pages to print</h3>
            {chosen && !chosen.pictureSheet && <p className="field-help">This activity is done by speaking and doing, so there is no picture sheet.</p>}
            <ol className="m-0 grid list-none gap-2 p-0">{pages.map((page, index) => <li key={page.part} className="flex items-start gap-2"><span className="inline-grid h-6 w-6 flex-none place-items-center rounded-full bg-action text-sm font-bold text-on-action" aria-hidden="true">{index + 1}</span><div><strong>{page.name}</strong> <span>{page.help}</span></div></li>)}</ol>
          </div>
          {chosen && <div className={SUMMARY_BOX}>
            <h3>Collect before the lesson</h3>
            <ul className="my-1 grid gap-1 pl-6">{chosen.materials.map((item) => <li key={item}>{item}</li>)}</ul>
          </div>}
        </div>
        <details className="border-t border-line-soft pt-3 open:grid open:gap-3 [&_.provenance]:m-0">
          <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Syllabus details</summary>
          <dl className="m-0 grid gap-2"><Detail term="Learning area">{selected.learningArea}</Detail><Detail term="Topic">{selected.topic.code} {selected.topic.exactName}</Detail><Detail term="Sub-topic">{selected.subTopic.code} {selected.subTopic.exactName}</Detail></dl>
          <ProvenanceBlock kind="official" label="Specific competence — exact syllabus wording" source={<span>{selected.source.title} ({selected.source.year}), printed pages {selected.source.printedPages.join('–')}</span>}><p>{selected.canonicalCode} {selected.exactCompetence}</p></ProvenanceBlock>
          <ProvenanceBlock kind="official" label="Expected standard — exact syllabus wording"><p>{selected.exactExpectedStandard}</p></ProvenanceBlock>
        </details>
      </section>
      <section className="panel" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-[1.5px] border-action-border bg-surface-subtle px-4 py-3">
          <div>
            <strong>Ready to build: {chosen?.title ?? selected.exactCompetence}</strong>
            <small>{selected.level} ({selected.ageBand}) · {pages.length} printable A4 pages including parent take-home</small>
          </div>
          <button className="button primary button-lg max-xs:w-full" disabled={busy || !provider} aria-busy={busy} onClick={() => void create()}>{busy ? 'Creating activity pack…' : 'Create activity pack'}</button>
        </div>
        {!provider && <p className="field-help">Choose a drafting mode when the service is available.</p>}
        {error && <p className="message message-error" role="alert">{error}</p>}
      </section>
    </>}
  </div>;
}

function Detail({ term, children }: { term: string; children: React.ReactNode }) {
  return <div className="grid gap-2 xs:grid-cols-[minmax(100px,140px)_minmax(0,1fr)] max-xs:gap-0"><dt className="font-semibold text-ink-muted">{term}</dt><dd className="m-0">{children}</dd></div>;
}
