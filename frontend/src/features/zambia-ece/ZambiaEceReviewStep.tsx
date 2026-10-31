import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { ScenePictureControls } from './ScenePictureControls.tsx';
import { SheetPictureControls } from './SheetPictureControls.tsx';
import { useSheetPictureDrawing } from './useSheetPictureDrawing.ts';
import { zambiaCheckReceipt } from '@somapath/shared';
import { CheckReceipt } from '../../components/CheckReceipt.tsx';
import { isOpenMuseModel } from '@somapath/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { useNotify } from '../../lib/notifications.ts';
import { ZAMBIA_ECE_CIRCLE_RULES, ZAMBIA_ECE_MAX_PRACTICE_PAGES, ZAMBIA_ECE_OBJECT_ICONS, neededSheetObjectKeys, sheetPictureCoverage, type ZambiaRowPicture, type ZambiaSheetObjectPicture, addZambiaEcePracticePage, hasPictureSheet, type ZambiaEceCatalogueRecord, type ZambiaEcePack, type ZambiaEcePart, type ZambiaEcePracticePage } from '@somapath/shared';
import { Badge, type BadgeKind } from '../../components/Badge.tsx';
import { Icon } from '../../components/Icon.tsx';
import { checkZambiaEcePack } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import type { ZambiaEceDraft } from './zambia-ece-session.ts';
import { ZambiaEcePdfPreview } from './ZambiaEcePdfPreview.tsx';
import { SheetPreviews } from './SheetPreviews.tsx';
import { SchoolBranding } from '../print/index.ts';
import { PACK_PAGES, packPages } from './pack-pages.ts';
import { useHashStep } from '../../lib/useHashStep.ts';

type AuthoredText = ZambiaEcePack['teacherCard']['readAloud'];
type Status = { kind: BadgeKind; label: string };

const LEVEL_NAMES = 'Not yet · With help · Independently';
/** The readable page: small headings, tight paragraphs and lists, as the printed card has them. */
const PACK_READ = '[&_h4]:mb-1 [&_h4]:mt-4 [&_h4]:text-base [&_h4]:text-official [&_li]:mb-1 [&_ol]:my-1 [&_ol]:mb-3 [&_p]:my-1 [&_ul]:my-1 [&_ul]:mb-3';
const SUBBOX = 'rounded-control border border-line-soft bg-surface-subtle px-3 py-2 [&_h4]:mt-1';

function asTeacherText(value: AuthoredText, text: string): AuthoredText {
  return { ...value, text, origin: 'teacher', statusLabel: 'Edited by you', rejectedMuseReason: undefined };
}

function formatParentTakeHomeText(parent: ZambiaEcePack['parentTakeHome']): string {
  const steps = parent.steps.map((step, index) => `${index + 1}. ${step}`).join('\n');
  return [
    parent.title,
    parent.purpose,
    '',
    'At home:',
    steps,
    '',
    `Safety: ${parent.safetyNote}`,
  ].join('\n');
}

function TextField({ id, label, value, multiline = true, onChange }: { id: string; label: string; value: string; multiline?: boolean; onChange: (value: string) => void }) {
  return <div className="grid gap-2 border-t border-line-soft py-3 first:border-t-0">
    <label htmlFor={id} className="font-bold">{label}</label>
    {multiline ? <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} /> : <input id={id} type="text" value={value} onChange={(event) => onChange(event.target.value)} />}
  </div>;
}

function authoredStatus(texts: AuthoredText[], edited: boolean): Status {
  if (edited) return { kind: 'edited', label: 'Edited by you' };
  if (texts.some((text) => text.origin === 'rejected-with-reason')) return { kind: 'warn', label: "Prepared wording kept: Muse's version failed a check" };
  if (texts.some((text) => text.origin === 'muse')) return { kind: 'draft', label: 'Written by Muse' };
  // The page-level notice already says "Demo"; other prepared labels (such as "Muse does not write this activity yet") are kept.
  const note = texts.find((text) => !text.statusLabel.startsWith('Demo'))?.statusLabel;
  return { kind: 'draft', label: note ?? 'Prepared' };
}

function learnerSummary(pack: ZambiaEcePack) {
  return pack.learnerSheet.tasks.map((task) => {
    if (task.kind === 'count-and-circle') return `Count and circle: ${task.groups.map((group) => {
      const icon = ZAMBIA_ECE_OBJECT_ICONS[group.iconKey];
      return `${group.shownCount} ${group.shownCount === 1 ? icon.label : icon.plural}`;
    }).join('; ')}. Choices are ${task.groups.map((group) => group.choices.join(', ')).join('; ')}.`;
    if (task.kind === 'match-left-to-right') return `Match each item on the left to its partner on the right: ${task.pairs.map((pair) => 'iconKey' in pair.left
      ? ZAMBIA_ECE_OBJECT_ICONS[pair.left.iconKey].label : `${pair.left.numeral} to ${pair.right.shownCount} ${ZAMBIA_ECE_OBJECT_ICONS[pair.right.iconKey].plural}`).join('; ')}.`;
    if (task.kind === 'trace-number') return `Trace the numerals ${task.numerals.join(', ')}.`;
    if (task.kind === 'picture-operation') return `Add or take away, then circle the numeral: ${task.rows.map((row) => row.operation === 'add'
      ? `${row.startCount} and ${row.changeCount} more` : `${row.startCount} with ${row.changeCount} crossed out`).join('; ')}.`;
    if (task.kind === 'trace-shape') return `Trace the shapes: ${task.shapes.join(', ')}.`;
    if (task.kind === 'circle-pictures') return task.rows.map((row, index) => `Row ${index + 1}: ${ZAMBIA_ECE_CIRCLE_RULES[row.rule].say} Pictures: ${row.pictures.map((picture) => `${picture.size ? `${picture.size} ` : ''}${ZAMBIA_ECE_OBJECT_ICONS[picture.iconKey].label}`).join(', ')}.`).join(' ');
    if (task.kind === 'trace-pattern') return `Trace the patterns from left to right: ${task.rows.map((row) => row.pattern.replaceAll('-', ' ')).join('; ')}.`;
    return `Circle the picture that starts with each sound: ${task.rows.map((row) => `${row.letter} (${row.pictures.map((key) => ZAMBIA_ECE_OBJECT_ICONS[key].label).join(', ')})`).join('; ')}.`;
  });
}

/** One printed page: readable content, one status, one Edit button, and the printed page on request. */
function PackCard({ pack, print, part, number, status, editing, canEdit, canUndo, onEdit, onUndo, extraAction, editor, children, preview, showPage = false }: {
  pack: ZambiaEcePack; print: { colour: boolean; onColour: (colour: boolean) => void }; part: ZambiaEcePart; number: number; status: Status; editing: boolean; canEdit: boolean; canUndo: boolean;
  onEdit: (editing: boolean) => void; onUndo: () => void; extraAction?: ReactNode; editor?: ReactNode; children: ReactNode; preview?: ReactNode; showPage?: boolean;
}) {
  const page = PACK_PAGES.find((item) => item.part === part)!;
  const [pageShown, setPageShown] = useState(showPage);
  const headingId = `pack-${part}-heading`;
  const forHome = part === 'parent-take-home';
  const audienceTag = forHome ? 'For Parents & Home' : part === 'learner-sheet' ? 'For the Child' : 'For the Teacher';
  return <section id={`pack-card-${part}`} className={`panel grid min-w-0 scroll-mt-4 gap-3 rounded-sheet border-t-[5px] shadow-sheet ${status.kind === 'edited' ? 'border-t-edited' : forHome ? 'border-t-action' : 'border-t-official'}`} aria-labelledby={headingId}>
    <header className="flex flex-wrap items-start justify-between gap-3 border-b-[1.5px] border-line-soft pb-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id={headingId} className="m-0 flex items-center gap-2"><span className="inline-grid h-8 w-8 place-items-center rounded-full bg-action text-base font-bold text-on-action" aria-hidden="true">{number}</span>{page.name}</h2>
        <span className={`rounded-pill px-2.5 py-[3px] text-sm font-bold ${forHome ? 'bg-action-tint text-action' : 'bg-official-bg text-official'}`} aria-hidden="true">{audienceTag}</span>
        <Badge kind={status.kind}>{status.label}</Badge>
      </div>
      <div className="button-row">
        {extraAction}
        {canEdit && <button className={`button ${editing ? 'primary' : 'secondary'}`} aria-expanded={editing} onClick={() => onEdit(!editing)}>
          <Icon name={editing ? 'check' : 'edit'} />{editing ? 'Done' : 'Edit'}<span className="sr-only"> {page.name.toLowerCase()}</span></button>}
        {canUndo && <button className="button quiet" onClick={onUndo}><Icon name="undo" />Undo my changes<span className="sr-only"> to the {page.name.toLowerCase()}</span></button>}
      </div>
    </header>
    {preview ? <div className="grid min-w-0 items-start gap-5 2xl:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]"><div className="grid min-w-0 gap-4">{children}</div><div className="min-w-0">{preview}</div></div> : <>
    {editing && editor ? <div className="grid gap-1">{editor}<p className="field-help">Your changes are kept as you type. Counts, pictures and syllabus wording cannot be edited.</p></div> : children}
    {!showPage && <button className="button quiet justify-self-start" aria-expanded={pageShown} onClick={() => setPageShown(!pageShown)}>
      <Icon name="printer" />{pageShown ? 'Hide the printed page' : 'See the printed page'}<span className="sr-only">: {page.name.toLowerCase()}</span></button>}
    {pageShown && <><SchoolBranding /><ZambiaEcePdfPreview pack={pack} part={part} colour={print.colour} onColour={print.onColour} /></>}
    </>}
  </section>;
}

export function ZambiaEceReviewStep({ draft, record, onUpdate, onSign, onColour, onContinue, onBack }: {
  draft: ZambiaEceDraft; record: ZambiaEceCatalogueRecord | undefined; onUpdate: (pack: ZambiaEcePack, editedKeys: string[]) => void; onSign: (signed: boolean) => void; onColour: (colour: boolean) => void; onContinue: () => void; onBack: () => void;
}) {
  const [practiceMessage, setPracticeMessage] = useState<string | null>(null);
  const [previewPracticeId, setPreviewPracticeId] = useState<string | null>(null);
  const print = { colour: draft.colour, onColour };
  const [checkState, setCheckState] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null });
  const [editing, setEditing] = useState<ZambiaEcePart | null>(null);
  const [active, setActive] = useHashStep(packPages(hasPictureSheet(draft.pack)).map((page) => page.part), 'teacher-card');
  const [seen, setSeen] = useState<ZambiaEcePart[]>(['teacher-card', active]);
  const show = (part: ZambiaEcePart) => { setEditing(null); setActive(part); setSeen((parts) => parts.includes(part) ? parts : [...parts, part]); };
  useEffect(() => {
    const frame = requestAnimationFrame(() => { const title = document.getElementById('step-title'); title?.scrollIntoView?.({ block: 'start' }); title?.focus(); });
    return () => cancelAnimationFrame(frame);
  }, [active]);
  const notify = useNotify();
  const [copyError, setCopyError] = useState<string | null>(null);
  const { pack, original, editedKeys } = draft;
  const teacherKeys = editedKeys.filter((key) => key === 'title' || key === 'story' || key.startsWith('prompt-'));
  const parentKeys = editedKeys.filter((key) => key.startsWith('parent-'));
  const change = (key: string, next: ZambiaEcePack) => { setCheckState({ busy: false, message: null }); onUpdate(next, [...new Set([...editedKeys, key])]); };
  const undo = (keys: string[], next: ZambiaEcePack) => { setCheckState({ busy: false, message: null }); setEditing(null); onUpdate(next, editedKeys.filter((key) => !keys.includes(key))); };
  const continueToExport = async () => {
    if (!draft.reviewSigned) return;
    const controller = new AbortController(); setCheckState({ busy: true, message: null });
    try {
      const result = await checkZambiaEcePack(pack, controller.signal);
      if (!result.valid) { setCheckState({ busy: false, message: result.issues[0]?.message ?? 'The activity pack needs attention.' }); return; }
      setCheckState({ busy: false, message: null }); onContinue();
    } catch (error) { const friendly = describeError(error); setCheckState({ busy: false, message: `${friendly.title}. ${friendly.detail}` }); }
  };
  const copyParentText = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(formatParentTakeHomeText(pack.parentTakeHome));
      setCopyError(null);
      notify('Copied the take-home assignment for WhatsApp or SMS.');
    } catch {
      setCopyError('Could not copy to the clipboard. Select the text below and copy it manually.');
    }
  };
  const practice = pack.learnerSheet.practicePages ?? [];
  const setPractice = (pages: ZambiaEcePracticePage[]) => {
    setPracticeMessage(null);
    const next = { ...pack, learnerSheet: { ...pack.learnerSheet, practicePages: pages } };
    const needed = neededSheetObjectKeys(next);
    if (next.learnerSheet.objectPictures) next.learnerSheet.objectPictures = next.learnerSheet.objectPictures.filter((picture) => needed.includes(picture.iconKey));
    change('practice', next);
  };
  const changePictures = (rows: ZambiaRowPicture[], objects?: ZambiaSheetObjectPicture[]) => {
    const { rowPictures: _old, ...rest } = pack.learnerSheet;
    change('row-pictures', { ...pack, learnerSheet: { ...rest, ...(rows.length ? { rowPictures: rows } : {}), ...(objects ? { objectPictures: objects } : {}) } });
  };
  // Muse draws first for Muse packs; backup icons stand in until its pictures are checked and saved.
  const drawing = useSheetPictureDrawing(pack, draft.colour, changePictures, pack.provider === 'meta' && hasPictureSheet(pack));
  const addPractice = (use: ZambiaEcePracticePage['use']) => {
    if (!record) { setPracticeMessage('The activity list is still loading. Try again in a moment.'); return; }
    const result = addZambiaEcePracticePage(pack, record, use, Math.floor(Math.random() * 2 ** 31));
    if ('error' in result) { setPracticeMessage(result.error); return; }
    setPractice(result.pack.learnerSheet.practicePages ?? []);
    setPreviewPracticeId(result.pack.learnerSheet.practicePages?.at(-1)?.id ?? null);
  };
  const card = pack.teacherCard;
  const sheet = hasPictureSheet(pack);
  const parent = pack.parentTakeHome;
  const pages = packPages(sheet);
  const position = Math.max(0, pages.findIndex((page) => page.part === active));
  const previous = pages[position - 1];
  const next = pages[position + 1];
  const coverage = sheetPictureCoverage(pack, draft.colour);
  const drawsPictures = pack.provider === 'meta' && sheet && coverage.groups.length + coverage.needed.length > 0;
  const backupCount = drawsPictures ? coverage.missing : 0;
  const plural = (count: number) => `${count} ${count === 1 ? 'picture' : 'pictures'}`;
  // Say whose pictures the sheet shows: Muse's, or backup icons standing in for them.
  const sceneStatus: Status = pack.scene.origin === 'rejected-with-reason' ? { kind: 'warn', label: "Prepared pictures kept: Muse's scene failed a check" }
    : drawing.busy ? { kind: 'muse', label: 'Muse is drawing the pictures' }
    : backupCount > 0 ? { kind: 'warn', label: `Backup icons in use (${backupCount})` }
    : drawsPictures ? { kind: 'muse', label: 'Created by Muse; pictures and counts checked' }
    : pack.scene.origin === 'muse' ? { kind: 'draft', label: 'Scene chosen by Muse; pictures and counts checked' } : { kind: 'draft', label: 'Pictures and counts checked' };

  return <div>
    <button className="button secondary mb-4" onClick={onBack}>Back to Choose</button>
    {isOpenMuseModel(pack.model) && <p className="text-sm text-ink-muted">Wording: open Muse model on Baseten</p>}
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Check and edit</h1><p>Read each page in print order, check the pictures and use Edit to adjust the wording. Preview pages here, then tick the review sign-off and continue to Print.</p></div>
    <details className="mb-4 border-b border-line-soft pb-2"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Checks and source details</summary><CheckReceipt lines={zambiaCheckReceipt(pack, editedKeys.length > 0)} /></details>

    {/* One printed page at a time, so the screen stays short; the tabs show which pages have been opened. */}
    <nav className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-card border border-line-soft bg-surface px-4 py-3 shadow-panel" aria-label="Pages in this pack">
      <span className="text-sm font-bold text-ink-muted">Pages in this pack:</span>
      <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
        {pages.map((page, index) => <li key={page.part}>
          <button type="button" onClick={() => show(page.part)} aria-current={active === page.part ? 'step' : undefined}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-pill border-[1.5px] px-3 py-1.5 text-sm font-semibold ${active === page.part ? 'border-action bg-action-tint text-action' : 'border-line-soft bg-surface-subtle text-ink hover:border-action'}`}>
            {seen.includes(page.part) && active !== page.part
              ? <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-success-bg text-success" aria-hidden="true"><Icon name="check" /></span>
              : <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-official text-sm font-bold text-on-action" aria-hidden="true">{index + 1}</span>}
            {page.name}{seen.includes(page.part) && active !== page.part && <span className="sr-only"> (opened)</span>}
          </button>
        </li>)}
      </ol>
    </nav>
    <p className="mb-3 text-sm font-bold text-ink-muted">Page {position + 1} of {pages.length} · {pages[position]?.name}</p>
    {/* Elsewhere in Check, say when the picture sheet is being drawn or still shows backup icons. No drawing starts from here. */}
    {active !== 'learner-sheet' && (drawing.busy || backupCount > 0) && <p className={`message ${drawing.busy ? 'message-info' : 'message-warn'} mb-3 flex flex-wrap items-center gap-x-3 gap-y-2`} role="status">
      <span>{drawing.busy ? 'Muse is drawing the picture sheet. Keep reading; the pictures appear when they are checked.' : `The picture sheet shows backup icons for ${plural(backupCount)}. Muse can draw ${backupCount === 1 ? 'it' : 'them'}.`}</span>
      {!drawing.busy && <button type="button" className="button quiet" onClick={() => show('learner-sheet')}>Go to the picture sheet</button>}
    </p>}

    <div className="grid gap-4">
      {active === 'teacher-card' && <PackCard pack={pack} print={print} part="teacher-card" number={1} status={authoredStatus([card.readAloud, ...card.spokenPrompts], teacherKeys.length > 0)}
        editing={editing === 'teacher-card'} canEdit canUndo={teacherKeys.length > 0} onEdit={(open) => setEditing(open ? 'teacher-card' : null)}
        onUndo={() => undo(teacherKeys, { ...pack, teacherCard: { ...card, title: original.teacherCard.title, readAloud: original.teacherCard.readAloud, spokenPrompts: original.teacherCard.spokenPrompts } })}
        editor={<>
          <TextField id="ece-title" label="Title" value={card.title} multiline={false} onChange={(title) => change('title', { ...pack, teacherCard: { ...card, title } })} />
          <TextField id="ece-story" label="Story to read aloud" value={card.readAloud.text} onChange={(text) => change('story', { ...pack, teacherCard: { ...card, readAloud: asTeacherText(card.readAloud, text) } })} />
          {card.spokenPrompts.map((prompt, index) => <TextField key={prompt.slotId} id={`ece-prompt-${index}`} label={`Question to ask ${index + 1}`} value={prompt.text}
            onChange={(text) => change(`prompt-${index}`, { ...pack, teacherCard: { ...card, spokenPrompts: card.spokenPrompts.map((item, itemIndex) => itemIndex === index ? asTeacherText(item, text) : item) } })} />)}
        </>}>
        <div className={PACK_READ}>
          <h3 className="mb-1 font-sheet text-lg">{card.title}</h3>
          <p>{card.purpose}</p>
          <div className="my-2 grid gap-x-4 gap-y-3 lg:grid-cols-2">
            <div className={SUBBOX}><h4>What you need</h4><ul>{card.materials.map((item) => <li key={item.text}>{item.text}</li>)}</ul></div>
            <div className={SUBBOX}><h4>Get ready</h4><ul>{card.preparation.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </div>
          <h4>How to run it</h4><ol>{card.steps.map((item) => <li key={item}>{item}</li>)}</ol>
          <h4>Story to read aloud</h4><blockquote className="my-2 rounded-control border border-action-border bg-action-tint px-4 py-3 text-md leading-[1.6]">{card.readAloud.text}</blockquote>
          <h4>Questions to ask</h4><ol>{card.spokenPrompts.map((item) => <li key={item.slotId}>{item.text}</li>)}</ol>
          <div className="my-2 grid gap-x-4 gap-y-3 lg:grid-cols-2">
            <div className={SUBBOX}><h4>Keep children safe</h4><ul>{card.safetyNotes.map((item) => <li key={item}>{item}</li>)}</ul></div>
            <div className={SUBBOX}><h4>If a child needs another way</h4><ul>{card.accessibilityAlternatives.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </div>
        </div>
      </PackCard>}

      {sheet && active === 'learner-sheet' && <PackCard pack={pack} print={print} part="learner-sheet" number={2} status={sceneStatus} editing={false} canEdit={false} canUndo={false} onEdit={() => undefined} onUndo={() => undefined} showPage
        preview={<SheetPreviews pack={pack} selectedId={previewPracticeId} onSelect={setPreviewPracticeId} colour={draft.colour} onColour={onColour}
          drawing={drawing.busy}
          notice={!drawing.busy && backupCount > 0 && <p className="message message-warn m-0">This preview shows backup icons for {plural(backupCount)}. Use Draw with Muse to replace them.</p>} />}>
        {/* More practice: new pictures and numbers on the same rules, made and checked by the studio (no Muse call). */}
        <div className="grid gap-2 rounded-control border border-line-soft bg-surface-subtle p-3">
          <h3 className="m-0 text-base">Pages to include</h3>
          <p className="field-help m-0">The picture sheet is included. Add optional practice for class or home, then choose its preview tab.</p>
          {/* One small card per page, two columns on wider screens; "Use" sits on the same line as its choice. */}
          {practice.length > 0 && <ul className="m-0 grid list-none gap-2 p-0">{practice.map((page, index) => <li key={page.id}
            className="grid min-w-0 content-between gap-3 rounded-control border border-line-soft bg-surface px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">Practice page {index + 1}</span>
              <label className="m-0 flex items-center gap-2 text-sm font-normal">
                <span className="text-ink-muted">Use<span className="sr-only"> for practice page {index + 1}</span></span>
                <select className="min-h-11 rounded-control border border-line bg-surface px-2" value={page.use}
                  onChange={(event) => setPractice(practice.map((item) => item.id === page.id ? { ...item, use: event.target.value as ZambiaEcePracticePage['use'] } : item))}>
                  <option value="class">In class</option><option value="home">Take home</option></select>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" className="button quiet" onClick={() => { if (previewPracticeId === page.id) setPreviewPracticeId(null); setPractice(practice.filter((item) => item.id !== page.id)); }}>Remove<span className="sr-only"> practice page {index + 1}</span></button>
            </div>
          </li>)}</ul>}
          {practice.length < ZAMBIA_ECE_MAX_PRACTICE_PAGES ? <div className="button-row">
            <button type="button" className="button secondary" onClick={() => addPractice('class')}><Icon name="plus" />Add a practice page for class</button>
            <button type="button" className="button secondary" onClick={() => addPractice('home')}><Icon name="plus" />Add one to take home</button>
          </div> : <p className="field-help m-0">A pack can have up to {ZAMBIA_ECE_MAX_PRACTICE_PAGES} practice pages. Remove one to add another.</p>}
          {practiceMessage && <p role="status" className="message message-error m-0">{practiceMessage}</p>}
        </div>
        <section className="grid gap-2 border-t border-line-soft pt-3" aria-label="Print style"><h3 className="m-0 text-base">Print style</h3><label className="grid gap-1 font-bold">Picture version<select value={draft.colour ? 'colour' : 'mono'} onChange={(event) => onColour(event.target.value === 'colour')}><option value="mono">Black and white</option><option value="colour">Colour</option></select></label><SchoolBranding /></section>
        <SheetPictureControls pack={pack} colour={draft.colour} drawing={drawing} onChange={changePictures} />
        <details className="rounded-control bg-paper px-3 open:pb-2"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Describe the sheet in words</summary><ul>{learnerSummary(pack).map((line) => <li key={line}>{line}</li>)}</ul></details>
      </PackCard>}

      {active === 'observation-checklist' && <PackCard pack={pack} print={print} part="observation-checklist" number={sheet ? 3 : 2} status={{ kind: 'official', label: 'From the syllabus; cannot be edited' }} editing={false} canEdit={false} canUndo={false} onEdit={() => undefined} onUndo={() => undefined}>
        <div className={PACK_READ}>
          <p><strong>Expected standard:</strong> {pack.observationChecklist.exactExpectedStandard}</p>
          <h4>What to look for</h4><ul>{pack.observationChecklist.indicators.map((indicator) => <li key={indicator.key}>{indicator.text}</li>)}</ul>
          <p><strong>Tick one:</strong> {LEVEL_NAMES}. <span className="field-help">These levels are a SomaPath suggestion, not marks.</span></p>
        </div>
      </PackCard>}

      {active === 'parent-take-home' && <PackCard pack={pack} print={print} part="parent-take-home" number={sheet ? 4 : 3} status={authoredStatus([], parentKeys.length > 0)}
        editing={editing === 'parent-take-home'} canEdit canUndo={parentKeys.length > 0} onEdit={(open) => setEditing(open ? 'parent-take-home' : null)}
        onUndo={() => undo(parentKeys, { ...pack, parentTakeHome: { ...parent, title: original.parentTakeHome.title, purpose: original.parentTakeHome.purpose, steps: original.parentTakeHome.steps, safetyNote: original.parentTakeHome.safetyNote } })}
        extraAction={<button type="button" className="button quiet" onClick={() => void copyParentText()}><Icon name="copy" />Copy for parents</button>}
        editor={<>
          <TextField id="ece-parent-title" label="Page title" value={parent.title} multiline={false} onChange={(title) => change('parent-title', { ...pack, parentTakeHome: { ...parent, title } })} />
          <TextField id="ece-parent-purpose" label="Introduction for parents" value={parent.purpose} onChange={(purpose) => change('parent-purpose', { ...pack, parentTakeHome: { ...parent, purpose } })} />
          {parent.steps.map((step, index) => <TextField key={index} id={`ece-parent-step-${index}`} label={`Home step ${index + 1}`} value={step}
            onChange={(value) => change(`parent-step-${index}`, { ...pack, parentTakeHome: { ...parent, steps: parent.steps.map((item, itemIndex) => itemIndex === index ? value : item) } })} />)}
          <TextField id="ece-parent-safety" label="Safety note" value={parent.safetyNote} onChange={(safetyNote) => change('parent-safety', { ...pack, parentTakeHome: { ...parent, safetyNote } })} />
        </>}>
        <div className={PACK_READ}>
          {copyError && <p role="alert" className="message message-error">{copyError}</p>}
          {parent.colouring && <ScenePictureControls pack={pack} onChange={(picture) => {
            const { picture: _old, ...rest } = parent;
            change('picture', { ...pack, parentTakeHome: { ...rest, ...(picture ? { picture } : {}) } });
          }} />}
          <h3 className="mb-1 font-sheet text-lg">{parent.title}</h3>
          <p>{parent.purpose}</p>
          <h4>At home</h4><ol>{parent.steps.map((item) => <li key={item}>{item}</li>)}</ol>
          <p className="mt-3! rounded-control border border-warn-border bg-warn-bg px-3 py-2"><strong>Safety:</strong> {parent.safetyNote}</p>
        </div>
      </PackCard>}
    </div>

    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      {previous ? <button type="button" className="button secondary" onClick={() => show(previous.part)}>Back: {previous.name}</button> : <span />}
      {next ? <button type="button" className="button primary" onClick={() => show(next.part)}>Next: {next.name}</button>
        : <p className="field-help m-0">This is the last page. When you have read every page, tick the sign-off below.</p>}
    </div>

    <section className="panel mt-4 flex flex-wrap items-center justify-between gap-3 border-2 border-action max-xs:items-stretch [&_.field-help]:basis-full [&_.message]:basis-full">
      {editedKeys.length > 0 && !draft.reviewSigned && <p className="message message-info m-0">You changed the pack. Review the updated pages, then tick the sign-off below.</p>}
      <label className="check-field"><input type="checkbox" checked={draft.reviewSigned} onChange={(event) => onSign(event.target.checked)} /><span><strong>I have read the pack and checked the pictures.</strong><small>If you change the wording, tick this again.</small></span></label>
      <button className={`button ${next ? 'secondary' : 'primary'} max-xs:w-full`} disabled={!draft.reviewSigned || checkState.busy} aria-busy={checkState.busy} aria-describedby={!draft.reviewSigned ? 'review-disabled-reason' : undefined} onClick={() => void continueToExport()}><BusyButtonLabel busy={checkState.busy} pending="Checking…">Continue to print</BusyButtonLabel></button>
      {!draft.reviewSigned && <p id="review-disabled-reason" className="field-help">Tick the box when you have read the pack.</p>}
      {checkState.message && <p className="message message-error" role="alert">{checkState.message} Your changes have been kept.</p>}
    </section>
  </div>;
}
