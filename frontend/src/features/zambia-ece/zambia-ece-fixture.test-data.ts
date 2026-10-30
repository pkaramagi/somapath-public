import { ROW_PICTURE_PROMPT_VERSION, SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, SHEET_OBJECT_PROMPT_VERSION, type ZambiaSheetObjectPicture, type ZambiaEceObjectIconKey, type ZambiaRowPicture, type ZambiaEceActivityPreview, type ZambiaEceCatalogueRecord, type ZambiaEcePack } from '@somapath/shared';

export function zambiaObjectPictureFixture(iconKey: ZambiaEceObjectIconKey, colour = false): ZambiaSheetObjectPicture {
  const { taskId: _task, groupId: _group, requiredCount: _count, ...picture } = zambiaRowPictureFixture();
  return { ...picture, iconKey, colour, promptVersion: SHEET_OBJECT_PROMPT_VERSION, samCount: 1, confidences: [0.9] };
}

export function zambiaRowPictureFixture(): ZambiaRowPicture {
  return {
    taskId: 'count', groupId: 'two', promptVersion: ROW_PICTURE_PROMPT_VERSION,
    imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL,
    requiredCount: 2, samCount: 2, confidences: [0.9, 0.9], attempts: 1, durationMs: 1000,
    mime: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB', width: 1, height: 1, signature: '0'.repeat(64),
  };
}

export function zambiaCatalogueFixture(): ZambiaEceCatalogueRecord {
  return {
    id: 'zm-ece-2024-pms-a-0.1.1.2.1', curriculumId: 'zm-ece-2024', countryCode: 'ZM', educationStage: 'early-childhood',
    section: 'A', level: 'Nursery', ageBand: '3–4 years', learningArea: 'Pre-Mathematics and Science',
    topic: { code: '0.1.1', exactName: 'EXPLORING MY WORLD' }, subTopic: { code: '0.1.1.2', exactName: 'Numbering things' },
    canonicalCode: '0.1.1.2.1', printedCode: '0.1.1.2.1', exactCompetence: 'Recognise numbers.',
    exactLearningActivities: ['Counting orally numbers 1 - 10'], exactExpectedStandard: 'Numbers 1-10 recognised correctly',
    source: { title: 'Early Childhood Education Syllabi', year: 2024, physicalPages: [38, 39], printedPages: [31, 32], verification: 'checked-against-rendered-page' },
    teacherTextCorrections: [], allowedTaskKinds: ['count-and-circle', 'trace-number'],
    limits: { oral: { min: 1, max: 10 }, picture: { min: 1, max: 5 }, written: { min: 1, max: 5 }, maxTaskBands: 2, maxResponses: 6 }, coverageNotes: [],
  };
}

const authored = (slotId: string, text: string) => ({ slotId, text, origin: 'prepared' as const, statusLabel: 'Demo content — not from live Muse' });

export function zambiaPackFixture(): ZambiaEcePack {
  return {
    id: 'zm-ece-pack-recognise-numbers-a-demo', competenceId: 'zm-ece-2024-pms-a-0.1.1.2.1', catalogueVersion: 'zm-ece-2024-stage3a-v1',
    countryCode: 'ZM', language: 'en', provider: 'mock', promptVersion: 'test', generatedAt: '2026-10-27T00:00:00.000Z', reviewed: false,
    demoLabel: 'Demo content — not from live Muse',
    scene: { origin: 'prepared', statusLabel: 'Demo content — not from live Muse', setting: { place: 'Chipata', description: 'A fruit stall.' }, characters: [{ name: 'Tandi', fictional: true }], objects: ['orange-outline'], groups: [{ id: 'two', iconKey: 'orange-outline', shownCount: 2 }], matchPairs: [] },
    context: { section: 'A', level: 'Nursery', ageBand: '3–4 years', learningArea: 'Pre-Mathematics and Science', topicCode: '0.1.1', topicName: 'EXPLORING MY WORLD', subTopicCode: '0.1.1.2', subTopicName: 'Numbering things', printedCode: '0.1.1.2.1', exactCompetence: 'Recognise numbers.', exactExpectedStandard: 'Numbers 1-10 recognised correctly', sourceTitle: 'Early Childhood Education Syllabi', sourceYear: 2024, sourcePrintedPages: [31, 32] },
    focus: { facet: 'Count and recognise numbers.', limitations: ['This pack practises only part of the competence.'] },
    teacherCard: {
      title: 'Counting fruit in Chipata', purpose: 'Count fruit.', materials: [{ text: 'Two oranges', iconKey: 'orange-outline', quantity: 2 }], preparation: ['Prepare the sheet.'], steps: ['Count together.'],
      spokenPrompts: [authored('prompt-count', 'Let us count from 1 to 10.'), authored('prompt-circle', 'Circle the matching numeral.')],
      readAloud: authored('story', 'Tandi sees oranges at a fruit stall in Chipata. Can we help count them?'), safetyNotes: ['Use safe objects.'], accessibilityAlternatives: ['Let learners point.'], competenceLink: 'This practises recognition.',
    },
    learnerSheet: { lowInk: true, tasks: [
      { id: 'count', kind: 'count-and-circle', observationIndicatorKey: 'counts', actionWords: ['Count', 'Circle'], oralRange: { min: 1, max: 10 }, writtenNumeralRange: { min: 1, max: 5 }, groups: [{ sceneGroupId: 'two', iconKey: 'orange-outline', shownCount: 2, choices: [1, 2, 3], correctNumeral: 2 }] },
      { id: 'trace', kind: 'trace-number', observationIndicatorKey: 'traces', actionWords: ['Trace'], numerals: [1, 2, 3], traceGlyphKey: 'somapath-numeral-dotted-v1', repetitions: 1, startDot: true },
    ] },
    observationChecklist: { exactExpectedStandard: 'Numbers 1-10 recognised correctly', levels: ['not-yet', 'with-help', 'independently'], indicators: [{ key: 'counts', text: 'Counts objects and chooses the numeral', derivedFromTaskIds: ['count'] }], learnerRows: 12, limitation: 'This is one observation.' },
    parentTakeHome: { title: 'Count at home', purpose: 'Count safe objects together.', materials: ['Safe large objects'], steps: ['Count the objects.', 'Point to the numeral.'], safetyNote: 'Stay with the child.', feedbackPrompt: 'I noticed that my child…', paperFields: ['Parent/caregiver initial', 'Date'] },
  };
}

export function zambiaPreviewFixture(): ZambiaEceActivityPreview {
  return { competenceId: 'zm-ece-2024-pms-a-0.1.1.2.1', title: 'Counting fruit in Chipata', purpose: 'Count fruit.', materials: ['Five clean bottle tops'], iconKeys: ['orange-outline'], pictureSheet: true };
}
