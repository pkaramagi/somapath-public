import { ModelClientError } from '../model-client/model-client.ts';
import type { SceneImageClient } from './image-client.ts';
export function createMockSceneImageClient(): SceneImageClient {
  const unavailable = async (): Promise<never> => { throw new ModelClientError('unavailable', 'Picture drawing is not available in demo mode.'); };
  return { available: false, draw: unavailable, segment: unavailable };
}
