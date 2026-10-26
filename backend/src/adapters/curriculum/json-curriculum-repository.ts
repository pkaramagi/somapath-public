import { readFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { z } from 'zod';
import { CurriculumSchema, ObjectiveSchema, ThemeSchema, CurriculumTopicSchema } from '@somapath/shared';
import type { CurriculumRepository } from './curriculum-repository.ts';
import { createInMemoryCurriculumRepository } from './in-memory-curriculum-repository.ts';

const CURRICULA_FILE = 'curricula.json';
const OBJECTIVE_FILE_PATTERN = /^objectives-[a-z-]+\.json$/;

async function readJsonFile<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const raw: unknown = JSON.parse(await readFile(path, 'utf8'));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid curriculum data in ${path}:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

/**
 * Loads `curricula.json` and every `objectives-*.json` from `dataDir`, validates
 * them with the shared schemas, and fails at startup if anything is malformed.
 */
export async function loadJsonCurriculumRepository(dataDir: string): Promise<CurriculumRepository> {
  const directory = resolve(dataDir);
  const curricula = await readJsonFile(join(directory, CURRICULA_FILE), z.array(CurriculumSchema));

  const files = (await readdir(directory)).sort();
  const [objectiveLists, themeLists, topicLists] = await Promise.all([
    Promise.all(files.filter((name) => OBJECTIVE_FILE_PATTERN.test(name)).map((name) => readJsonFile(join(directory, name), z.array(ObjectiveSchema)))),
    Promise.all(files.filter((name) => /^themes-[a-z-]+\.json$/.test(name)).map((name) => readJsonFile(join(directory, name), z.array(ThemeSchema)))),
    Promise.all(files.filter((name) => /^topics-[a-z-]+\.json$/.test(name)).map((name) => readJsonFile(join(directory, name), z.array(CurriculumTopicSchema)))),
  ]);
  return createInMemoryCurriculumRepository(curricula, objectiveLists.flat(), themeLists.flat(), topicLists.flat());
}
