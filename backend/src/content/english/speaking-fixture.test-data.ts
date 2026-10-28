import { WorkbookSchema } from '@somapath/shared';
import { speakingFixture, SPEAKING_TEST_OUTCOME } from '../../../../shared/src/speaking-fixture.test-data.ts';
import { speakingActivity } from './builder.ts';
export function speakingWorkbookFixture() {
  return WorkbookSchema.parse({ id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: SPEAKING_TEST_OUTCOME,
    countryCode: 'UG', title: 'Test speaking fixture only', audience: 'teacher', difficulty: 'medium', language: 'en', provider: 'mock',
    promptVersion: 'test-fixture', generatedAt: '2026-10-28T10:00:00Z', activities: [speakingActivity(speakingFixture(), 'extended-1', 'Test speaking cards only')] });
}
