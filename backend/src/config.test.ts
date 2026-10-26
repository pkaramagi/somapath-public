import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.ts';
import { createModelClient } from './adapters/model-client/create-model-client.ts';

describe('live model configuration', () => {
  it('keeps mock mode independent of credentials and constructs live mode explicitly', () => {
    expect(createModelClient(loadConfig({}).model).provider).toBe('mock');
    expect(createModelClient(loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key' }).model).provider).toBe('meta');
    expect(() => loadConfig({ MODEL_PROVIDER: 'meta' })).toThrow('MODEL_API_KEY');
  });
  it('rejects an unofficial key destination, excessive retries and unapproved contributor mode', () => {
    expect(() => loadConfig({ META_MODEL_BASE_URL: 'https://example.com/v1' })).toThrow('META_MODEL_BASE_URL');
    expect(() => loadConfig({ MODEL_MAX_RETRIES: '3' })).toThrow('MODEL_MAX_RETRIES');
    expect(() => loadConfig({ META_MODEL_ID: 'muse-spark-1.3-contributor' })).toThrow('ALLOW_CONTRIBUTOR_MODE');
  });
});
