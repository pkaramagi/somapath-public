import { useState } from 'react';
import { ZAMBIA_ECE_OBJECT_ICONS, type ZambiaEcePack } from '@somapath/shared';
import { Badge } from '../../components/Badge.tsx';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { checkZambiaEcePack } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import type { ZambiaEceDraft } from './zambia-ece-session.ts';
import { ZambiaEcePdfPreview } from './ZambiaEcePdfPreview.tsx';

type AuthoredText = ZambiaEcePack['teacherCard']['readAloud'];

function FieldStatus({ edited, label }: { edited: boolean; label: string }) {
  return edited ? <Badge kind="edited">Edited by you</Badge> : <Badge kind={label.startsWith('Demo') ? 'demo' : 'draft'}>{label}</Badge>;
}

function TextField({ id, label, value, edited, status, multiline = true, onChange, onRestore }: {
  id: string; label: string; value: string; edited: boolean; status: string; multiline?: boolean;
  onChange: (value: string) => void; onRestore: () => void;
}) {
  return <div className="zambia-edit-field">
    <div className="edit-field-head"><label htmlFor={id}>{label}</label><FieldStatus edited={edited} label={status} /></div>
    {multiline ? <textarea id={id} value={value} onChange={(event) => onChange(event.target.value)} /> : <input id={id} type="text" value={value} onChange={(event) => onChange(event.target.value)} />}
    <button className="button quiet" disabled={!edited} onClick={onRestore}>Restore prepared wording<span className="visually-hidden"> for {label.toLowerCase()}</span></button>
    {!edited && <small>Restore is unavailable because this wording has not been edited.</small>}
  </div>;
}

function asTeacherText(value: AuthoredText, text: string): AuthoredText {
  return { ...value, text, origin: 'teacher', statusLabel: 'Edited by you', rejectedMuseReason: undefined };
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
    if (task.kind === 'trace-pattern') return `Trace the patterns from left to right: ${task.rows.map((row) => row.pattern.replaceAll('-', ' ')).join('; ')}.`;
    return `Circle the picture that starts with each sound: ${task.rows.map((row) => `${row.letter} (${row.pictures.map((key) => ZAMBIA_ECE_OBJECT_ICONS[key].label).join(', ')})`).join('; ')}.`;
  });
}

export function ZambiaEceReviewStep({ draft, onUpdate, onSign, onContinue }: {
  draft: ZambiaEceDraft; onUpdate: (pack: ZambiaEcePack, key: string, edited: boolean) => void; onSign: (signed: boolean) => void; onContinue: () => void;
}) {
  const [checkState, setCheckState] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null });
  const { pack, original, editedKeys } = draft;
  const edited = (key: string) => editedKeys.includes(key);
  const change = (key: string, next: ZambiaEcePack) => { setCheckState({ busy: false, message: null }); onUpdate(next, key, true); };
  const restore = (key: string, next: ZambiaEcePack) => { setCheckState({ busy: false, message: null }); onUpdate(next, key, false); };
  const continueToExport = async () => {
    if (!draft.reviewSigned) return;
    const controller = new AbortController(); setCheckState({ busy: true, message: null });
    try {
      const result = await checkZambiaEcePack(pack, controller.signal);
      if (!result.valid) { setCheckState({ busy: false, message: result.issues[0]?.message ?? 'The activity pack needs attention.' }); return; }
      setCheckState({ busy: false, message: null }); onContinue();
    } catch (error) { const friendly = describeError(error); setCheckState({ busy: false, message: `${friendly.title}. ${friendly.detail}` }); }
  };
  const textStatus = pack.demoLabel ?? 'Prepared wording';
  return <div>
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Review and edit</h1><p>Read every part. Counts, task data and syllabus wording are locked; your wording remains editable.</p></div>
    {editedKeys.length > 0 && !draft.reviewSigned && <p className="message message-info">Your edit cleared the review sign-off. Read the changed wording and sign off again.</p>}
    <section className="panel zambia-locked" aria-labelledby="locked-heading">
      <h2 id="locked-heading">Checked syllabus and task data</h2>
      <ProvenanceBlock kind="official" label="Specific competence and code"><p>{pack.context.printedCode} {pack.context.exactCompetence}</p></ProvenanceBlock>
      <ProvenanceBlock kind="official" label="Expected standard — exact syllabus wording" source={<span>{pack.context.sourceTitle} ({pack.context.sourceYear}), printed pages {pack.context.sourcePrintedPages.join('–')}</span>}><p>{pack.context.exactExpectedStandard}</p></ProvenanceBlock>
      <p><strong>Age:</strong> {pack.context.level}, Section {pack.context.section}, {pack.context.ageBand}</p>
      <p><strong>Scene:</strong> {pack.scene.setting.place}; {pack.scene.characters.map((character) => character.name).join(' and ')}; {pack.scene.objects.map((item) => item.replace('-outline', '').replaceAll('-', ' ')).join(', ')}. <FieldStatus edited={false} label={pack.scene.statusLabel} /></p>
    </section>

    <div className="zambia-review-panels">
      <section className="panel" aria-labelledby="teacher-card-heading">
        <h2 id="teacher-card-heading">Teacher card</h2>
        <TextField id="ece-title" label="Title" value={pack.teacherCard.title} edited={edited('title')} status={textStatus} multiline={false}
          onChange={(title) => change('title', { ...pack, teacherCard: { ...pack.teacherCard, title } })}
          onRestore={() => restore('title', { ...pack, teacherCard: { ...pack.teacherCard, title: original.teacherCard.title } })} />
        <TextField id="ece-story" label="Read-aloud story" value={pack.teacherCard.readAloud.text} edited={edited('story')} status={pack.teacherCard.readAloud.statusLabel}
          onChange={(text) => change('story', { ...pack, teacherCard: { ...pack.teacherCard, readAloud: asTeacherText(pack.teacherCard.readAloud, text) } })}
          onRestore={() => restore('story', { ...pack, teacherCard: { ...pack.teacherCard, readAloud: original.teacherCard.readAloud } })} />
        {pack.teacherCard.spokenPrompts.map((prompt, index) => <TextField key={prompt.slotId} id={`ece-prompt-${index}`} label={`Spoken prompt ${index + 1}`} value={prompt.text} edited={edited(`prompt-${index}`)} status={prompt.statusLabel}
          onChange={(text) => change(`prompt-${index}`, { ...pack, teacherCard: { ...pack.teacherCard, spokenPrompts: pack.teacherCard.spokenPrompts.map((item, itemIndex) => itemIndex === index ? asTeacherText(item, text) : item) } })}
          onRestore={() => restore(`prompt-${index}`, { ...pack, teacherCard: { ...pack.teacherCard, spokenPrompts: pack.teacherCard.spokenPrompts.map((item, itemIndex) => itemIndex === index ? original.teacherCard.spokenPrompts[index] ?? item : item) } })} />)}
      </section>

      <section className="panel" aria-labelledby="learner-sheet-heading">
        <h2 id="learner-sheet-heading">Learner sheet</h2>
        <p className="field-help">Counts and picture tasks are checked by the server and cannot be edited in this stage.</p>
        <div className="accessible-summary" aria-labelledby="sheet-summary-heading"><h3 id="sheet-summary-heading">Text summary of the sheet</h3><ul>{learnerSummary(pack).map((line) => <li key={line}>{line}</li>)}</ul></div>
        <ZambiaEcePdfPreview pack={pack} part="learner-sheet" />
      </section>

      <section className="panel" aria-labelledby="observation-heading">
        <h2 id="observation-heading">Observation checklist</h2>
        <p><strong>Expected standard:</strong> {pack.observationChecklist.exactExpectedStandard}</p>
        <p><strong>Levels:</strong> Not yet · With help · Independently <Badge kind="warn">SomaPath proposal</Badge></p>
        <ul>{pack.observationChecklist.indicators.map((indicator) => <li key={indicator.key}>{indicator.text}</li>)}</ul>
        <p className="field-help">The standard, levels and indicators are read-only.</p>
      </section>

      <section className="panel" aria-labelledby="parent-heading">
        <h2 id="parent-heading">Parent take-home</h2>
        <TextField id="ece-parent-title" label="Parent page title" value={pack.parentTakeHome.title} edited={edited('parent-title')} status={textStatus} multiline={false}
          onChange={(title) => change('parent-title', { ...pack, parentTakeHome: { ...pack.parentTakeHome, title } })}
          onRestore={() => restore('parent-title', { ...pack, parentTakeHome: { ...pack.parentTakeHome, title: original.parentTakeHome.title } })} />
        <TextField id="ece-parent-purpose" label="Parent activity introduction" value={pack.parentTakeHome.purpose} edited={edited('parent-purpose')} status={textStatus}
          onChange={(purpose) => change('parent-purpose', { ...pack, parentTakeHome: { ...pack.parentTakeHome, purpose } })}
          onRestore={() => restore('parent-purpose', { ...pack, parentTakeHome: { ...pack.parentTakeHome, purpose: original.parentTakeHome.purpose } })} />
        {pack.parentTakeHome.steps.map((step, index) => <TextField key={index} id={`ece-parent-step-${index}`} label={`Home activity step ${index + 1}`} value={step} edited={edited(`parent-step-${index}`)} status={textStatus}
          onChange={(value) => change(`parent-step-${index}`, { ...pack, parentTakeHome: { ...pack.parentTakeHome, steps: pack.parentTakeHome.steps.map((item, itemIndex) => itemIndex === index ? value : item) } })}
          onRestore={() => restore(`parent-step-${index}`, { ...pack, parentTakeHome: { ...pack.parentTakeHome, steps: pack.parentTakeHome.steps.map((item, itemIndex) => itemIndex === index ? original.parentTakeHome.steps[index] ?? item : item) } })} />)}
        <TextField id="ece-parent-safety" label="Safety note" value={pack.parentTakeHome.safetyNote} edited={edited('parent-safety')} status={textStatus}
          onChange={(safetyNote) => change('parent-safety', { ...pack, parentTakeHome: { ...pack.parentTakeHome, safetyNote } })}
          onRestore={() => restore('parent-safety', { ...pack, parentTakeHome: { ...pack.parentTakeHome, safetyNote: original.parentTakeHome.safetyNote } })} />
      </section>
    </div>
    <section className="panel zambia-review-signoff">
      <label className="check-field"><input type="checkbox" checked={draft.reviewSigned} onChange={(event) => onSign(event.target.checked)} /><span><strong>I have reviewed the wording and pictures.</strong><small>An edit clears this sign-off.</small></span></label>
      <button className="button primary" disabled={!draft.reviewSigned || checkState.busy} aria-describedby={!draft.reviewSigned ? 'review-disabled-reason' : undefined} onClick={() => void continueToExport()}>{checkState.busy ? 'Checking edits…' : 'Continue to export'}</button>
      {!draft.reviewSigned && <p id="review-disabled-reason" className="field-help">Review and tick the sign-off before continuing.</p>}
      {checkState.message && <p className="message message-error" role="alert">{checkState.message} Your edit has not been changed.</p>}
    </section>
  </div>;
}
