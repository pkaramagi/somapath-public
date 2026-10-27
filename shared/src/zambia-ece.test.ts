import { describe, expect, it } from 'vitest';
import {
  ZambiaEceCatalogueRecordSchema,
  ZambiaEcePackSchema,
  checkNumberWithinRange,
  checkZambiaEcePack,
  type ZambiaEceCatalogueRecord,
  type ZambiaEcePack,
} from './index.ts';

const catalogue = ZambiaEceCatalogueRecordSchema.parse({
  id: 'zm-ece-2024-pms-a-0.1.1.2.1', curriculumId: 'zm-ece-2024', countryCode: 'ZM', educationStage: 'early-childhood',
  section: 'A', level: 'Nursery', ageBand: '3–4 years', learningArea: 'Pre-Mathematics and Science',
  topic: { code: '0.1.1', exactName: 'EXPLORING MY WORLD' }, subTopic: { code: '0.1.1.2', exactName: 'Numbering things' },
  canonicalCode: '0.1.1.2.1', printedCode: '0.1.1.2.1', exactCompetence: 'Recognise numbers.',
  exactLearningActivities: ['Counting orally numbers 1 - 10'], exactExpectedStandard: 'Numbers 1-10 recognised correctly',
  source: { title: 'Early Childhood Education Syllabi', year: 2024, physicalPages: [38, 39], printedPages: [31, 32], verification: 'checked-against-rendered-page' },
  teacherTextCorrections: [], allowedTaskKinds: ['count-and-circle', 'match-left-to-right', 'trace-number'],
  limits: { oral: { min: 1, max: 10 }, picture: { min: 1, max: 5 }, written: { min: 1, max: 5 }, maxTaskBands: 2, maxResponses: 6 },
  coverageNotes: [],
});

function validPack(): ZambiaEcePack {
  return ZambiaEcePackSchema.parse({
    id: 'zm-ece-pack-test', competenceId: catalogue.id, catalogueVersion: 'zm-ece-2024-stage3a-v1', countryCode: 'ZM', language: 'en', provider: 'mock',
    promptVersion: 'prepared-stage3a-v1', generatedAt: '2026-10-27T00:00:00.000Z', reviewed: false, demoLabel: 'Demo content — not from live Muse',
    scene: {
      origin: 'prepared', statusLabel: 'Demo content — not from live Muse', setting: { place: 'Chipata', description: 'Fictional counting setting.' },
      characters: [{ name: 'Chileshe', fictional: true }], objects: ['orange-outline'],
      groups: [{ id: 'two', iconKey: 'orange-outline', shownCount: 2 }, { id: 'four', iconKey: 'orange-outline', shownCount: 4 }],
      matchPairs: [],
    },
    context: {
      section: 'A', level: 'Nursery', ageBand: '3–4 years', learningArea: 'Pre-Mathematics and Science', topicCode: '0.1.1', topicName: 'EXPLORING MY WORLD',
      subTopicCode: '0.1.1.2', subTopicName: 'Numbering things', printedCode: '0.1.1.2.1', exactCompetence: 'Recognise numbers.',
      exactExpectedStandard: 'Numbers 1-10 recognised correctly', sourceTitle: 'Early Childhood Education Syllabi', sourceYear: 2024, sourcePrintedPages: [31, 32],
    },
    focus: { facet: 'Counting and tracing.', limitations: ['A sample only.'] },
    teacherCard: {
      title: 'Counting fruit', purpose: 'Count and trace.', materials: [{ text: 'Bottle tops' }], preparation: ['Prepare the objects.'], steps: ['Count together.'],
      spokenPrompts: [{ text: 'Count.', origin: 'prepared', slotId: 'prompt', statusLabel: 'Demo content — not from live Muse' }],
      readAloud: { text: 'Chileshe counts.', origin: 'prepared', slotId: 'story', statusLabel: 'Demo content — not from live Muse' },
      safetyNotes: ['Use large objects.'], accessibilityAlternatives: ['Point instead of drawing.'], competenceLink: 'This practises counting.',
    },
    learnerSheet: { lowInk: true, tasks: [
      { id: 'count', kind: 'count-and-circle', observationIndicatorKey: 'count', actionWords: ['Count', 'Circle'], oralRange: { min: 1, max: 10 }, writtenNumeralRange: { min: 1, max: 5 }, groups: [
        { sceneGroupId: 'two', iconKey: 'orange-outline', shownCount: 2, choices: [1, 2, 3], correctNumeral: 2 },
        { sceneGroupId: 'four', iconKey: 'orange-outline', shownCount: 4, choices: [3, 4, 5], correctNumeral: 4 },
      ] },
      { id: 'trace', kind: 'trace-number', observationIndicatorKey: 'trace', actionWords: ['Trace'], numerals: [1, 2, 3], traceGlyphKey: 'somapath-numeral-dotted-v1', repetitions: 1, startDot: true },
    ] },
    observationChecklist: {
      exactExpectedStandard: 'Numbers 1-10 recognised correctly', levels: ['not-yet', 'with-help', 'independently'], learnerRows: 12, limitation: 'A sample only.',
      indicators: [{ key: 'count', text: 'Counts objects.', derivedFromTaskIds: ['count'] }, { key: 'trace', text: 'Traces numerals.', derivedFromTaskIds: ['trace'] }],
    },
    parentTakeHome: {
      title: 'Count at home', purpose: 'Count safe objects.', materials: ['Five large objects'], steps: ['Count the objects.'], safetyNote: 'Stay with the child.',
      feedbackPrompt: 'I noticed that my child…', paperFields: ['Parent/caregiver initial', 'Date'],
    },
  });
}

const codes = (pack: ZambiaEcePack, record: ZambiaEceCatalogueRecord = catalogue) => checkZambiaEcePack(pack, record).map((item) => item.code);

describe('Zambia ECE schemas', () => {
  it('rejects unknown fields at every parsed boundary', () => {
    expect(ZambiaEcePackSchema.safeParse({ ...validPack(), unexpected: true }).success).toBe(false);
    expect(ZambiaEcePackSchema.safeParse({ ...validPack(), context: { ...validPack().context, unexpected: true } }).success).toBe(false);
  });
});

describe('Zambia ECE deterministic checks', () => {
  it.each([[0, false], [1, true], [5, true], [6, false]] as const)('checks the catalogue picture boundary %s', (value, valid) => {
    expect(checkNumberWithinRange(value, catalogue.limits.picture, 'Picture counts').length === 0).toBe(valid);
  });

  it.each([[10, true], [11, false]] as const)('checks the catalogue oral boundary %s', (value, valid) => {
    expect(checkNumberWithinRange(value, catalogue.limits.oral, 'Oral numbers').length === 0).toBe(valid);
  });

  it('reports count mismatch, duplicate choices and a missing correct choice without changing the pack', () => {
    const pack = validPack();
    const task = pack.learnerSheet.tasks[0];
    if (!task || task.kind !== 'count-and-circle') throw new Error('Expected count fixture.');
    task.groups[0] = { ...task.groups[0]!, shownCount: 3, choices: [1, 1, 3], correctNumeral: 2 };
    expect(codes(pack)).toEqual(expect.arrayContaining(['COUNT_MISMATCH', 'CHOICES_INVALID']));
    expect(task.groups[0]).toMatchObject({ shownCount: 3, choices: [1, 1, 3], correctNumeral: 2 });
  });

  it('requires a one-to-one shuffled matching order', () => {
    const pack = validPack();
    pack.scene.groups = [];
    pack.scene.matchPairs = [
      { pairId: 'one', numeral: 1, iconKey: 'orange-outline', shownCount: 1 },
      { pairId: 'two', numeral: 2, iconKey: 'orange-outline', shownCount: 2 },
    ];
    pack.learnerSheet.tasks = [{
      id: 'match', kind: 'match-left-to-right', observationIndicatorKey: 'match', actionWords: ['Match'], direction: 'left-to-right',
      pairs: [
        { pairId: 'one', left: { numeral: 1 }, right: { iconKey: 'orange-outline', shownCount: 1 } },
        { pairId: 'two', left: { numeral: 2 }, right: { iconKey: 'orange-outline', shownCount: 2 } },
      ],
      rightOrder: ['one', 'two'],
    }];
    pack.observationChecklist.indicators = [{ key: 'match', text: 'Matches groups.', derivedFromTaskIds: ['match'] }];
    expect(codes(pack)).toContain('MATCH_INVALID');
    const match = pack.learnerSheet.tasks[0];
    if (!match || match.kind !== 'match-left-to-right') throw new Error('Expected match fixture.');
    match.rightOrder = ['two', 'one'];
    expect(codes(pack)).not.toContain('MATCH_INVALID');
  });

  it('reports a Nursery sheet with more than six learner responses', () => {
    const pack = validPack();
    const trace = pack.learnerSheet.tasks[1];
    if (!trace || trace.kind !== 'trace-number') throw new Error('Expected trace fixture.');
    trace.repetitions = 2;
    expect(codes(pack)).toContain('TASK_LOAD_EXCEEDED');
  });

  it('takes number and task-load limits from the selected catalogue record', () => {
    const pack = validPack();
    expect(codes(pack)).not.toEqual(expect.arrayContaining(['RANGE_INVALID', 'TASK_LOAD_EXCEEDED']));
    const stricterRecord: ZambiaEceCatalogueRecord = {
      ...catalogue,
      limits: { ...catalogue.limits, picture: { min: 1, max: 3 }, maxResponses: 4 },
    };
    expect(codes(pack, stricterRecord)).toEqual(expect.arrayContaining(['RANGE_INVALID', 'TASK_LOAD_EXCEEDED']));
  });

  it('reports an unknown icon even if untrusted data bypasses structural parsing', () => {
    const pack = validPack() as unknown as Record<string, unknown>;
    const tasks = (pack.learnerSheet as { tasks: Array<Record<string, unknown>> }).tasks;
    const groups = tasks[0]!.groups as Array<Record<string, unknown>>;
    groups[0]!.iconKey = 'invented-icon';
    expect(checkZambiaEcePack(pack as unknown as ZambiaEcePack, catalogue).map((item) => item.code)).toContain('ICON_UNKNOWN');
  });

  it('requires the exact expected standard', () => {
    const pack = validPack() as unknown as { observationChecklist: { exactExpectedStandard: string } };
    pack.observationChecklist.exactExpectedStandard = 'Numbers recognised';
    expect(checkZambiaEcePack(pack as unknown as ZambiaEcePack, catalogue).map((item) => item.code)).toContain('STANDARD_CHANGED');
  });

  it('requires every displayed context field to match the catalogue record', () => {
    const pack = validPack();
    pack.context.topicName = 'Invented topic';
    expect(codes(pack)).toContain('CATALOGUE_MISMATCH');
  });

  it('rejects answer, mark and score fields rather than treating them as ECE assessment', () => {
    const raw = { ...validPack(), score: 10 };
    expect(ZambiaEcePackSchema.safeParse(raw).success).toBe(false);
    expect(checkZambiaEcePack(raw as unknown as ZambiaEcePack, catalogue).map((item) => item.code)).toContain('FORBIDDEN_FIELD');
  });
});
