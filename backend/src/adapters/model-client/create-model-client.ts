import type { Config } from '../../config.ts';
import { createMockModelClient } from './mock-model-client.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import type { ModelClient } from './model-client.ts';

/**
 * The one place that decides mock vs live. Never falls back silently:
 * if live mode is configured but unavailable, startup fails.
 */
export function createModelClient(modelConfig: Config['model']): ModelClient {
  switch (modelConfig.provider) {
    case 'mock':
      return createMockModelClient();
    case 'meta':
      return createMetaModelClient(modelConfig);
    default: {
      const exhaustive: never = modelConfig.provider;
      return exhaustive;
    }
  }
}
