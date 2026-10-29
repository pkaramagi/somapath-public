import { z } from 'zod';
import type { Workbook } from './workbook.ts';
import type { ZambiaEcePack } from './zambia-ece.ts';
import { ZAMBIA_ECE_OBJECT_ICONS } from './zambia-ece-icons.ts';

export const KeptRuleSchema = z.enum(['quantity', 'unit', 'context', 'answer_leak', 'method_hint', 'decision_margin', 'wrong_skill', 'reply_invalid', 'wording_rule']);
export const PreparedReasonSchema = z.strictObject({ id: z.string().min(1).max(60), code: KeptRuleSchema });
export const KEPT_RULE_LABELS: Record<z.infer<typeof KeptRuleSchema>, string> = {
  quantity: 'a quantity was added, lost or missing from the situation',
  unit: 'a unit changed',
  context: 'required names or places changed',
  answer_leak: 'the story gave away an answer',
  method_hint: 'the wording gave away the method',
  decision_margin: 'the decision was too close to call',
  wrong_skill: 'a part did not practise the selected outcome',
  reply_invalid: 'the reply was incomplete or unusable',
  wording_rule: 'the wording broke a studio rule',
};

/** Only bounded codes leave the server; unknown rules never become invented specific explanations. */
export function keptRuleCode(rule: string): z.infer<typeof KeptRuleSchema> {
  if (/states the answer|gave away/.test(rule)) return 'answer_leak';
  if (/too close/.test(rule)) return 'decision_margin';
  if (/number|quantity/.test(rule)) return 'quantity';
  if (/unit/.test(rule)) return 'unit';
  if (/name or place/.test(rule)) return 'context';
  if (/method/.test(rule)) return 'method_hint';
  if (/outcome/.test(rule)) return 'wrong_skill';
  if (/unusable|malformed|truncated|refused/.test(rule)) return 'reply_invalid';
  return 'wording_rule';
}

/** Claims follow server-set per-section evidence. They describe generation, not a new approval of teacher edits. */
export function workbookCheckReceipt(workbook: Workbook, edited = false): string[] {
  const lines = [workbook.provider === 'mock' ? 'Prepared content checked. Muse did not write this demo.' : 'Muse drafts are checked by the studio, then reviewed by you.'];
  const questions = workbook.activities.flatMap((activity) => activity.questions);
  const calculated = questions.filter((question) => question.kind !== 'open').length;
  if (calculated) lines.push(calculated + ' answers calculated by SomaPath, not by Muse.');
  if (workbook.objectiveId.includes('-ENG-')) lines.push('English answer guides are proposals. The teacher assesses each response.');
  const checked = workbook.activities.reduce((sum, activity) => sum + (activity.wordingChecks ?? 0), 0);
  if (checked) lines.push(checked + ' Muse passages checked for unchanged numbers, units and required context.');
  const authored = workbook.objectiveId.includes('-MATH-') ? workbook.activities.filter((activity) => activity.section === 'extended' && workbook.museItems?.includes(activity.id)).length : 0;
  if (authored) lines.push('Muse wrote ' + authored + ' extended item(s); SomaPath checked the numbers and decision margin.');
  const reasons = workbook.activities.flatMap((activity) => activity.preparedReasons ?? []);
  const counts = new Map<z.infer<typeof KeptRuleSchema>, number>();
  for (const reason of reasons) counts.set(reason.code, (counts.get(reason.code) ?? 0) + 1);
  for (const [code, count] of counts) lines.push(count + ' passage(s) kept prepared wording because ' + KEPT_RULE_LABELS[code] + '.');
  if (!reasons.length && workbook.preparedPassages?.length) lines.push(workbook.preparedPassages.length + ' passage(s) use prepared wording. No refusal reason is recorded.');
  if (edited) lines.push('These checks describe the generated draft. Your changes need a fresh check and teacher review before printing.');
  lines.push('Automatic checks do not assess a learner drawing or prove teaching quality. Read the flagged checks before printing.');
  return lines;
}

// Optional Job 23 evidence: read only what its checked picture schema supplies; no Zambia contract conflict.
const PictureReceiptSchema = z.looseObject({ picture: z.looseObject({
  origin: z.literal('muse'), samModel: z.literal('sam-3.1'), samCount: z.int().min(1).max(40), requiredCount: z.int().min(1).max(40),
}).refine((picture) => picture.samCount === picture.requiredCount).optional() });

export function zambiaCheckReceipt(pack: ZambiaEcePack, edited = false): string[] {
  const lines = [pack.provider === 'mock' ? 'Prepared content checked. Muse did not write this demo.' : 'Muse wording is checked by the studio, then reviewed by you.',
    'Counts, choices and pictures checked against the syllabus limits.'];
  const reasons = [pack.scene.rejectedMuseReason, pack.teacherCard.readAloud.rejectedMuseReason, ...pack.teacherCard.spokenPrompts.map((prompt) => prompt.rejectedMuseReason)].filter((reason): reason is string => !!reason);
  if (reasons.length) lines.push(reasons.length + ' component(s) kept prepared content after a Muse check failed.');
  const picture = PictureReceiptSchema.safeParse(pack.parentTakeHome);
  const colouring = pack.parentTakeHome.colouring;
  if (picture.success && picture.data.picture && colouring && picture.data.picture.samCount === colouring.count) {
    lines.push('SAM 3.1 counted ' + picture.data.picture.samCount + ' ' + ZAMBIA_ECE_OBJECT_ICONS[colouring.iconKey].plural + ' in Muse Image\'s picture.');
  }
  if (edited) lines.push('The pack has edits. Run the checks and review it again before printing.');
  lines.push('A teacher still checks that the language and activity suit the class.');
  return lines;
}
