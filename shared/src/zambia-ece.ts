import { z } from 'zod';
import { ZAMBIA_ECE_OBJECT_ICONS, ZAMBIA_ECE_NUMERAL_TRACES } from './zambia-ece-icons.ts';

export const ZAMBIA_ECE_STARTER_COMPETENCE_ID = 'zm-ece-2024-pms-a-0.1.1.2.1' as const;
export const ZAMBIA_ECE_EXPECTED_STANDARD = 'Numbers 1-10 recognised correctly' as const;
export const ZAMBIA_ECE_DEMO_LABEL = 'Demo content — not from live Muse' as const;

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
  coverageNotes: z.array(z.string().min(1).max(500)).max(10),
});
export type ZambiaEceCatalogueRecord = z.infer<typeof ZambiaEceCatalogueRecordSchema>;

const RangeSchema = z.strictObject({ min: z.int(), max: z.int() });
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
  origin: z.enum(['prepared', 'muse']),
  statusLabel: z.string().min(1).max(160),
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
  origin: z.enum(['prepared', 'muse', 'teacher']),
  slotId: z.string().min(1).max(60),
  rejectedMuseReason: z.string().min(1).max(300).optional(),
});

const PrintableTextSchema = z.string().min(1).max(600);
export const ZambiaEcePackSchema = z.strictObject({
  id: z.string().regex(/^zm-ece-pack-[a-z0-9-]+$/),
  competenceId: z.string().regex(/^zm-ece-2024-(eng|pms)-(a|b)-0\.[12]\.\d+\.\d+\.\d+$/),
  catalogueVersion: z.literal('zm-ece-2024-stage3a-v1'),
  countryCode: z.literal('ZM'),
  language: z.literal('en'),
  provider: z.literal('mock'),
  promptVersion: z.literal('prepared-stage3a-v1'),
  generatedAt: z.iso.datetime(),
  reviewed: z.boolean(),
  demoLabel: z.literal(ZAMBIA_ECE_DEMO_LABEL),
  scene: ZambiaEceSceneSchema,
  context: z.strictObject({
    section: z.literal('A'),
    level: z.literal('Nursery'),
    ageBand: z.literal('3–4 years'),
    learningArea: z.literal('Pre-Mathematics and Science'),
    topicCode: z.literal('0.1.1'),
    topicName: z.literal('EXPLORING MY WORLD'),
    subTopicCode: z.literal('0.1.1.2'),
    subTopicName: z.literal('Numbering things'),
    printedCode: z.literal('0.1.1.2.1'),
    exactCompetence: z.literal('Recognise numbers.'),
    exactExpectedStandard: z.literal(ZAMBIA_ECE_EXPECTED_STANDARD),
    sourceTitle: z.literal('Early Childhood Education Syllabi'),
    sourceYear: z.literal(2024),
    sourcePrintedPages: z.tuple([z.literal(31), z.literal(32)]),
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
    tasks: z.array(ZambiaEceTaskSchema).min(1).max(2),
    lowInk: z.literal(true),
  }),
  observationChecklist: z.strictObject({
    exactExpectedStandard: z.literal(ZAMBIA_ECE_EXPECTED_STANDARD),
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
  }),
});
export type ZambiaEcePack = z.infer<typeof ZambiaEcePackSchema>;

export const ZambiaEcePartSchema = z.enum(['teacher-card', 'learner-sheet', 'observation-checklist', 'parent-take-home']);
export type ZambiaEcePart = z.infer<typeof ZambiaEcePartSchema>;

export const GenerateZambiaEcePackRequestSchema = z.strictObject({
  competenceId: z.literal(ZAMBIA_ECE_STARTER_COMPETENCE_ID),
});
export const GenerateZambiaEcePackResponseSchema = z.strictObject({ pack: ZambiaEcePackSchema, demoLabel: z.literal(ZAMBIA_ECE_DEMO_LABEL) });
export const PreviewZambiaEcePackRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema, part: ZambiaEcePartSchema });
export const ExportZambiaEcePackRequestSchema = z.strictObject({ pack: ZambiaEcePackSchema, part: ZambiaEcePartSchema, reviewed: z.literal(true) });

export function zambiaEcePackFilename(pack: ZambiaEcePack, part: ZambiaEcePart): string {
  return `${pack.competenceId}-${part}.pdf`;
}
