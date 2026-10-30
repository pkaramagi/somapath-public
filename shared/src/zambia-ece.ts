import { z } from 'zod';
import { PrintBrandingSchema } from './print-branding.ts';
import { ScenePictureSchema, ZambiaRowPictureSchema, SCENE_MIN_CONFIDENCE } from './scene-picture.ts';
import {
  ZAMBIA_ECE_CIRCLE_RULES,
  ZAMBIA_ECE_NUMERAL_TRACES,
  ZAMBIA_ECE_OBJECT_ICONS,
  ZAMBIA_ECE_PATTERN_TRACES,
  ZAMBIA_ECE_SHAPE_TRACES,
  ZAMBIA_ECE_TARGET_SOUNDS,
} from './zambia-ece-icons.ts';
import { ModelProviderSchema } from './workbook.ts';

export const ZAMBIA_ECE_STARTER_COMPETENCE_ID = 'zm-ece-2024-pms-a-0.1.1.2.1' as const;
/** The drawn colouring scene has room for this many counting objects on the stall table. */
export const ZAMBIA_ECE_SCENE_MAX_OBJECTS = 5;
export const ZAMBIA_ECE_DEMO_LABEL = 'Demo content — not from live Muse' as const;
export const ZAMBIA_ECE_PROMPT_VERSION = 'zambia_ece_scene_v2' as const;
/** Wording mode: the scene stays prepared and Muse rewrites the story and spoken prompts. */
export const ZAMBIA_ECE_WORDING_PROMPT_VERSION = 'zambia_ece_wording_v1' as const;

export const ZambiaEceTaskKindSchema = z.enum(['count-and-circle', 'match-left-to-right', 'trace-number', 'picture-operation', 'trace-shape', 'trace-pattern', 'initial-sound', 'circle-pictures']);
export type ZambiaEceTaskKind = z.infer<typeof ZambiaEceTaskKindSchema>;

export const ZambiaEceObjectIconKeySchema = z.enum(
  Object.keys(ZAMBIA_ECE_OBJECT_ICONS) as [keyof typeof ZAMBIA_ECE_OBJECT_ICONS, ...(keyof typeof ZAMBIA_ECE_OBJECT_ICONS)[]],
);
export const ZambiaEceTraceNumeralSchema = z.union(
  Object.keys(ZAMBIA_ECE_NUMERAL_TRACES).map(Number).map((value) => z.literal(value)) as [z.ZodLiteral<number>, ...z.ZodLiteral<number>[]],
);

const SourceReferenceSchema = z.strictObject({
  title: z.string().min(1).max(200),
  year: z.literal(2024),
  physicalPages: z.array(z.int().positive()).min(1).max(5),
  printedPages: z.array(z.int().positive()).min(1).max(5),
  verification: z.literal('checked-against-rendered-page'),
});

const TeacherTextCorrectionSchema = z.strictObject({
  fieldPath: z.string().min(1).max(160),
  printed: z.string().min(1).max(300),
  correctedBritish: z.string().min(1).max(300),
  reason: z.literal('spelling-or-obvious-print-error'),
});

export const ZambiaEceNumberRangeSchema = z.strictObject({ min: z.int().min(0).max(100), max: z.int().min(0).max(100) })
  .refine((range) => range.min <= range.max, { message: 'Range minimum cannot exceed its maximum.', path: ['max'] });

export const ZambiaEceCatalogueRecordSchema = z.strictObject({
  id: z.string().regex(/^zm-ece-2024-(eng|pms)-(a|b)-0\.[12]\.\d+\.\d+\.\d+$/),
  curriculumId: z.literal('zm-ece-2024'),
  countryCode: z.literal('ZM'),
  educationStage: z.literal('early-childhood'),
  section: z.enum(['A', 'B']),
  level: z.enum(['Nursery', 'Reception']),
  ageBand: z.enum(['3–4 years', '4–5 years']),
  learningArea: z.enum(['English Language', 'Pre-Mathematics and Science']),
  component: z.enum(['Listening and Speaking', 'Pre-reading', 'Pre-writing']).optional(),
  topic: z.strictObject({ code: z.string().min(1).max(30), exactName: z.string().min(1).max(160) }),
  subTopic: z.strictObject({ code: z.string().min(1).max(30), exactName: z.string().min(1).max(160) }),
  canonicalCode: z.string().regex(/^0\.[12]\.\d+\.\d+\.\d+$/),
  printedCode: z.string().min(1).max(30),
  exactCompetence: z.string().min(1).max(500),
  exactLearningActivities: z.array(z.string().min(1).max(700)).min(1).max(40),
  exactExpectedStandard: z.string().min(1).max(500),
  source: SourceReferenceSchema,
  teacherTextCorrections: z.array(TeacherTextCorrectionSchema).max(20),
  /** A speaking-and-doing competence has no picture sheet; its pack prints three pages. */
  delivery: z.enum(['picture-sheet', 'oral']).optional(),
  allowedTaskKinds: z.array(ZambiaEceTaskKindSchema).max(8),
  limits: z.strictObject({
    oral: ZambiaEceNumberRangeSchema,
    picture: ZambiaEceNumberRangeSchema,
    written: ZambiaEceNumberRangeSchema,
    maxTaskBands: z.int().min(1).max(10),
    maxResponses: z.int().min(1).max(40),
    /** Source limits for picture sums ("up to the sum of 5") and take-away results ("up to the difference of 4"). */
    operations: z.strictObject({ maxSum: z.int().min(1).max(20), maxDifference: z.int().min(1).max(20) }).optional(),
  }),
  coverageNotes: z.array(z.string().min(1).max(500)).max(10),
});
export type ZambiaEceCatalogueRecord = z.infer<typeof ZambiaEceCatalogueRecordSchema>;

const RangeSchema = z.strictObject({ min: z.int().min(0).max(100), max: z.int().min(0).max(100) });
const ActionWordSchema = z.enum(['Count', 'Circle', 'Match', 'Trace']);
const SceneGroupSchema = z.strictObject({
  id: z.string().min(1).max(60),
  iconKey: ZambiaEceObjectIconKeySchema,
  shownCount: z.int().min(0).max(20),
});
const SceneMatchPairSchema = z.strictObject({
  pairId: z.string().min(1).max(60),
  numeral: z.int().min(0).max(20),
  iconKey: ZambiaEceObjectIconKeySchema,
  shownCount: z.int().min(0).max(20),
});

export const ZambiaEceSceneSchema = z.strictObject({
  origin: z.enum(['prepared', 'muse', 'rejected-with-reason']),
  statusLabel: z.string().min(1).max(160),
  rejectedMuseReason: z.string().min(1).max(300).optional(),
  setting: z.strictObject({
    place: z.enum(['Chipata', 'Mongu', 'Kasama', 'Livingstone', 'Solwezi']),
    description: z.string().min(1).max(300),
  }),
  characters: z.array(z.strictObject({
    name: z.string().regex(/^[A-Za-z][A-Za-z'-]{1,29}$/),
    fictional: z.literal(true),
  })).min(1).max(4),
  objects: z.array(ZambiaEceObjectIconKeySchema).min(1).max(10),
  groups: z.array(SceneGroupSchema).max(10),
  matchPairs: z.array(SceneMatchPairSchema).max(10),
});
export type ZambiaEceScene = z.infer<typeof ZambiaEceSceneSchema>;

const CommonTaskFields = {
  id: z.string().min(1).max(60),
  observationIndicatorKey: z.string().min(1).max(80),
  actionWords: z.array(ActionWordSchema).min(1).max(2),
};

export const CountAndCircleTaskSchema = z.strictObject({
  ...CommonTaskFields,
  kind: z.literal('count-and-circle'),
  oralRange: RangeSchema,
  writtenNumeralRange: RangeSchema,
  groups: z.array(z.strictObject({
    sceneGroupId: z.string().min(1).max(60),
    iconKey: ZambiaEceObjectIconKeySchema,
    shownCount: z.int().min(0).max(20),
    choices: z.array(z.int().min(0).max(20)).min(2).max(4),
    correctNumeral: z.int().min(0).max(20),
  })).min(1).max(5),
});

/** The left side of a match: a numeral to match to a group, or a picture to match to the same picture. */
const MatchVisualSchema = z.union([
  z.strictObject({ numeral: z.int().min(0).max(20) }),
  z.strictObject({ iconKey: ZambiaEceObjectIconKeySchema }),
]);
const MatchPictureSchema = z.strictObject({
  iconKey: ZambiaEceObjectIconKeySchema,
  shownCount: z.int().min(0).max(20),
});
export const MatchLeftToRightTaskSchema = z.strictObject({
  ...CommonTaskFields,
  kind: z.literal('match-left-to-right'),
  direction: z.literal('left-to-right'),
  pairs: z.array(z.strictObject({
    pairId: z.string().min(1).max(60),
    left: MatchVisualSchema,
    right: MatchPictureSchema,
  })).min(2).max(5),
  rightOrder: z.array(z.string().min(1).max(60)).min(2).max(5),
});

export const TraceNumberTaskSchema = z.strictObject({
  ...CommonTaskFields,
  kind: z.literal('trace-number'),
  numerals: z.array(ZambiaEceTraceNumeralSchema).min(1).max(5),
  traceGlyphKey: z.literal('somapath-numeral-dotted-v1'),
  repetitions: z.int().min(1).max(3),
  startDot: z.literal(true),
});

/** Add two pictured groups, or take some away (drawn crossed out), then circle the numeral for the result. */
export const PictureOperationTaskSchema = z.strictObject({
  ...CommonTaskFields,
  kind: z.literal('picture-operation'),
  rows: z.array(z.strictObject({
    id: z.string().min(1).max(60),
    operation: z.enum(['add', 'take-away']),
    iconKey: ZambiaEceObjectIconKeySchema,
    startCount: z.int().min(0).max(20),
    changeCount: z.int().min(0).max(20),
    choices: z.array(z.int().min(0).max(20)).min(2).max(4),
    correctNumeral: z.int().min(0).max(20),
  })).min(1).max(4),
});

export const TraceShapeTaskSchema = z.strictObject({
  ...CommonTaskFields,
  kind: z.literal('trace-shape'),
  shapes: z.array(z.enum(Object.keys(ZAMBIA_ECE_SHAPE_TRACES) as [keyof typeof ZAMBIA_ECE_SHAPE_TRACES, ...(keyof typeof ZAMBIA_ECE_SHAPE_TRACES)[]])).min(1).max(4),
});

/** Pre-writing patterns traced left to right, optionally from one picture to another. */
export const TracePatternTaskSchema = z.strictObject({
  ...CommonTaskFields,
  kind: z.literal('trace-pattern'),
  rows: z.array(z.strictObject({
    pattern: z.enum(Object.keys(ZAMBIA_ECE_PATTERN_TRACES) as [keyof typeof ZAMBIA_ECE_PATTERN_TRACES, ...(keyof typeof ZAMBIA_ECE_PATTERN_TRACES)[]]),
    fromIcon: ZambiaEceObjectIconKeySchema.optional(),
    toIcon: ZambiaEceObjectIconKeySchema.optional(),
  })).min(1).max(5),
});

/** The teacher says each picture's name; the learner circles the one that starts with the letter's sound. */
export const InitialSoundTaskSchema = z.strictObject({
  ...CommonTaskFields,
  kind: z.literal('initial-sound'),
  rows: z.array(z.strictObject({
    id: z.string().min(1).max(60),
    letter: z.enum(ZAMBIA_ECE_TARGET_SOUNDS),
    pictures: z.array(ZambiaEceObjectIconKeySchema).length(3),
  })).min(1).max(4),
});

/** The teacher says each row's rule; the learner circles every picture that fits it. */
export const CirclePicturesTaskSchema = z.strictObject({
  ...CommonTaskFields,
  kind: z.literal('circle-pictures'),
  rows: z.array(z.strictObject({
    id: z.string().min(1).max(60),
    rule: z.enum(Object.keys(ZAMBIA_ECE_CIRCLE_RULES) as [keyof typeof ZAMBIA_ECE_CIRCLE_RULES, ...(keyof typeof ZAMBIA_ECE_CIRCLE_RULES)[]]),
    pictures: z.array(z.strictObject({ iconKey: ZambiaEceObjectIconKeySchema, size: z.enum(['big', 'small']).optional() })).min(2).max(4),
  })).min(1).max(4),
});

export const ZambiaEceTaskSchema = z.discriminatedUnion('kind', [
  CountAndCircleTaskSchema,
  MatchLeftToRightTaskSchema,
  TraceNumberTaskSchema,
  PictureOperationTaskSchema,
  TraceShapeTaskSchema,
  TracePatternTaskSchema,
  InitialSoundTaskSchema,
  CirclePicturesTaskSchema,
]);
export type ZambiaEceTask = z.infer<typeof ZambiaEceTaskSchema>;

export const SHEET_OBJECT_PROMPT_VERSION = 'zambia_sheet_object_v1' as const;
export const SHEET_OBJECT_MAX_BYTES = 40_000;
export const ZambiaSheetObjectPictureSchema = ZambiaRowPictureSchema.omit({ taskId: true, groupId: true, promptVersion: true, requiredCount: true, samCount: true, confidences: true }).extend({
  iconKey: ZambiaEceObjectIconKeySchema,
  promptVersion: z.literal(SHEET_OBJECT_PROMPT_VERSION),
  samCount: z.literal(1),
  confidences: z.tuple([z.number().min(SCENE_MIN_CONFIDENCE).max(1)]),
  data: z.string().min(24).max(Math.ceil(SHEET_OBJECT_MAX_BYTES / 3) * 4).regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
});
export type ZambiaSheetObjectPicture = z.infer<typeof ZambiaSheetObjectPictureSchema>;

export const ZAMBIA_ECE_MAX_PRACTICE_PAGES = 3;
/** A practice page is used in class (printed after the picture sheet) or sent home (printed after the take-home assignment). */
export const ZambiaEcePracticePageSchema = z.strictObject({
  id: z.string().regex(/^practice-\d{1,6}$/),
  use: z.enum(['class', 'home']),
  tasks: z.array(ZambiaEceTaskSchema).min(1).max(10),
});
export type ZambiaEcePracticePage = z.infer<typeof ZambiaEcePracticePageSchema>;

export const ZambiaEceAuthoredTextSchema = z.strictObject({
  text: z.string().min(1).max(1800),
  origin: z.enum(['prepared', 'muse', 'teacher', 'rejected-with-reason']),
  slotId: z.string().min(1).max(60),
  rejectedMuseReason: z.string().min(1).max(300).optional(),
  statusLabel: z.string().min(1).max(380),
});

const PrintableTextSchema = z.string().min(1).max(600);
export const ZambiaEcePackSchema = z.strictObject({
  id: z.string().regex(/^zm-ece-pack-[a-z0-9-]+$/),
  competenceId: z.string().regex(/^zm-ece-2024-(eng|pms)-(a|b)-0\.[12]\.\d+\.\d+\.\d+$/),
  catalogueVersion: z.string().regex(/^zm-ece-2024-[a-z0-9-]+$/),
  countryCode: z.literal('ZM'),
  language: z.literal('en'),
  model: z.string().min(1).max(80).optional(),
  provider: z.enum(['mock', 'meta']),
  promptVersion: z.string().min(1).max(80),
  generatedAt: z.iso.datetime(),
  reviewed: z.boolean(),
  demoLabel: z.literal(ZAMBIA_ECE_DEMO_LABEL).optional(),
  scene: ZambiaEceSceneSchema,
  context: z.strictObject({
    section: z.enum(['A', 'B']),
    level: z.enum(['Nursery', 'Reception']),
    ageBand: z.enum(['3–4 years', '4–5 years']),
    learningArea: z.enum(['English Language', 'Pre-Mathematics and Science']),
    topicCode: z.string().min(1).max(30),
    topicName: z.string().min(1).max(160),
    subTopicCode: z.string().min(1).max(30),
    subTopicName: z.string().min(1).max(160),
    printedCode: z.string().min(1).max(30),
    exactCompetence: z.string().min(1).max(500),
    exactExpectedStandard: z.string().min(1).max(500),
    sourceTitle: z.string().min(1).max(200),
    sourceYear: z.int().min(1900).max(2100),
    sourcePrintedPages: z.array(z.int().positive()).min(1).max(5),
  }),
  focus: z.strictObject({ facet: PrintableTextSchema, limitations: z.array(PrintableTextSchema).min(1).max(5) }),
  teacherCard: z.strictObject({
    title: PrintableTextSchema,
    purpose: PrintableTextSchema,
    materials: z.array(z.strictObject({ text: PrintableTextSchema, iconKey: ZambiaEceObjectIconKeySchema.optional(), quantity: z.int().positive().max(20).optional() })).min(1).max(10),
    preparation: z.array(PrintableTextSchema).min(1).max(8),
    steps: z.array(PrintableTextSchema).min(1).max(10),
    spokenPrompts: z.array(ZambiaEceAuthoredTextSchema).min(1).max(8),
    readAloud: ZambiaEceAuthoredTextSchema,
    safetyNotes: z.array(PrintableTextSchema).min(1).max(6),
    accessibilityAlternatives: z.array(PrintableTextSchema).min(1).max(6),
    competenceLink: PrintableTextSchema,
  }),
  learnerSheet: z.strictObject({
    /** Empty when the competence is practised by speaking and doing (no picture sheet). */
    tasks: z.array(ZambiaEceTaskSchema).max(10),
    lowInk: z.literal(true),
    /** Extra pages the teacher asked for: the same task kinds and rules with new pictures, made and checked by the studio. */
    practicePages: z.array(ZambiaEcePracticePageSchema).max(ZAMBIA_ECE_MAX_PRACTICE_PAGES).optional(),
    /** Counting rows Muse Image drew and SAM 3.1 counted; each is signed and re-checked before printing. */
    rowPictures: z.array(ZambiaRowPictureSchema).max(20).optional(),
    /** Individual Muse pictures reused in Circle and added practice; the app controls their order, size and count. */
    objectPictures: z.array(ZambiaSheetObjectPictureSchema).max(64).optional(),
  }),
  observationChecklist: z.strictObject({
    exactExpectedStandard: z.string().min(1).max(500),
    levels: z.tuple([z.literal('not-yet'), z.literal('with-help'), z.literal('independently')]),
    indicators: z.array(z.strictObject({
      key: z.string().min(1).max(80),
      text: PrintableTextSchema,
      /** Empty for a speaking-and-doing pack, whose indicators come from the activity, not a sheet. */
      derivedFromTaskIds: z.array(z.string().min(1).max(60)).max(2),
    })).min(1).max(4),
    learnerRows: z.literal(12),
    limitation: PrintableTextSchema,
  }),
  parentTakeHome: z.strictObject({
    picture: ScenePictureSchema.optional(),
    title: PrintableTextSchema,
    purpose: PrintableTextSchema,
    materials: z.array(PrintableTextSchema).min(1).max(6),
    steps: z.array(PrintableTextSchema).min(1).max(3),
    safetyNote: PrintableTextSchema,
    feedbackPrompt: z.literal('I noticed that my child…'),
    paperFields: z.tuple([z.literal('Parent/caregiver initial'), z.literal('Date')]),
    /** A drawn market-stall scene to colour at home, showing `count` of the pack's counting object. */
    colouring: z.strictObject({ iconKey: ZambiaEceObjectIconKeySchema, count: z.int().min(1).max(ZAMBIA_ECE_SCENE_MAX_OBJECTS) }).optional(),
  }),
});
export type ZambiaEcePack = z.infer<typeof ZambiaEcePackSchema>;

export const ZambiaEcePartSchema = z.enum(['teacher-card', 'learner-sheet', 'observation-checklist', 'parent-take-home']);
export type ZambiaEcePart = z.infer<typeof ZambiaEcePartSchema>;

export const GenerateZambiaEcePackRequestSchema = z.strictObject({
  competenceId: z.string().regex(/^zm-ece-2024-(eng|pms)-(a|b)-0\.[12]\.\d+\.\d+\.\d+$/),
  /** The mode the teacher chose: demo (prepared content) or AI (Muse). Absent means the server default. */
  provider: ModelProviderSchema.optional(),
});
export type GenerateZambiaEcePackRequest = z.infer<typeof GenerateZambiaEcePackRequestSchema>;
export const GenerateZambiaEcePackResponseSchema = z.strictObject({
  pack: ZambiaEcePackSchema,
  demoLabel: z.literal(ZAMBIA_ECE_DEMO_LABEL).optional(),
});
/** What a teacher sees before creating a pack: plain name, purpose and what to collect. Taken from the prepared pack. */
export const ZambiaEceActivityPreviewSchema = z.strictObject({
  competenceId: z.string().regex(/^zm-ece-2024-(eng|pms)-(a|b)-0\.[12]\.\d+\.\d+\.\d+$/),
  title: PrintableTextSchema,
  purpose: PrintableTextSchema,
  materials: z.array(PrintableTextSchema).min(1).max(10),
  iconKeys: z.array(ZambiaEceObjectIconKeySchema).max(3),
  pictureSheet: z.boolean(),
});
export type ZambiaEceActivityPreview = z.infer<typeof ZambiaEceActivityPreviewSchema>;
export const ListZambiaEceCatalogueResponseSchema = z.strictObject({
  competences: z.array(ZambiaEceCatalogueRecordSchema),
  previews: z.array(ZambiaEceActivityPreviewSchema),
});
export const CheckZambiaEcePackRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema });
export const ZambiaEceUiCheckIssueSchema = z.strictObject({
  code: z.string().min(1).max(80),
  path: z.string().min(1).max(200),
  message: z.string().min(1).max(500),
});
export const CheckZambiaEcePackResponseSchema = z.strictObject({
  valid: z.boolean(),
  issues: z.array(ZambiaEceUiCheckIssueSchema),
});
export const ZAMBIA_ECE_PRACTICE_PARTS = ['practice-1', 'practice-2', 'practice-3'] as const;
export const ZambiaEcePreviewPartSchema = z.enum([...ZambiaEcePartSchema.options, ...ZAMBIA_ECE_PRACTICE_PARTS]);
export type ZambiaEcePreviewPart = z.infer<typeof ZambiaEcePreviewPartSchema>;
/** `colour` prints the OpenMoji pictures in colour; without it the pack is black outlines, for photocopying and colouring in. */
export const PreviewZambiaEcePackRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema, part: ZambiaEcePreviewPartSchema, colour: z.boolean().optional(), branding: PrintBrandingSchema.optional() });
/** A single part, or the whole pack as one PDF in print order. */
export const ZambiaEceExportPartSchema = z.enum([...ZambiaEcePreviewPartSchema.options, 'whole-pack']);
export type ZambiaEceExportPart = z.infer<typeof ZambiaEceExportPartSchema>;
export const ExportZambiaEcePackRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema, part: ZambiaEceExportPartSchema, reviewed: z.literal(true), colour: z.boolean().optional(), branding: PrintBrandingSchema.optional() });

/** Speaking-and-doing packs have no picture sheet and print three pages. */
export function hasPictureSheet(pack: ZambiaEcePack): boolean {
  return pack.learnerSheet.tasks.length > 0;
}

export function zambiaEcePackFilename(pack: ZambiaEcePack, part: ZambiaEceExportPart): string {
  return `${pack.competenceId}-${part}.pdf`;
}

export const DrawSheetPicturesRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema, colour: z.boolean().optional(), redraw: z.boolean().optional() });
export const DrawSheetPicturesResponseSchema = z.strictObject({
  rowPictures: z.array(ZambiaRowPictureSchema).max(10),
  rows: z.array(z.strictObject({ taskId: z.string(), groupId: z.string(), accepted: z.boolean(), message: z.string().min(1).max(240) })).max(10),
  objectPictures: z.array(ZambiaSheetObjectPictureSchema).max(32).optional(),
  objects: z.array(z.strictObject({ iconKey: ZambiaEceObjectIconKeySchema, accepted: z.boolean(), message: z.string().min(1).max(240) })).max(32).optional(),
});
export type DrawSheetPicturesResponse = z.infer<typeof DrawSheetPicturesResponseSchema>;

export const DrawZambiaSceneRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema, target: z.literal('take-home') });
export const DrawZambiaSceneResponseSchema = z.strictObject({
  picture: ScenePictureSchema, accepted: z.boolean(), message: z.string().min(1).max(240),
}).refine((result) => result.accepted === (result.picture.origin === 'muse'));
export type DrawZambiaSceneResponse = z.infer<typeof DrawZambiaSceneResponseSchema>;
