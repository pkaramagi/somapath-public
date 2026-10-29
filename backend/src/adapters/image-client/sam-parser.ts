import { z } from 'zod';
import { ModelClientError } from '../model-client/model-client.ts';
import type { SegmentationBox } from './image-client.ts';

const malformed = () => new ModelClientError('malformed', 'The segmentation reply did not match its contract.');
const EventSchema = z.object({
  type: z.string(), delta: z.string().optional(),
  response: z.object({ status: z.string(), output: z.array(z.object({
    type: z.string(), content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
  })).optional() }).optional(),
});

/** Parse only a completed image stream. Missing completion must never be mistaken for zero people/text. */
export function samTextFromSse(sse: string): string {
  let text = ''; let completed = false;
  for (const frame of sse.replaceAll('\r\n', '\n').split('\n\n')) {
    const lines = frame.split('\n').filter((line) => line.startsWith('data:'));
    if (!lines.length) continue;
    const data = lines.map((line) => line.slice(5).trimStart()).join('\n');
    if (data === '[DONE]') continue;
    let raw: unknown;
    try { raw = JSON.parse(data) as unknown; } catch { throw malformed(); }
    const event = EventSchema.safeParse(raw);
    if (!event.success) throw malformed();
    if (['error', 'response.failed', 'response.incomplete'].includes(event.data.type)) throw malformed();
    if (event.data.type === 'response.output_text.delta') {
      if (completed || event.data.delta === undefined) throw malformed();
      text += event.data.delta;
    }
    if (event.data.type === 'response.completed') {
      if (completed || event.data.response?.status !== 'completed' || !event.data.response.output) throw malformed();
      const finalText = event.data.response.output?.flatMap((item) => item.content ?? [])
        .filter((part) => part.type === 'output_text').map((part) => part.text ?? '').join('');
      if (finalText !== undefined && finalText !== text) throw malformed();
      completed = true;
    }
  }
  if (!completed) throw malformed();
  return text;
}

/** Official image grammar; coordinates are inclusive pixels. Masks are ignored, not used as count evidence. */
export function parseSamBoxes(source: string): SegmentationBox[] {
  // Live replies end with a newline after the last record; trailing whitespace carries no meaning.
  const text = source.trimEnd();
  if (text === '') return [];
  if (!text.startsWith('<0f>')) throw malformed();
  let rest = text.slice(4); const boxes: SegmentationBox[] = []; const ids = new Set<string>();
  // Real one-bit mask data uses printable characters including < and >, so the mask ends at the |> that is
  // followed by the next record or the end, never at the first angle bracket (found in a live reply, 29 October).
  const record = /^(\d+)<\|box;x1=(\d+);y1=(\d+);x2=(\d+);y2=(\d+);w=(\d+);h=(\d+);c=(0(?:\.\d+)?|1(?:\.0+)?)\|>(?:<\|mask;[\s\S]*?\|>(?=,\d+<\|box;|$))?(,|$)/;
  while (rest) {
    const match = record.exec(rest);
    if (!match || ids.has(match[1] ?? '') || boxes.length >= 100) throw malformed();
    ids.add(match[1] ?? '');
    const [x1, y1, x2, y2, width, height, confidence] = match.slice(2, 9).map(Number);
    if ([x1, y1, x2, y2, width, height, confidence].some((n) => n === undefined || !Number.isFinite(n))) throw malformed();
    if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined || width === undefined || height === undefined || confidence === undefined
      || width < 1 || height < 1 || x1 > x2 || y1 > y2 || x2 >= width || y2 >= height) throw malformed();
    if (boxes[0] && (boxes[0].width !== width || boxes[0].height !== height)) throw malformed();
    boxes.push({ x1, y1, x2, y2, width, height, confidence });
    rest = rest.slice(match[0].length);
    if (match[9] === ',' && !rest) throw malformed();
  }
  if (!boxes.length) throw malformed();
  return boxes;
}
