import { z } from 'zod';
import { randomBytes } from 'node:crypto';
import { MODEL_PROVIDERS, WORKBOOK_LIMITS } from '@somapath/shared';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

const developmentSceneSecret = randomBytes(32).toString('hex');

/**
 * The only module that reads process.env.
 * Parsed once at startup; a bad value stops the server with a readable message.
 */

/** Treat `KEY=` (empty) the same as an unset variable so defaults apply. */
const optionalString = z.preprocess((value) => (value === '' ? undefined : value), z.string().optional());

const withDefault = <T extends z.ZodType>(schema: T, fallback: z.input<T>) =>
  z.preprocess((value) => (value === '' || value === undefined ? fallback : value), schema);

const EnvSchema = z
  .object({
    NODE_ENV: withDefault(z.enum(['development', 'test', 'production']), 'development'),
    HOST: withDefault(z.string().min(1), '127.0.0.1'),
    PORT: withDefault(z.coerce.number().int().min(1).max(65535), 3001),
    LOG_LEVEL: withDefault(z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']), 'info'),
    FRONTEND_ORIGIN: withDefault(z.url(), 'http://localhost:5173'),

    MODEL_PROVIDER: withDefault(z.enum(MODEL_PROVIDERS), 'mock'),
    MODEL_API_KEY: optionalString,
    // Meta's own API, or Baseten's OpenAI-compatible endpoint serving the open Muse model (meta-models/muse-spark-open-1026).
    META_MODEL_BASE_URL: withDefault(z.enum(['https://api.meta.ai/v1', 'https://api.meta.ai/v1/', 'https://inference.baseten.co/v1', 'https://inference.baseten.co/v1/']), 'https://api.meta.ai/v1'),
    META_MODEL_ID: withDefault(z.string().min(1), 'muse-spark-1.3'),
    ALLOW_CONTRIBUTOR_MODE: withDefault(z.stringbool(), 'false'),
    MODEL_TIMEOUT_MS: withDefault(z.coerce.number().int().min(1000).max(180_000), 60_000),
    MODEL_MAX_RETRIES: withDefault(z.coerce.number().int().min(0).max(2), 0),
    MODEL_MAX_OUTPUT_TOKENS: withDefault(z.coerce.number().int().min(256).max(32_000), 8000),
    MODEL_REASONING_EFFORT: withDefault(z.enum(['minimal', 'low']), 'minimal'),
    // Extra output tokens per request for models that reason before answering (the open Muse model on Baseten used about 350).
    MODEL_REASONING_HEADROOM: withDefault(z.coerce.number().int().min(0).max(8000), 0),
    // A second Muse host: the open Muse model on Baseten. Used as the backup when Meta's service is down, busy or slow,
    // or as the only host when no Meta key is set. BASTENX_API_KEY is the spelling used in the first setup.
    BASETEN_API_KEY: optionalString,
    BASTENX_API_KEY: optionalString,
    BASETEN_MODEL_ID: withDefault(z.string().min(1), 'meta-models/muse-spark-open-1026'),
    BASETEN_REASONING_HEADROOM: withDefault(z.coerce.number().int().min(0).max(8000), 2000),

    GENERATE_RATE_LIMIT_PER_MINUTE: withDefault(z.coerce.number().int().min(1).max(600), 5),

    CURRICULUM_DATA_DIR: withDefault(z.string().min(1), 'data/curriculum'),
    SHOW_UNVERIFIED_OBJECTIVES: withDefault(z.stringbool(), 'false'),

    // Hosting: serve the built frontend from this server (one origin, no CORS) and trust X-Forwarded-* from a reverse proxy.
    SCENE_SIGNING_SECRET: z.string().min(32).optional(),
    STATIC_DIR: optionalString,
    // Folder for teacher feedback responses (a Modal Volume in production). Unset: the form offers copy and download only.
    FEEDBACK_DIR: optionalString,
    TRUST_PROXY: withDefault(z.stringbool(), 'false'),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && env.MODEL_API_KEY && !env.SCENE_SIGNING_SECRET) {
      ctx.addIssue({ code: 'custom', path: ['SCENE_SIGNING_SECRET'], message: 'is required for Meta image drawing in production' });
    }
    if (env.MODEL_PROVIDER === 'meta' && env.MODEL_API_KEY === undefined && (env.BASETEN_API_KEY ?? env.BASTENX_API_KEY) === undefined) {
      ctx.addIssue({ code: 'custom', path: ['MODEL_API_KEY'], message: 'or BASETEN_API_KEY is required when MODEL_PROVIDER=meta' });
    }
    if (env.META_MODEL_ID.endsWith('-contributor') && !env.ALLOW_CONTRIBUTOR_MODE) {
      ctx.addIssue({
        code: 'custom',
        path: ['META_MODEL_ID'],
        message: 'is a contributor model (content may be used for training); set ALLOW_CONTRIBUTOR_MODE=true to opt in',
      });
    }
    if (env.NODE_ENV === 'production' && env.SHOW_UNVERIFIED_OBJECTIVES) {
      ctx.addIssue({
        code: 'custom',
        path: ['SHOW_UNVERIFIED_OBJECTIVES'],
        message: 'must be false in production',
      });
    }
  });

/** Bumped whenever prompt templates change, so outputs can be compared and caches keyed. */
export const PROMPT_VERSION = 'workbook_sections_v16';

export function loadConfig(env: NodeJS.ProcessEnv) {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => `  - ${issue.path.join('.') || '(env)'} ${issue.message}`);
    throw new ConfigError(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  const e = parsed.data;

  return Object.freeze({
    env: e.NODE_ENV,
    server: Object.freeze({ host: e.HOST, port: e.PORT, logLevel: e.LOG_LEVEL }),
    frontendOrigin: e.FRONTEND_ORIGIN,
    staticDir: e.STATIC_DIR ?? null,
    feedbackDir: e.FEEDBACK_DIR ?? null,
    trustProxy: e.TRUST_PROXY,
    scene: Object.freeze({ signingSecret: e.SCENE_SIGNING_SECRET ?? developmentSceneSecret, persistent: !!e.SCENE_SIGNING_SECRET }),
    model: Object.freeze({
      provider: e.MODEL_PROVIDER,
      apiKey: e.MODEL_API_KEY ?? null,
      baseUrl: e.META_MODEL_BASE_URL,
      modelId: e.META_MODEL_ID,
      timeoutMs: e.MODEL_TIMEOUT_MS,
      maxRetries: e.MODEL_MAX_RETRIES,
      maxOutputTokens: e.MODEL_MAX_OUTPUT_TOKENS,
      reasoningEffort: e.MODEL_REASONING_EFFORT,
      reasoningHeadroom: e.MODEL_REASONING_HEADROOM,
      promptVersion: PROMPT_VERSION,
      /** The Baseten host for the open Muse model, when its key is set. Same limits; it reasons first, so it gets headroom. */
      baseten: (e.BASETEN_API_KEY ?? e.BASTENX_API_KEY) === undefined ? null : Object.freeze({
        apiKey: (e.BASETEN_API_KEY ?? e.BASTENX_API_KEY)!, baseUrl: 'https://inference.baseten.co/v1' as const, modelId: e.BASETEN_MODEL_ID,
        reasoningEffort: 'low' as const, reasoningHeadroom: e.BASETEN_REASONING_HEADROOM,
      }),
    }),
    limits: Object.freeze({
      generatePerMinute: e.GENERATE_RATE_LIMIT_PER_MINUTE,
      maxActivities: WORKBOOK_LIMITS.maxActivities,
      bodyLimitBytes: 256 * 1024,
      requestTimeoutMs: e.MODEL_TIMEOUT_MS + 15_000,
    }),
    curriculum: Object.freeze({
      dataDir: e.CURRICULUM_DATA_DIR,
      showUnverified: e.SHOW_UNVERIFIED_OBJECTIVES,
    }),
  });
}

export type Config = ReturnType<typeof loadConfig>;

export function loadServerConfig(): Config {
  try { loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url))); }
  catch (error) {
    if (!(error instanceof Error) || !('code' in error) || error.code !== 'ENOENT') {
      throw new ConfigError('The backend environment file could not be read. Check backend/.env.');
    }
  }
  return loadConfig(process.env);
}

export class ConfigError extends Error {
  override readonly name = 'ConfigError';
}
