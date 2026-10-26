import type { Activity, Question, Section } from './workbook.ts';
import { businessCaseCriteria } from './business-case.ts';
import { displayQuestionAnswer, explainAnswer } from './workbook-checks.ts';

/**
 * Proposed classroom scoring, derived from the checked question every time it is shown.
 * The scale follows Ugandan S1 papers: about 4 marks for each short-response item and
 * 5 for each linked part of an extended item, with marks for method, working and answer.
 * These are authored proposals, not an official marking scheme, and need teacher review.
 */
export interface ScoringCriterion { marks: number; evidence: string }

const MARKS = { short: 4, extendedPart: 5 } as const;

function shorten(text: string): string {
  return text.length > 140 ? `${text.slice(0, 137).trimEnd()}…` : text;
}

export function questionCriteria(question: Question, section: Section): ScoringCriterion[] {
  if (section === 'guided' || section === 'integration') return [];
  if (question.kind === 'open') return section === 'extended'
    ? [{ marks: 3, evidence: 'Gives a clear explanation or drawing that matches the assessment guidance.' },
      { marks: 2, evidence: 'Supports the answer with correct values from the situation.' }]
    : [{ marks: 3, evidence: 'Accurate construction or display, as described in the assessment guidance.' },
      { marks: 1, evidence: 'Clear labels and neat work.' }];
  if (question.kind === 'math-task' && question.task.skill === 'business-case') return businessCaseCriteria(question.task);
  const steps = explainAnswer(question).split('\n').map((step) => step.trim()).filter(Boolean);
  // Quote a calculation line from the middle of the working, never an instruction sentence.
  const calculations = steps.slice(1, -1).filter((step) => step.includes('='));
  const middle = calculations[Math.floor(calculations.length / 2)];
  const total = section === 'short' ? MARKS.short : MARKS.extendedPart;
  return [
    { marks: 1, evidence: `Method: ${shorten(steps[0] ?? 'uses a correct method.')}` },
    { marks: total - 2, evidence: `Working: correct intermediate steps${middle ? `, such as ${shorten(middle)}` : '.'}` },
    { marks: 1, evidence: `Answer: ${displayQuestionAnswer(question)}. Accept a valid alternative method.` },
  ];
}

export function questionMarks(question: Question, section: Section): number {
  return questionCriteria(question, section).reduce((total, criterion) => total + criterion.marks, 0);
}

export function activityMarks(activity: Activity): number {
  if (activity.section === 'integration') return activity.integration?.rubric.reduce((total, criterion) => total + criterion.marks, 0) ?? 0;
  return activity.questions.reduce((total, question) => total + questionMarks(question, activity.section), 0);
}

export function scoringText(question: Question, section: Section): string {
  const criteria = questionCriteria(question, section);
  if (!criteria.length) return '';
  const total = criteria.reduce((sum, criterion) => sum + criterion.marks, 0);
  return `Proposed scoring (${total} ${total === 1 ? 'mark' : 'marks'}):\n${criteria.map((criterion) => `${criterion.marks} ${criterion.marks === 1 ? 'mark' : 'marks'}: ${criterion.evidence}`).join('\n')}`;
}

/**
 * "Section A: Guided practice", in the order sections appear. Several extended items share one letter.
 * The Situation of Integration is named as in the NCDC teacher guide.
 */
export function sectionHeading(activities: readonly Pick<Activity, 'id' | 'section'>[], activityId: string): string {
  const order = [...new Set(activities.map((activity) => activity.section))].filter((section) => section !== 'integration');
  const activity = activities.find((candidate) => candidate.id === activityId);
  if (!activity) return '';
  if (activity.section === 'integration') return 'Situation of Integration';
  const letter = String.fromCharCode(65 + order.indexOf(activity.section));
  const extended = activities.filter((candidate) => candidate.section === 'extended');
  const names = { guided: 'Guided practice', short: 'Short-response items', extended: 'Extended response' } as const;
  return `Section ${letter}: ${names[activity.section]}${activity.section === 'extended' && extended.length > 1 ? `, item ${extended.indexOf(activity) + 1}` : ''}`;
}

/** (a), (b), (c) for linked parts; 1, 2, 3 elsewhere. */
export function questionLabel(section: Section, index: number): string {
  return section === 'extended' ? `(${String.fromCharCode(97 + index)})` : `${index + 1}.`;
}
