import { useState, type ReactNode } from 'react';
import { ZAMBIA_ECE_CIRCLE_RULES, ZAMBIA_ECE_OBJECT_ICONS, hasPictureSheet, type ZambiaEcePack, type ZambiaEcePart } from '@somapath/shared';
import { Badge, type BadgeKind } from '../../components/Badge.tsx';
import { Icon } from '../../components/Icon.tsx';
import { checkZambiaEcePack } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import type { ZambiaEceDraft } from './zambia-ece-session.ts';
import { ZambiaEcePdfPreview } from './ZambiaEcePdfPreview.tsx';
import { PACK_PAGES, packPages } from './pack-pages.ts';

type AuthoredText = ZambiaEcePack['teacherCard']['readAloud'];
type Status = { kind: BadgeKind; label: string };

const LEVEL_NAMES = 'Not yet · With help · Independently';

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
  return <div className="zambia-edit-field">
    <label htmlFor={id}>{label}</label>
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
function PackCard({ pack, part, number, status, editing, canEdit, canUndo, onEdit, onUndo, extraAction, editor, children, showPage = false }: {
  pack: ZambiaEcePack; part: ZambiaEcePart; number: number; status: Status; editing: boolean; canEdit: boolean; canUndo: boolean;
  onEdit: (editing: boolean) => void; onUndo: () => void; extraAction?: ReactNode; editor?: ReactNode; children: ReactNode; showPage?: boolean;
}) {
  const page = PACK_PAGES.find((item) => item.part === part)!;
  const [pageShown, setPageShown] = useState(showPage);
  const headingId = `pack-${part}-heading`;
  const audienceTag = part === 'parent-take-home' ? 'For Parents & Home' : part === 'learner-sheet' ? 'For the Child' : 'For the Teacher';
  return <section id={`pack-card-${part}`} className={`panel pack-card pack-card-${part}${status.kind === 'edited' ? ' is-edited' : ''}`} aria-labelledby={headingId}>
    <header className="pack-card-head">
      <div>
        <h2 id={headingId}><span className="pack-number" aria-hidden="true">{number}</span>{page.name}</h2>
        <span className="pack-audience-pill" aria-hidden="true">{audienceTag}</span>
        <Badge kind={status.kind}>{status.label}</Badge>
      </div>
      <div className="button-row">
        {extraAction}
        {canEdit && <button className={`button ${editing ? 'primary' : 'secondary'}`} aria-expanded={editing} onClick={() => onEdit(!editing)}>
          <Icon name={editing ? 'check' : 'edit'} />{editing ? 'Done' : 'Edit'}<span className="visually-hidden"> {page.name.toLowerCase()}</span></button>}
        {canUndo && <button className="button quiet" onClick={onUndo}><Icon name="undo" />Undo my changes<span className="visually-hidden"> to the {page.name.toLowerCase()}</span></button>}
      </div>
    </header>
    {editing && editor ? <div className="pack-card-editor">{editor}<p className="field-help">Your changes are kept as you type. Counts, pictures and syllabus wording cannot be edited.</p></div> : children}
    {!showPage && <button className="button quiet pack-page-toggle" aria-expanded={pageShown} onClick={() => setPageShown(!pageShown)}>
      <Icon name="printer" />{pageShown ? 'Hide the printed page' : 'See the printed page'}<span className="visually-hidden">: {page.name.toLowerCase()}</span></button>}
    {pageShown && <ZambiaEcePdfPreview pack={pack} part={part} />}
  </section>;
}

export function ZambiaEceReviewStep({ draft, onUpdate, onSign, onContinue }: {
  draft: ZambiaEceDraft; onUpdate: (pack: ZambiaEcePack, editedKeys: string[]) => void; onSign: (signed: boolean) => void; onContinue: () => void;
}) {
  const [checkState, setCheckState] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null });
  const [editing, setEditing] = useState<ZambiaEcePart | null>(null);
  const [copyStatus, setCopyStatus] = useState<{ ok: boolean; text: string } | null>(null);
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
      setCopyStatus({ ok: true, text: 'Copied parent take-home text for WhatsApp or SMS.' });
    } catch {
      setCopyStatus({ ok: false, text: 'Could not copy to the clipboard. Select the text below and copy it manually.' });
    }
  };
  const card = pack.teacherCard;
  const sheet = hasPictureSheet(pack);
  const parent = pack.parentTakeHome;
  const pages = packPages(sheet);
  const sceneStatus: Status = pack.scene.origin === 'rejected-with-reason' ? { kind: 'warn', label: "Prepared pictures kept: Muse's scene failed a check" }
    : pack.scene.origin === 'muse' ? { kind: 'draft', label: 'Scene chosen by Muse; pictures and counts checked' } : { kind: 'draft', label: 'Pictures and counts checked' };

  return <div>
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Review and edit</h1><p>Read the pages in the order they print. Use Edit to change the wording on a page.</p></div>
    {editedKeys.length > 0 && !draft.reviewSigned && <p className="message message-info">You changed the wording, so please read it again and tick the sign-off at the bottom.</p>}

    <nav className="ece-page-jump" aria-label="Jump to page in this pack">
      <span className="ece-page-jump-label">Pages in this pack:</span>
      <ol>
        {pages.map((page, index) => <li key={page.part}>
          <a href={`#pack-card-${page.part}`} className="ece-jump-pill">
            <span className="ece-jump-num" aria-hidden="true">{index + 1}</span>
            {page.name}
          </a>
        </li>)}
      </ol>
    </nav>

    <div className="pack-cards">
      <PackCard pack={pack} part="teacher-card" number={1} status={authoredStatus([card.readAloud, ...card.spokenPrompts], teacherKeys.length > 0)}
        editing={editing === 'teacher-card'} canEdit canUndo={teacherKeys.length > 0} onEdit={(open) => setEditing(open ? 'teacher-card' : null)}
        onUndo={() => undo(teacherKeys, { ...pack, teacherCard: { ...card, title: original.teacherCard.title, readAloud: original.teacherCard.readAloud, spokenPrompts: original.teacherCard.spokenPrompts } })}
        editor={<>
          <TextField id="ece-title" label="Title" value={card.title} multiline={false} onChange={(title) => change('title', { ...pack, teacherCard: { ...card, title } })} />
          <TextField id="ece-story" label="Story to read aloud" value={card.readAloud.text} onChange={(text) => change('story', { ...pack, teacherCard: { ...card, readAloud: asTeacherText(card.readAloud, text) } })} />
          {card.spokenPrompts.map((prompt, index) => <TextField key={prompt.slotId} id={`ece-prompt-${index}`} label={`Question to ask ${index + 1}`} value={prompt.text}
            onChange={(text) => change(`prompt-${index}`, { ...pack, teacherCard: { ...card, spokenPrompts: card.spokenPrompts.map((item, itemIndex) => itemIndex === index ? asTeacherText(item, text) : item) } })} />)}
        </>}>
        <div className="pack-read">
          <h3 className="pack-title">{card.title}</h3>
          <p>{card.purpose}</p>
          <div className="pack-columns">
            <div className="pack-subbox"><h4>What you need</h4><ul>{card.materials.map((item) => <li key={item.text}>{item.text}</li>)}</ul></div>
            <div className="pack-subbox"><h4>Get ready</h4><ul>{card.preparation.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </div>
          <h4>How to run it</h4><ol>{card.steps.map((item) => <li key={item}>{item}</li>)}</ol>
          <h4>Story to read aloud</h4><blockquote className="read-aloud">{card.readAloud.text}</blockquote>
          <h4>Questions to ask</h4><ol>{card.spokenPrompts.map((item) => <li key={item.slotId}>{item.text}</li>)}</ol>
          <div className="pack-columns">
            <div className="pack-subbox"><h4>Keep children safe</h4><ul>{card.safetyNotes.map((item) => <li key={item}>{item}</li>)}</ul></div>
            <div className="pack-subbox"><h4>If a child needs another way</h4><ul>{card.accessibilityAlternatives.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </div>
        </div>
      </PackCard>

      {sheet && <PackCard pack={pack} part="learner-sheet" number={2} status={sceneStatus} editing={false} canEdit={false} canUndo={false} onEdit={() => undefined} onUndo={() => undefined} showPage>
        <p className="field-help">The pictures and counts are checked and cannot be edited.</p>
        <details className="sheet-words"><summary>Describe the sheet in words</summary><ul>{learnerSummary(pack).map((line) => <li key={line}>{line}</li>)}</ul></details>
      </PackCard>}

      <PackCard pack={pack} part="observation-checklist" number={sheet ? 3 : 2} status={{ kind: 'official', label: 'From the syllabus; cannot be edited' }} editing={false} canEdit={false} canUndo={false} onEdit={() => undefined} onUndo={() => undefined}>
        <div className="pack-read">
          <p><strong>Expected standard:</strong> {pack.observationChecklist.exactExpectedStandard}</p>
          <h4>What to look for</h4><ul>{pack.observationChecklist.indicators.map((indicator) => <li key={indicator.key}>{indicator.text}</li>)}</ul>
          <p><strong>Tick one:</strong> {LEVEL_NAMES}. <span className="field-help">These levels are a SomaPath suggestion, not marks.</span></p>
        </div>
      </PackCard>

      <PackCard pack={pack} part="parent-take-home" number={sheet ? 4 : 3} status={authoredStatus([], parentKeys.length > 0)}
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
        <div className="pack-read parent-card-body">
          {copyStatus && <p role="status" className={`message ${copyStatus.ok ? 'message-success' : 'message-error'}`}>{copyStatus.text}</p>}
          <h3 className="pack-title">{parent.title}</h3>
          <p>{parent.purpose}</p>
          <h4>At home</h4><ol>{parent.steps.map((item) => <li key={item}>{item}</li>)}</ol>
          <p className="parent-safety-box"><strong>Safety:</strong> {parent.safetyNote}</p>
        </div>
      </PackCard>
    </div>

    <section className="panel zambia-review-signoff">
      <label className="check-field"><input type="checkbox" checked={draft.reviewSigned} onChange={(event) => onSign(event.target.checked)} /><span><strong>I have read the pack and checked the pictures.</strong><small>If you change the wording, tick this again.</small></span></label>
      <button className="button primary" disabled={!draft.reviewSigned || checkState.busy} aria-describedby={!draft.reviewSigned ? 'review-disabled-reason' : undefined} onClick={() => void continueToExport()}>{checkState.busy ? 'Checking…' : 'Continue to export'}</button>
      {!draft.reviewSigned && <p id="review-disabled-reason" className="field-help">Tick the box when you have read the pack.</p>}
      {checkState.message && <p className="message message-error" role="alert">{checkState.message} Your changes have been kept.</p>}
    </section>
  </div>;
}
