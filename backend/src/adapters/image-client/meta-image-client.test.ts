import { describe, expect, it, vi } from 'vitest';
import { createMetaSceneImageClient } from './meta-image-client.ts';
import { fixturePng } from './scene-fixture.test-data.ts';

function sse(text: string) {
  return (text ? 'data: ' + JSON.stringify({ type: 'response.output_text.delta', delta: text }) + '\n\n' : '')
    + 'data: ' + JSON.stringify({ type: 'response.completed', response: { status: 'completed',
      output: text ? [{ type: 'message', content: [{ type: 'output_text', text }] }] : [] } }) + '\n\n';
}
describe('Meta image transport (fake HTTP only)', () => {
  it('requests PNG without persistence or search tools and reads the image item by type', async () => {
    const image = await fixturePng();
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify({
      status: 'completed', output: [{ type: 'reasoning' }, { type: 'image_generation_call', status: 'completed', result: image.bytes.toString('base64') }],
    })));
    const result = await createMetaSceneImageClient('test-key-never-live', 1000, fetch).draw('checked prompt', {});
    expect(result.bytes).toEqual(image.bytes); expect(result.mime).toBe('image/png');
    const request = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
    expect(fetch.mock.calls[0]?.[0]).toBe('https://api.meta.ai/v1/responses');
    expect(request).toMatchObject({ model: 'muse-image-1.0', store: false, tools: [{ type: 'image_generation', output_format: 'png', enable_web_search: false, enable_image_search: false, enable_shell: false }] });
  });
  it('reads a streamed zero match with confidence enabled; chunk boundaries do not change the result', async () => {
    const text = sse('');
    const bytes = new TextEncoder().encode(text);
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(new ReadableStream({
      start(controller) { for (let i = 0; i < bytes.length; i += 7) controller.enqueue(bytes.slice(i, i + 7)); controller.close(); },
    })));
    const image = await fixturePng();
    expect(await createMetaSceneImageClient('test-key-never-live', 1000, fetch).segment(image, 'person', {})).toEqual([]);
    const request = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
    expect(request).toMatchObject({ model: 'sam-3.1', stream: true, store: false, metadata: { include_confidence: 'true' } });
    expect(request.input[0].content[1].image_url).toContain('data:image/png;base64,');
  });
  it.each([401, 402, 429, 503])('returns a safe failure without retrying HTTP %s', async (status) => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('private-provider-content', { status }));
    await expect(createMetaSceneImageClient('test-key-never-live', 1000, fetch).draw('checked prompt', {})).rejects.toThrow('could not complete');
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it('rejects an incomplete stream rather than accepting an empty count', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('data: {"type":"response.created"}\n\n'));
    await expect(createMetaSceneImageClient('test-key-never-live', 1000, fetch).segment(await fixturePng(), 'text', {})).rejects.toThrow();
  });
  it('refuses malformed images, including external URLs', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify({ status: 'completed',
      output: [{ type: 'image_generation_call', status: 'completed', result: 'https://example.com/picture.png' }] })));
    await expect(createMetaSceneImageClient('test-key-never-live', 1000, fetch).draw('checked prompt', {})).rejects.toThrow();
  });
  it('makes no request after cancellation', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(); const controller = new AbortController(); controller.abort();
    await expect(createMetaSceneImageClient('test-key-never-live', 1000, fetch).draw('checked prompt', { signal: controller.signal })).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
});
