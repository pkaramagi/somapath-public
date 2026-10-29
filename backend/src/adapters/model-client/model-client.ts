import type {
  AnalysePaperResponse,
  ModelProvider,
  ReviewWordingRequest,
  ReviewWordingResponse,
  WorkbookDraft,
  ZambiaEceCatalogueRecord,
  ZambiaEcePack,
} from '@somapath/shared';
import type { AnalysePaperInput } from './muse-prompts.ts';
import type { MistakeNoteInput } from './mistake-notes.ts';
import type { StorySceneInput } from './story-scene.ts';
import type { PracticeContext } from '../../content/types.ts';
import type { TermPlanningInput } from './term-plan-prompt.ts';
import type { TermTestPlanningInput } from './term-test-prompt.ts';

/**
 * Provider-neutral contract for the language model. Services depend on this,
 * never on an SDK. Only the minimum data needed is sent: no names, no user IDs,
 * no child data.
 */
export interface WorkbookGenerationInput extends PracticeContext {
  adjust?: 'easier' | 'harder';
  preparedDraft: WorkbookDraft;
  requiredPhrases?: Readonly<Record<string, readonly string[]>>;
  /** Real Ugandan place names: Muse-written items may use them as settings but never give directions between them. */
  placeNames?: readonly string[];
}

/** A passage that kept its prepared wording, and the rule its rewording broke. Never the text itself. */
export interface KeptPassage { id: string; kind: string; rule: string }

export interface ModelDraft {
  provider: ModelProvider;
  /** Untrusted until the domain schema accepts it. */
  raw: unknown;
  /** `kept`: passages that kept their prepared wording because the reworded text broke a rule. */
  meta: { model: string; durationMs: number; kept?: KeptPassage[]; authored?: string[]; checkedPassages?: string[] };
}

export interface ZambiaEceGenerationInput {
  catalogue: ZambiaEceCatalogueRecord;
  preparedPack: ZambiaEcePack;
  /** 'scene': Muse also chooses the counting scene (count-and-trace packs). 'wording': the scene stays prepared; Muse rewrites the story and prompts. */
  mode?: 'scene' | 'wording';
}

export interface ZambiaEceModelDraft {
  provider: ModelProvider;
  /** Untrusted until the strict ECE response schema and semantic checks accept it. */
  raw: unknown;
  meta: { model: string; durationMs: number; demo: boolean };
}

export interface ModelRequestOptions { signal?: AbortSignal; onModel?: (model: string) => void }

export interface ModelClient {
  draftLessonPlan(workbook: import('@somapath/shared').Workbook, options?: ModelRequestOptions): Promise<unknown>;
  readonly provider: ModelProvider;
  planTerm(input: TermPlanningInput, options?: ModelRequestOptions): Promise<unknown>;
  planTermTest(input: TermTestPlanningInput, options?: ModelRequestOptions): Promise<unknown>;
  generateWorkbookDraft(input: WorkbookGenerationInput, options?: ModelRequestOptions): Promise<ModelDraft>;
  /** Generates only the bounded Zambia ECE scene, story and spoken-prompt response. */
  generateZambiaEcePack(input: ZambiaEceGenerationInput, options?: ModelRequestOptions): Promise<ZambiaEceModelDraft>;
  /** Reads a teacher's exam page and maps each question to a verified outcome. The page is not stored. */
  analysePaper(input: AnalysePaperInput, options?: ModelRequestOptions): Promise<AnalysePaperResponse>;
  /** Explains code-computed wrong answers in one line each; untrusted until the note checks pass. Optional: the mock client has none. */
  explainMistakes?(patterns: MistakeNoteInput[], options?: ModelRequestOptions): Promise<unknown>;
  /** Reads a guided story or speaking-card set and returns a structured scene description; untrusted until checked. */
  describeStoryScene?(input: StorySceneInput, options?: ModelRequestOptions): Promise<unknown>;
  /** Suggests clearer wording for teaching passages; suggestions are verified and never applied automatically. */
  reviewWording(input: ReviewWordingRequest, options?: ModelRequestOptions): Promise<ReviewWordingResponse>;
}

export const MODEL_CLIENT_ERROR_KINDS = [
  'rate_limited',
  'unavailable',
  'timeout',
  'auth',
  'billing',
  'bad_request',
  'truncated',
  'refused',
  'malformed',
] as const;
export type ModelClientErrorKind = (typeof MODEL_CLIENT_ERROR_KINDS)[number];

/** Thrown by adapters. `message` is for logs only and is never sent to clients. */
export class ModelClientError extends Error {
  override readonly name = 'ModelClientError';

  constructor(
    readonly kind: ModelClientErrorKind,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }
}
