import type { ZambiaEceObjectIconKey } from '@somapath/shared';

export type Place = 'Chipata' | 'Mongu' | 'Kasama' | 'Livingstone' | 'Solwezi';

/** Prepared wording and checked task data for one pack. Exact syllabus fields come from the catalogue record. */
export interface PackContent {
  packId: string;
  place: Place;
  settingDescription: string;
  characters: [string, string];
  sceneObjects: ZambiaEceObjectIconKey[];
  sceneGroups?: Array<{ id: string; iconKey: ZambiaEceObjectIconKey; count: number }>;
  /** Learner-sheet tasks; parsed and checked against the catalogue when the pack is built. */
  tasks: unknown[];
  facet: string;
  title: string;
  purpose: string;
  materials: Array<{ text: string; iconKey?: ZambiaEceObjectIconKey; quantity?: number }>;
  preparation: string[];
  steps: string[];
  prompts: Array<[slotId: string, text: string]>;
  story: string;
  safetyNotes: string[];
  competenceLink: string;
  indicators: Array<{ key: string; text: string; taskIds: string[] }>;
  limitation: string;
  parent: { title: string; purpose: string; materials: string[]; steps: string[] };
  /** Only for packs that count a pictured object; the parent page then shows a stall scene to colour and count. */
  colouring?: { iconKey: ZambiaEceObjectIconKey; count: number };
  /** The label on the story and prompts when it is not demo wording, e.g. wording Muse wrote ahead of time. */
  textLabel?: string;
}

export const OBJECT_SAFETY = 'Use objects too large to swallow. Keep bottle tops under adult supervision.';
export const OBSERVE_STEP = 'Observe each learner. Record one level per indicator on the separate checklist.';
