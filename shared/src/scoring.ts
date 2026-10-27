import type { Activity, Question, Section } from './workbook.ts';
import { businessCaseCriteria } from './business-case.ts';
import { displayQuestionAnswer, explainAnswer } from './workbook-checks.ts';

/**
 * Proposed classroom scoring, derived from the checked question every time it is shown.
 * About 4 scores for each short-response item and 5 for each linked part of an extended item,
 * for method, working and answer. New-curriculum papers and guides say "scores", not "marks"
 * (docs/curriculum/UGANDA-PAPER-STYLE.md). These are proposals, not an official scheme.
 */
export interface ScoringCriterion { marks: number; evidence: string }

const MARKS = { short: 4, extendedPart: 5 } as const;
const UNIT = /(?<=\d\s?)(?:%|°|\s(?:shillings|km|m|cm|mm|m²|cm²|m³|cm³|kg|g|litres?|hours?|minutes?|days?|years?|km\/h|bags?|people|learners))(?=$|[\s.,;)])/;

function shorten(text: string): string {
  return text.length > 140 ? `${text.slice(0, 137).trimEnd()}…` : text;
}

export function questionCriteria(question: Question, section: Section): ScoringCriterion[] {
  if (section === 'guided' || section === 'integration') return [];
  if (question.kind === 'open' && question.criteria) return question.criteria;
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
  const answer = displayQuestionAnswer(question);
  // UNEB's scoring guide gives the unit its own score; a bare number keeps that score for working.
  const unit = UNIT.exec(answer)?.[0];
  return [
    { marks: 1, evidence: `Method: ${shorten(steps[0] ?? 'uses a correct method.')}` },
    { marks: total - (unit ? 3 : 2), evidence: `Working: correct intermediate steps${middle ? `, such as ${shorten(middle)}` : '.'}` },
    { marks: 1, evidence: `Answer: ${answer}.` },
    ...(unit ? [{ marks: 1, evidence: `Unit: the answer is written with its unit (${unit.trim()}).` }] : []),
  ];
}

export function questionMarks(question: Question, section: Section): number {
  return questionCriteria(question, section).reduce((total, criterion) => total + criterion.marks, 0);
}

export function activityMarks(activity: Activity): number {
  if (activity.section === 'integration') return activity.integration?.rubric.reduce((total, criterion) => total + criterion.marks, 0) ?? 0;
  return activity.questions.reduce((total, question) => total + questionMarks(question, activity.section), 0);
}

/** "1 score", "4 scores": the word Ugandan new-curriculum papers use. */
export function scoreText(value: number): string {
  return `${value} ${value === 1 ? 'score' : 'scores'}`;
}

/** A part that asks for a decision or advice: either choice earns the score when its reason follows from correct figures. */
const DECISION = /\b(?:advise|decide|should|justify|recommend|is (?:it|this|that) (?:enough|possible|fair|better|correct)|which (?:option|offer|plan|choice|shop))\b/i;

/** A part that asks for a decision or advice, as the last part of most UNEB items does. */
export function isDecisionPart(question: Pick<Question, 'prompt'>): boolean {
  return DECISION.test(question.prompt);
}

/** The standard notes regional scoring guides print beside a part. */
export function scoringNotes(question: Question, section: Section): string[] {
  if (section !== 'short' && section !== 'extended') return [];
  return ['Accept any other correct method.', ...(isDecisionPart(question) ? ['Accept either decision when the reason follows from correct figures.'] : [])];
}

export function scoringText(question: Question, section: Section): string {
  const criteria = questionCriteria(question, section);
  if (!criteria.length) return '';
  const total = criteria.reduce((sum, criterion) => sum + criterion.marks, 0);
  return [`Proposed scoring (${scoreText(total)}):`, ...criteria.map((criterion) => `${scoreText(criterion.marks)}: ${criterion.evidence}`), ...scoringNotes(question, section)].join('\n');
}

/**
 * "Section A: Guided practice", in the order sections appear. Extended items are numbered
 * "Item 1", "Item 2" within their section, as on UNEB and school papers; they share one letter.
 * The Situation of Integration is named as in the NCDC teacher guide.
 */
export function sectionHeading(activities: readonly Pick<Activity, 'id' | 'section'>[], activityId: string): string {
  const order = [...new Set(activities.map((activity) => activity.section))].filter((section) => section !== 'integration');
  const activity = activities.find((candidate) => candidate.id === activityId);
  if (!activity) return '';
  if (activity.section === 'integration') return 'Situation of Integration';
  const letter = String.fromCharCode(65 + order.indexOf(activity.section));
  const extended = activities.filter((candidate) => candidate.section === 'extended');
  if (activity.section === 'extended') return `Section ${letter}: Item ${extended.indexOf(activity) + 1}`;
  const names = { guided: 'Guided practice', short: 'Short-response items' } as const;
  return `Section ${letter}: ${names[activity.section]}`;
}

/** (a), (b), (c) for linked parts; 1, 2, 3 elsewhere. */
export function questionLabel(section: Section, index: number): string {
  return section === 'extended' ? `(${String.fromCharCode(97 + index)})` : `${index + 1}.`;
}
