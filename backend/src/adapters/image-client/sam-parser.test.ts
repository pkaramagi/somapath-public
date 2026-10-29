import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseSamBoxes, samTextFromSse } from './sam-parser.ts';
/** Wire record from the official SAM segmentation guide, with the mask payload shortened for parser tests. */
const box = '<0f>1<|box;x1=444;y1=625;x2=679;y2=850;w=1800;h=1200;c=0.9609375|><|mask;x=0;y=0;c=0.9609375;data=226,236,!abc|>';
export function stream(text: string) {
  return (text ? 'event: response.output_text.delta\ndata: ' + JSON.stringify({ type: 'response.output_text.delta', delta: text }) + '\n\n' : '')
    + 'event: response.completed\ndata: ' + JSON.stringify({ type: 'response.completed', response: { status: 'completed', output: text
      ? [{ type: 'message', content: [{ type: 'output_text', text }] }] : [] } }) + '\n\n';
}
describe('SAM completed SSE and box records', () => {
  it('reads the documented wire sample, including confidence and ignored mask', () => {
    const [result] = parseSamBoxes(samTextFromSse(stream(box)));
    expect(result).toEqual({ x1: 444, y1: 625, x2: 679, y2: 850, width: 1800, height: 1200, confidence: 0.9609375 });
  });
  it('joins split deltas, CRLF frames and several records', () => {
    const text = box + ',2<|box;x1=900;y1=600;x2=950;y2=700;w=1800;h=1200;c=0.8|>';
    const frames = [text.slice(0, 15), text.slice(15)].map((delta) => 'data: ' + JSON.stringify({ type: 'response.output_text.delta', delta }) + '\r\n\r\n').join('');
    const completed = stream(text).split('event: response.completed')[1];
    expect(parseSamBoxes(samTextFromSse(frames + 'event: response.completed' + completed))).toHaveLength(2);
  });
  it('reads a real SAM 3.1 reply whose one-bit masks contain angle brackets (3 fruit, live 29 October 2026)', () => {
    const sse = readFileSync(new URL('./sam-live-reply.test-data.txt', import.meta.url), 'utf8');
    const boxes = parseSamBoxes(samTextFromSse(sse));
    expect(boxes).toHaveLength(3);
    expect(boxes.every((item) => item.width === 1200 && item.height === 800 && item.confidence > 0.8)).toBe(true);
  });
  it('accepts zero matches only on a completed empty response', () => { expect(parseSamBoxes(samTextFromSse(stream('')))).toEqual([]); });
  it.each([
    box.replace(';c=0.9609375|><|mask', '|><|mask'),
    box.replace('x2=679', 'x2=1900'), box.replace('c=0.9609375', 'c=NaN'),
    box + ',1<|box;x1=1;y1=1;x2=2;y2=2;w=1800;h=1200;c=0.8|>',
    box + ',', '<0f>', 'garbage',
  ])('refuses a malformed record rather than repairing it', (text) => { expect(() => parseSamBoxes(text)).toThrow(); });
  it.each([
    '', 'data: not-json\n\n', 'data: {"type":"response.failed"}\n\n',
    'data: {"type":"response.completed","response":{"status":"completed"}}\n\n',
    stream(box).replace('"status":"completed"', '"status":"incomplete"'),
  ])('refuses incomplete or invalid streams, never interpreting them as no match', (text) => { expect(() => samTextFromSse(text)).toThrow(); });
});
