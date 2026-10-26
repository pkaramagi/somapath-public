import type { Audience, CountryCode, Difficulty, Language } from '@somapath/shared';

/** Only curriculum context and practice settings; no credentials or learner data. */
export interface PracticeContext {
  objectiveId: string; objectiveText: string; countryCode: CountryCode; curriculumId: string;
  gradeOrAgeBand: string; subject: string; topic: string; audience: Audience;
  activityCount: number; difficulty: Difficulty; language: Language; promptVersion: string;
  variation?: number;
  activityFormat?: 'classroom' | 'assessment';
  curriculumContext?: { term: number | null; theme: string | null; competency: string | null };
}
