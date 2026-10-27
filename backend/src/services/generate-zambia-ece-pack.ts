import { randomUUID } from 'node:crypto';
import {
  ZAMBIA_ECE_DEMO_LABEL,
  ZambiaEcePackSchema,
  type ZambiaEcePack,
} from '@somapath/shared';
import { ModelClientError, type ModelClient } from '../adapters/model-client/model-client.ts';
import { ZAMBIA_ECE_NOT_SUPPORTED_REASON, acceptZambiaEceMuseResponse, keepWholePreparedZambiaEcePack } from '../adapters/model-client/zambia-ece-authoring.ts';
import { ZAMBIA_ECE_IMPLEMENTED_IDS, ZAMBIA_ECE_MUSE_AUTHORED_IDS, buildPreparedZambiaEcePack } from '../content/zambia-ece/builder.ts';
import { findZambiaEceRecord } from '../content/zambia-ece/bank.ts';
import { AppError } from '../errors.ts';

interface Logger {
  info(data: object, message: string): void;
  warn(data: object, message: string): void;
}

interface Dependencies {
  modelClient: ModelClient;
  logger?: Logger;
}

function failure(error: ModelClientError): { reason: string; cause: 'response-rejected' | 'muse-unavailable' } {
  switch (error.kind) {
    case 'malformed': return { reason: 'the response did not match the required structure', cause: 'response-rejected' };
    case 'truncated': return { reason: 'the response reached its output limit', cause: 'response-rejected' };
    case 'refused': return { reason: 'Muse declined the request', cause: 'response-rejected' };
    case 'timeout': return { reason: 'the request timed out', cause: 'muse-unavailable' };
    case 'rate_limited': return { reason: 'the service was temporarily busy', cause: 'muse-unavailable' };
    case 'auth': case 'billing': case 'bad_request': case 'unavailable': return { reason: 'the service could not be used', cause: 'muse-unavailable' };
    default: { const exhaustive: never = error.kind; return exhaustive; }
  }
}

function withServerIdentity(pack: ZambiaEcePack): ZambiaEcePack {
  return ZambiaEcePackSchema.parse({ ...pack, id: `zm-ece-pack-${randomUUID()}`, generatedAt: new Date().toISOString() });
}

export async function generateZambiaEcePack(
  competenceId: string,
  deps: Dependencies,
): Promise<{ pack: ZambiaEcePack; demoLabel?: typeof ZAMBIA_ECE_DEMO_LABEL }> {
  const catalogue = findZambiaEceRecord(competenceId);
  if (!catalogue || !ZAMBIA_ECE_IMPLEMENTED_IDS.includes(competenceId)) throw new AppError('NOT_FOUND', 'Choose an available Zambia ECE competence.');
  const preparedPack = buildPreparedZambiaEcePack(competenceId);
  const input = { catalogue, preparedPack };
  if (deps.modelClient.provider === 'meta' && !ZAMBIA_ECE_MUSE_AUTHORED_IDS.includes(competenceId)) {
    // AI mode was chosen, but Muse does not yet write this activity: say so on every field rather than imply it did.
    return { pack: withServerIdentity(keepWholePreparedZambiaEcePack(input, ZAMBIA_ECE_NOT_SUPPORTED_REASON, 'not-supported')) };
  }
  let draft;
  try {
    draft = await deps.modelClient.generateZambiaEcePack(input);
  } catch (error) {
    if (!(error instanceof ModelClientError)) throw error;
    const { reason, cause } = failure(error);
    deps.logger?.warn({ provider: deps.modelClient.provider, kind: error.kind }, 'Zambia ECE Muse request kept prepared content');
    return { pack: withServerIdentity(keepWholePreparedZambiaEcePack(input, reason, cause)) };
  }
  if (draft.provider !== deps.modelClient.provider) {
    throw new AppError('MODEL_OUTPUT_INVALID', 'The activity pack could not be generated, so no draft was returned.', undefined, 'ZAMBIA_ECE_PROVIDER_MISMATCH');
  }
  if (draft.provider === 'mock') {
    deps.logger?.info({ provider: 'mock', durationMs: draft.meta.durationMs }, 'Prepared Zambia ECE demo pack generated');
    return { pack: preparedPack, demoLabel: ZAMBIA_ECE_DEMO_LABEL };
  }
  const accepted = acceptZambiaEceMuseResponse(input, draft.raw);
  deps.logger?.info({
    provider: 'meta',
    durationMs: draft.meta.durationMs,
    rejectedScene: accepted.rejectedScene,
    rejectedTextSlots: accepted.rejectedTextSlots,
    wholeResponseRejected: accepted.wholeResponseRejected,
  }, 'Zambia ECE Muse response checked');
  return { pack: withServerIdentity(accepted.pack) };
}
