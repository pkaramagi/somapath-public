import type { ZambiaEceCheckIssue, ZambiaEcePack } from '@somapath/shared';

const URL_OR_HTML = /(?:https?:\/\/|www\.|<\/?[a-z][^>]*>)/i;
// "Name" as a verb ("let the child name it") is not a request for a name.
const PERSONAL_DATA = /\b(?:learner|child|parent|caregiver)(?:'s)?\s+(?:full\s+)?(?:name(?!\s+(?:it|them|the|a|an|each|this|that|these|those|one|every)\b)|address|phone|telephone|contact|date of birth)\b|\b(?:home address|phone number|telephone number|date of birth)\b/i;

function issue(path: string, message: string): ZambiaEceCheckIssue {
  return { code: 'TEACHER_TEXT_INVALID', path, message };
}

/** Checks editable teacher wording without changing it. */
export function checkZambiaEceTeacherText(pack: ZambiaEcePack): ZambiaEceCheckIssue[] {
  const fields: Array<[string, string]> = [
    ['pack.teacherCard.title', pack.teacherCard.title],
    ['pack.teacherCard.readAloud.text', pack.teacherCard.readAloud.text],
    ...pack.teacherCard.spokenPrompts.map((prompt, index): [string, string] => [`pack.teacherCard.spokenPrompts.${index}.text`, prompt.text]),
    ['pack.parentTakeHome.title', pack.parentTakeHome.title],
    ['pack.parentTakeHome.purpose', pack.parentTakeHome.purpose],
    ...pack.parentTakeHome.steps.map((step, index): [string, string] => [`pack.parentTakeHome.steps.${index}`, step]),
    ['pack.parentTakeHome.safetyNote', pack.parentTakeHome.safetyNote],
  ];
  return fields.flatMap(([path, value]) => {
    const issues: ZambiaEceCheckIssue[] = [];
    if (URL_OR_HTML.test(value)) issues.push(issue(path, 'Remove web links and HTML before previewing or exporting.'));
    if (PERSONAL_DATA.test(value)) issues.push(issue(path, 'Remove requests for learner or family personal details.'));
    return issues;
  });
}
