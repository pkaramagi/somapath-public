import { describe, expect, it } from 'vitest';
import {
  ZAMBIA_ECE_COUNTABLE_ICON_KEYS,
  ZAMBIA_ECE_OBJECT_ICONS,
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

  it('accepts a colouring scene that shows the counting object within the picture limits', () => {
    const pack = validPack();
    expect(checkZambiaEcePack({ ...pack, parentTakeHome: { ...pack.parentTakeHome, colouring: { iconKey: 'orange-outline', count: 3 } } }, catalogue)).toEqual([]);
  });

  it.each([
    ['a count above the picture limit', { iconKey: 'orange-outline', count: 6 }, 'RANGE_INVALID'],
    ['an object the pack does not count', { iconKey: 'mango-outline', count: 3 }, 'SCENE_MISMATCH'],
    ['a picture not approved for counting', { iconKey: 'sun-outline', count: 3 }, 'ICON_UNKNOWN'],
  ] as const)('reports a colouring scene with %s', (_case, colouring, code) => {
    const pack = validPack();
    const raw = { ...pack, parentTakeHome: { ...pack.parentTakeHome, colouring } } as unknown as ZambiaEcePack;
    expect(checkZambiaEcePack(raw, catalogue).map((item) => item.code)).toContain(code);
  });

  it('does not let a count group use a picture that is not approved for counting', () => {
    const pack = validPack();
    const tasks = pack.learnerSheet.tasks.map((task) => task.kind === 'count-and-circle'
      ? { ...task, groups: task.groups.map((group) => ({ ...group, iconKey: 'sun-outline' as const })) } : task);
    const scene = { ...pack.scene, groups: pack.scene.groups.map((group) => ({ ...group, iconKey: 'sun-outline' as const })) };
    expect(checkZambiaEcePack({ ...pack, scene, learnerSheet: { ...pack.learnerSheet, tasks } }, catalogue).map((item) => item.message))
      .toContain('This picture is not approved for counting.');
  });
});

describe('Zambia ECE new task checks', () => {
  const operationsRecord = { ...catalogue, id: 'zm-ece-2024-pms-a-0.1.5.1.1', allowedTaskKinds: ['picture-operation'],
    limits: { ...catalogue.limits, operations: { maxSum: 5, maxDifference: 4 } } } as ZambiaEceCatalogueRecord;
  const withTasks = (tasks: unknown[], record = catalogue) => ({ ...validPack(), competenceId: record.id, learnerSheet: { lowInk: true, tasks } } as unknown as ZambiaEcePack);
  const codes = (pack: ZambiaEcePack, record: ZambiaEceCatalogueRecord) => checkZambiaEcePack(pack, record).map((item) => item.code);
  const row = (operation: 'add' | 'take-away', startCount: number, changeCount: number, correctNumeral: number, choices: number[]) =>
    ({ id: 'r', operation, iconKey: 'tomato-outline', startCount, changeCount, correctNumeral, choices });
  const operationTask = (rows: unknown[]) => ({ id: 'op', kind: 'picture-operation', observationIndicatorKey: 'op', actionWords: ['Count', 'Circle'], rows });

  it('keeps sums within the source sum of 5 and take-away results within the difference of 4', () => {
    const ok = withTasks([operationTask([row('add', 3, 2, 5, [5, 4, 3]), row('take-away', 5, 1, 4, [4, 5, 3])])], operationsRecord);
    expect(codes(ok, operationsRecord).filter((code) => code !== 'CATALOGUE_MISMATCH' && code !== 'STANDARD_CHANGED')).toEqual([]);
    expect(codes(withTasks([operationTask([row('add', 4, 2, 6, [6, 5, 4])])], operationsRecord), operationsRecord)).toContain('OPERATION_INVALID');
    expect(codes(withTasks([operationTask([row('take-away', 5, 0, 5, [5, 4, 3])])], operationsRecord), operationsRecord)).toContain('OPERATION_INVALID');
    expect(codes(withTasks([operationTask([row('add', 2, 1, 4, [4, 3, 2])])], operationsRecord), operationsRecord)).toContain('COUNT_MISMATCH');
  });

  it('requires picture matches to pair one copy of the same picture', () => {
    const match = (right: string) => ({ id: 'm', kind: 'match-left-to-right', observationIndicatorKey: 'm', actionWords: ['Match'], direction: 'left-to-right',
      pairs: [{ pairId: 'a', left: { iconKey: 'cup-outline' }, right: { iconKey: right, shownCount: 1 } }, { pairId: 'b', left: { iconKey: 'fish-outline' }, right: { iconKey: 'fish-outline', shownCount: 1 } }],
      rightOrder: ['b', 'a'] });
    expect(codes(withTasks([match('cup-outline')]), catalogue)).not.toContain('MATCH_INVALID');
    expect(codes(withTasks([match('mango-outline')]), catalogue)).toContain('MATCH_INVALID');
  });

  it('requires exactly one picture in a sound row to start with the letter sound', () => {
    const soundRecord = { ...catalogue, allowedTaskKinds: ['initial-sound'] } as ZambiaEceCatalogueRecord;
    const sound = (pictures: string[]) => ({ id: 's', kind: 'initial-sound', observationIndicatorKey: 's', actionWords: ['Circle'], rows: [{ id: 'p', letter: 'p', pictures }] });
    expect(codes(withTasks([sound(['leaf-outline', 'pot-outline', 'goat-outline'])], soundRecord), soundRecord)).not.toContain('SOUND_INVALID');
    expect(codes(withTasks([sound(['pot-outline', 'pencil-outline', 'goat-outline'])], soundRecord), soundRecord)).toContain('SOUND_INVALID');
    expect(codes(withTasks([sound(['leaf-outline', 'stone-outline', 'goat-outline'])], soundRecord), soundRecord)).toContain('SOUND_INVALID');
  });

  it('requires every circle-the-pictures row to be reviewed, with a picture that fits and one that does not', () => {
    const circleRecord = { ...catalogue, allowedTaskKinds: ['circle-pictures'] } as ZambiaEceCatalogueRecord;
    const circle = (rule: string, pictures: Array<{ iconKey: string; size?: string }>, actionWords: string[] = ['Circle']) =>
      ({ id: 'c', kind: 'circle-pictures', observationIndicatorKey: 'c', actionWords, rows: [{ id: 'r', rule, pictures }] });
    const run = (task: unknown) => codes(withTasks([task], circleRecord), circleRecord);
    expect(run(circle('living', [{ iconKey: 'bird-outline' }, { iconKey: 'stone-outline' }]))).not.toContain('CIRCLE_INVALID');
    // The sun is reviewed for neither list of the living rule, so the row has no checkable answer.
    expect(run(circle('living', [{ iconKey: 'bird-outline' }, { iconKey: 'sun-outline' }]))).toContain('CIRCLE_INVALID');
    expect(run(circle('living', [{ iconKey: 'bird-outline' }, { iconKey: 'goat-outline' }]))).toContain('CIRCLE_INVALID');
    expect(run(circle('living', [{ iconKey: 'bird-outline' }, { iconKey: 'bird-outline' }]))).toContain('CIRCLE_INVALID');
    expect(run(circle('living', [{ iconKey: 'bird-outline' }, { iconKey: 'stone-outline' }], ['Count', 'Circle']))).toContain('LEARNER_TEXT_INVALID');
  });

  it('draws a size row as one picture in two sizes with exactly one big or small target', () => {
    const circleRecord = { ...catalogue, allowedTaskKinds: ['circle-pictures'] } as ZambiaEceCatalogueRecord;
    const size = (pictures: Array<{ iconKey: string; size?: string }>) =>
      codes(withTasks([{ id: 'c', kind: 'circle-pictures', observationIndicatorKey: 'c', actionWords: ['Circle'], rows: [{ id: 'r', rule: 'big', pictures }] }], circleRecord), circleRecord);
    expect(size([{ iconKey: 'pot-outline', size: 'small' }, { iconKey: 'pot-outline', size: 'big' }])).not.toContain('CIRCLE_INVALID');
    expect(size([{ iconKey: 'pot-outline', size: 'big' }, { iconKey: 'pot-outline', size: 'big' }])).toContain('CIRCLE_INVALID');
    expect(size([{ iconKey: 'pot-outline', size: 'small' }, { iconKey: 'cup-outline', size: 'big' }])).toContain('CIRCLE_INVALID');
    expect(size([{ iconKey: 'pot-outline' }, { iconKey: 'pot-outline', size: 'big' }])).toContain('CIRCLE_INVALID');
  });

  it('lets a speaking-and-doing competence have no picture sheet, and only that kind', () => {
    const oralRecord = { ...catalogue, delivery: 'oral', allowedTaskKinds: [] } as ZambiaEceCatalogueRecord;
    const oralPack = { ...withTasks([], oralRecord), observationChecklist: { ...validPack().observationChecklist, indicators: [{ key: 'says', text: 'Says their name.', derivedFromTaskIds: [] }] } };
    expect(codes(oralPack, oralRecord)).toEqual([]);
    expect(codes(withTasks(validPack().learnerSheet.tasks, oralRecord), oralRecord)).toContain('DELIVERY_MISMATCH');
    expect(codes(withTasks([]), catalogue)).toContain('DELIVERY_MISMATCH');
    // A picture-sheet pack must say which task each indicator is observed in.
    const unlinked = { ...validPack(), observationChecklist: { ...validPack().observationChecklist, indicators: [{ key: 'count', text: 'Counts objects.', derivedFromTaskIds: [] }] } };
    expect(codes(unlinked, catalogue)).toContain('CATALOGUE_MISMATCH');
  });
});

describe('Zambia ECE picture library', () => {
  const keys = Object.keys(ZAMBIA_ECE_OBJECT_ICONS) as Array<keyof typeof ZAMBIA_ECE_OBJECT_ICONS>;

  it('draws every picture inside its box (64 for studio drawings, 72 for OpenMoji)', () => {
    for (const key of keys) {
      const icon = ZAMBIA_ECE_OBJECT_ICONS[key];
      const box = 'box' in icon ? icon.box : 64;
      for (const shape of icon.shapes) {
        // OpenMoji paths use relative moves, so only their absolute starting point is checked.
        const numbers = shape.kind === 'path' ? (box === 64 ? shape.d.match(/-?\d+(?:\.\d+)?/g) ?? [] : /^\s*m\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/i.exec(shape.d)?.slice(1) ?? ['NaN']).map(Number)
          : shape.kind === 'circle' ? [shape.cx - shape.r, shape.cx + shape.r, shape.cy - shape.r, shape.cy + shape.r]
            : shape.kind === 'text' ? [shape.x, shape.y]
              : [shape.cx - shape.rx, shape.cx + shape.rx, shape.cy - shape.ry, shape.cy + shape.ry];
        expect(numbers.every((value) => value >= 0 && value <= box), key).toBe(true);
      }
    }
  });

  it('names every picture with a singular, plural and article', () => {
    for (const key of keys) {
      const { label, plural, article } = ZAMBIA_ECE_OBJECT_ICONS[key];
      expect(label.length > 0 && plural.length > 0, key).toBe(true);
      expect(article === 'an' ? /^[aeiou]/.test(label) : !/^[aeiou]/.test(label), key).toBe(true);
    }
  });

  it('offers at least twenty countable pictures and never the sun', () => {
    expect(ZAMBIA_ECE_COUNTABLE_ICON_KEYS.length).toBeGreaterThanOrEqual(20);
    expect(ZAMBIA_ECE_COUNTABLE_ICON_KEYS).not.toContain('sun-outline');
  });
});
