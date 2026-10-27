import {
  ZAMBIA_ECE_DEMO_LABEL,
  type ZambiaEcePack,
} from '@somapath/shared';
import { ModelClientError, type ModelClient } from '../adapters/model-client/model-client.ts';
import { acceptZambiaEceMuseResponse, keepWholePreparedZambiaEcePack } from '../adapters/model-client/zambia-ece-authoring.ts';
import { buildPreparedZambiaEcePack } from '../content/zambia-ece/builder.ts';
import { ZAMBIA_ECE_STARTER_RECORD } from '../content/zambia-ece/bank.ts';
import { AppError } from '../errors.ts';

interface Logger {
  info(data: object, message: string): void;
  warn(data: object, message: string): void;
}

interface Dependencies {
  modelClient: ModelClient;
  logger?: Logger;
}

function failureReason(error: ModelClientError): string {
  switch (error.kind) {
    case 'malformed': return 'the response did not match the required structure';
    case 'truncated': return 'the response reached its output limit';
    case 'refused': return 'Muse declined the request';
    case 'timeout': return 'Muse did not respond in time';
    case 'rate_limited': return 'Muse was temporarily busy';
    case 'auth': case 'billing': case 'bad_request': case 'unavailable': return 'Muse was unavailable';
    default: { const exhaustive: never = error.kind; return exhaustive; }
  }
}

export async function generateZambiaEcePack(
  competenceId: string,
  deps: Dependencies,
): Promise<{ pack: ZambiaEcePack; demoLabel?: typeof ZAMBIA_ECE_DEMO_LABEL }> {
  if (competenceId !== ZAMBIA_ECE_STARTER_RECORD.id) throw new AppError('NOT_FOUND', 'Choose an available Zambia ECE competence.');
  const preparedPack = buildPreparedZambiaEcePack();
  const input = { catalogue: ZAMBIA_ECE_STARTER_RECORD, preparedPack };
  let draft;
  try {
    draft = await deps.modelClient.generateZambiaEcePack(input);
  } catch (error) {
    if (!(error instanceof ModelClientError)) throw error;
    const reason = failureReason(error);
    deps.logger?.warn({ provider: deps.modelClient.provider, kind: error.kind }, 'Zambia ECE Muse request kept prepared content');
    return { pack: keepWholePreparedZambiaEcePack(input, reason) };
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
  return { pack: accepted.pack };
}
