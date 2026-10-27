import type { Audience, CountryCode, Difficulty, Language, PracticeDefinition, Question, SectionPlan } from '@somapath/shared';
import type { Rng } from './random.ts';
import type { Cast } from './characters.ts';

/** Only curriculum context and practice settings; no credentials or learner data. */
export interface PracticeContext {
  objectiveId: string; objectiveText: string; countryCode: CountryCode; curriculumId: string;
  gradeOrAgeBand: string; subject: string; topic: string; audience: Audience;
  sections: SectionPlan; difficulty: Difficulty; language: Language; promptVersion: string;
  variation?: number;
  curriculumContext?: { term: number | null; theme: string | null; competency: string | null };
  /** The teacher's one-line description of the learners' surroundings (AI mode only). */
  localContext?: string;
}

type Distribute<T> = T extends Question ? Omit<T, 'id' | 'prompt' | 'expectedAnswer'> : never;
/** Question data without wording or answer: the answer is always calculated, never authored. */
export type QuestionBody = Distribute<Question>;

/** Everything a topic builder needs. `level` is 0 (gentle), 1 (core) or 2 (more challenging). */
export interface Build {
  objectiveId: string;
  definition: PracticeDefinition;
  level: 0 | 1 | 2;
  rng: Rng;
  cast: Cast;
  /** Story frames already used in this draft, by skill, so settings do not repeat. */
  usedFrames: Map<string, Set<number>>;
}

/** A guided-practice item: checked data plus a teaching story that may explain the method. */
export interface GuidedItem { body: QuestionBody; story: string }

/** One situation, linked parts, and the numbers that every checked part depends on. */
export interface ExtendedItem {
  title: string;
  situation: string;
  facts: number[];
  parts: { body: QuestionBody; prompt: string }[];
}

/** NCDC Situation of Integration: scenario, support, resources and task, assessed with C1–C4. */
export interface IntegrationItem {
  title: string;
  scenario: string;
  support: string;
  resources: string;
  task: string;
  /** Teacher notes with an expected solution outline, computed from the same numbers. */
  guide: string;
  indicators: { interpretation: string[]; resources: string[]; coherence: string[]; excellence: string[] };
}

export interface TopicBuilder {
  guided(build: Build, index: number): GuidedItem;
  extended(build: Build): ExtendedItem;
  /** A second, different scenario, used for the second extended item so a workbook never repeats a setting. */
  extendedAlt?(build: Build): ExtendedItem;
  /** Short items reuse guided data; some tasks drop story units so the exam item reads naturally. */
  shortBody?(body: QuestionBody): QuestionBody;
  /**
   * Exam wording for a short item, built only from its checked data. Drawing and data tasks have no calculation
   * to phrase; word problems vary their setting. Undefined falls back to the shared plain wording.
   */
  shortPrompt?(body: QuestionBody, build: Build): string | undefined;
}
