import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FeedbackSubmission } from '@somapath/shared';

/** A saved response: the checked answers, a random ID and when it arrived. No IP address or other identity is kept. */
export interface StoredFeedback extends FeedbackSubmission { id: string; receivedAt: string }

export interface FeedbackStore {
  save(entry: StoredFeedback): Promise<void>;
}

/**
 * One JSON file per response, so containers writing at the same time never overwrite each other
 * (on Modal the directory is a Volume, committed in the background). Never overwrites an existing file.
 */
export function createFileFeedbackStore(directory: string): FeedbackStore {
  return {
    async save(entry) {
      await mkdir(directory, { recursive: true });
      await writeFile(join(directory, `${entry.receivedAt.slice(0, 10)}-${entry.id}.json`), `${JSON.stringify(entry, null, 2)}\n`, { flag: 'wx' });
    },
  };
}
