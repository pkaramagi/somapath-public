import { z } from 'zod';
import { ZAMBIA_ECE_OBJECT_ICONS, ZAMBIA_ECE_NUMERAL_TRACES } from './zambia-ece-icons.ts';
import { ModelProviderSchema } from './workbook.ts';

export const ZAMBIA_ECE_STARTER_COMPETENCE_ID = 'zm-ece-2024-pms-a-0.1.1.2.1' as const;
/** The drawn colouring scene has room for this many counting objects on the stall table. */
export const ZAMBIA_ECE_SCENE_MAX_OBJECTS = 5;
export const ZAMBIA_ECE_DEMO_LABEL = 'Demo content — not from live Muse' as const;
export const ZAMBIA_ECE_PROMPT_VERSION = 'zambia_ece_scene_v2' as const;

export const ZambiaEceTaskKindSchema = z.enum(['count-and-circle', 'match-left-to-right', 'trace-number']);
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
  allowedTaskKinds: z.array(ZambiaEceTaskKindSchema).min(1).max(3),
  limits: z.strictObject({
    oral: ZambiaEceNumberRangeSchema,
    picture: ZambiaEceNumberRangeSchema,
    written: ZambiaEceNumberRangeSchema,
    maxTaskBands: z.int().min(1).max(10),
    maxResponses: z.int().min(1).max(40),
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

const MatchVisualSchema = z.strictObject({
  numeral: z.int().min(0).max(20),
});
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

export const ZambiaEceTaskSchema = z.discriminatedUnion('kind', [
  CountAndCircleTaskSchema,
  MatchLeftToRightTaskSchema,
  TraceNumberTaskSchema,
]);
export type ZambiaEceTask = z.infer<typeof ZambiaEceTaskSchema>;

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
    tasks: z.array(ZambiaEceTaskSchema).min(1).max(10),
    lowInk: z.literal(true),
  }),
  observationChecklist: z.strictObject({
    exactExpectedStandard: z.string().min(1).max(500),
    levels: z.tuple([z.literal('not-yet'), z.literal('with-help'), z.literal('independently')]),
    indicators: z.array(z.strictObject({
      key: z.string().min(1).max(80),
      text: PrintableTextSchema,
      derivedFromTaskIds: z.array(z.string().min(1).max(60)).min(1).max(2),
    })).min(1).max(4),
    learnerRows: z.literal(12),
    limitation: PrintableTextSchema,
  }),
  parentTakeHome: z.strictObject({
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
export const ListZambiaEceCatalogueResponseSchema = z.strictObject({
  competences: z.array(ZambiaEceCatalogueRecordSchema),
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
export const PreviewZambiaEcePackRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema, part: ZambiaEcePartSchema });
export const ExportZambiaEcePackRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema, part: ZambiaEcePartSchema, reviewed: z.literal(true) });

export function zambiaEcePackFilename(pack: ZambiaEcePack, part: ZambiaEcePart): string {
  return `${pack.competenceId}-${part}.pdf`;
}
