import { z } from 'zod';
import { SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL } from '@somapath/shared';
import { ModelClientError } from '../model-client/model-client.ts';
import type { SceneImage, SceneImageClient } from './image-client.ts';
import { parseSamBoxes, samTextFromSse } from './sam-parser.ts';

const MAX_RESPONSE_BYTES = 16 * 1024 * 1024;
const ImageReplySchema = z.object({ status: z.literal('completed'), output: z.array(z.object({
  type: z.string(), status: z.string().optional(), result: z.string().optional(),
})) });
async function boundedText(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) throw new ModelClientError('malformed', 'The image service returned no body.');
  const decoder = new TextDecoder(); let result = ''; let size = 0;
  try {
    while (true) {
      const chunk = await reader.read(); if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > MAX_RESPONSE_BYTES) { await reader.cancel(); throw new ModelClientError('malformed', 'Image response exceeded its limit.'); }
      result += decoder.decode(chunk.value, { stream: true });
    }
    return result + decoder.decode();
  } finally { reader.releaseLock(); }
}
export function createMetaSceneImageClient(apiKey: string, timeoutMs: number, fetcher: typeof fetch = fetch): SceneImageClient {
  async function request(body: object, signal?: AbortSignal): Promise<string> {
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      signal?.throwIfAborted();
      const response = await fetcher('https://api.meta.ai/v1/responses', {
        method: 'POST', redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        headers: { authorization: 'Bearer ' + apiKey, 'content-type': 'application/json' }, body: JSON.stringify(body),
      });
      if (!response.ok) {
        await response.body?.cancel();
        const kind = response.status === 429 ? 'rate_limited' : response.status === 401 || response.status === 403 ? 'auth'
          : response.status === 402 ? 'billing' : response.status >= 500 ? 'unavailable' : 'bad_request';
        throw new ModelClientError(kind, 'The image service could not complete the request.');
      }
      return await boundedText(response);
    } catch (error) {
      if (signal?.aborted || timeout.aborted) throw new ModelClientError('timeout', 'The picture check exceeded its deadline.');
      if (error instanceof ModelClientError) throw error;
      throw new ModelClientError('unavailable', 'The image service could not be reached.');
    }
  }
  return {
    available: true,
    async draw(prompt, options) {
      let raw: unknown;
      try { raw = JSON.parse(await request({
        model: SCENE_IMAGE_MODEL, input: prompt, store: false,
        tools: [{ type: 'image_generation', output_format: 'png', size: '1536x1024',
          reasoning_strength: 'low', enable_web_search: false, enable_image_search: false, enable_shell: false }],
      }, options.signal)) as unknown; } catch (error) {
        if (error instanceof ModelClientError) throw error;
        throw new ModelClientError('malformed', 'The image reply was not JSON.');
      }
      const parsed = ImageReplySchema.safeParse(raw);
      const images = parsed.success ? parsed.data.output.filter((item) => item.type === 'image_generation_call') : [];
      const data = images[0]?.result;
      if (images.length !== 1 || images[0]?.status !== 'completed' || !data || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
        throw new ModelClientError('malformed', 'The service did not return one complete image.');
      }
      const bytes = Buffer.from(data, 'base64');
      if (bytes.toString('base64') !== data || bytes.length > 10 * 1024 * 1024) throw new ModelClientError('malformed', 'Invalid image bytes.');
      const mime = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) ? 'image/png'
        : bytes[0] === 255 && bytes[1] === 216 ? 'image/jpeg'
          : bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : null;
      if (!mime) throw new ModelClientError('malformed', 'Unsupported image format.');
      return { bytes, mime };
    },
    async segment(image: SceneImage, noun, options) {
      const sse = await request({ model: SCENE_SEGMENT_MODEL, store: false, stream: true,
        metadata: { include_confidence: 'true', mask_encoding: 'one_bit' },
        input: [{ type: 'message', role: 'user', content: [{ type: 'input_text', text: noun },
          { type: 'input_image', image_url: 'data:' + image.mime + ';base64,' + image.bytes.toString('base64') }] }],
      }, options.signal);
      return parseSamBoxes(samTextFromSse(sse));
    },
  };
}
