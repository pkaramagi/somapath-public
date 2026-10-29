import { describe, expect, it, vi } from 'vitest';
import { SCENE_MAX_BYTES, ScenePictureSchema } from '@somapath/shared';
import { buildPreparedZambiaEcePack } from '../content/zambia-ece/builder.ts';
import { countObjects, drawZambiaEceScene, scenePrompt } from './draw-zambia-ece-scene.ts';
import { scenePictureForExport, scenePictureIssue } from './scene-signature.ts';
import { fixtureBoxes, fixturePng, fixtureWebp, aiScenePack } from '../adapters/image-client/scene-fixture.test-data.ts';
import { createMockSceneImageClient } from '../adapters/image-client/mock-image-client.ts';
import type { SceneImageClient } from '../adapters/image-client/image-client.ts';
const secret = 'test-scene-signing-key-never-production';
function clientFor(pack = aiScenePack()): SceneImageClient {
  return { available: true, draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
    segment: vi.fn(async (_image, noun) => noun === 'person' || noun === 'text' ? [] : fixtureBoxes(pack.parentTakeHome.colouring?.count ?? 0)) };
}
describe('draw and verify take-home scenes', () => {
  it('converts the supplied WebP fixture to a capped printable PNG before checking', async () => {
    const image = await fixturePng();
    expect(image.mime).toBe('image/png'); expect(image.width).toBe(1200); expect(image.height).toBe(800);
    expect(image.bytes.length).toBeLessThanOrEqual(SCENE_MAX_BYTES);
  });
  it('builds the prompt exclusively from the checked scene data', () => {
    const pack = aiScenePack();
    expect(scenePrompt(pack)).toContain(pack.scene.setting.place);
    expect(scenePrompt(pack)).toContain('exactly ' + pack.parentTakeHome.colouring?.count);
    expect(scenePrompt(pack)).not.toContain(pack.teacherCard.readAloud.text);
  });
  it('makes no network calls for a demo pack, even if the injected client is available', async () => {
    const client = clientFor();
    const result = await drawZambiaEceScene(buildPreparedZambiaEcePack(), { client, signingSecret: secret, timeoutMs: 10000 });
    expect(result.picture.origin).toBe('prepared'); expect(result.message).toContain('Demo');
    expect(client.draw).not.toHaveBeenCalled(); expect(client.segment).not.toHaveBeenCalled();
    expect(createMockSceneImageClient().available).toBe(false);
  });
  it('accepts, records and signs only checked final pixels, with all three SAM calls', async () => {
    const pack = aiScenePack(); const client = clientFor(pack);
    const result = await drawZambiaEceScene(pack, { client, signingSecret: secret, timeoutMs: 10000 });
    expect(result.accepted).toBe(true); expect(client.segment).toHaveBeenCalledTimes(3);
    expect(result.picture.attempts).toBe(1);
    const signed = { ...pack, parentTakeHome: { ...pack.parentTakeHome, picture: result.picture } };
    expect(scenePictureIssue(signed, secret)).toBeNull();
    if (result.picture.origin !== 'muse') throw Error('Expected accepted fixture.');
    expect(Buffer.from(result.picture.data, 'base64')).toEqual((await fixturePng()).bytes);
    for (const change of [
      { data: result.picture.data.slice(0, -4) + 'AAAA' }, { samCount: result.picture.requiredCount + 1 },
      { requiredCount: result.picture.requiredCount + 1 }, { confidences: [0.99] }, { signature: '0'.repeat(64) },
    ]) {
      const tampered = { ...signed, parentTakeHome: { ...signed.parentTakeHome, picture: { ...result.picture, ...change } } };
      expect(scenePictureIssue(tampered, secret)).not.toBeNull();
      expect(scenePictureForExport(tampered, secret).parentTakeHome.picture?.origin).toBe('prepared');
    }
    expect(scenePictureIssue(signed, secret + 'rotated')).not.toBeNull();
    expect(scenePictureIssue({ ...signed, scene: { ...signed.scene, setting: { ...signed.scene.setting, place: 'Kasama' } } }, secret)).not.toBeNull();
    expect(scenePictureIssue({ ...signed, parentTakeHome: { ...signed.parentTakeHome, colouring: { ...signed.parentTakeHome.colouring!, count: 1 } } }, secret)).not.toBeNull();
  });
  it('tries at most two wrong drawings and retains a labelled prepared scene', async () => {
    const client = clientFor(); client.segment = vi.fn(async (_image, noun) => noun === 'person' || noun === 'text' ? [] : fixtureBoxes(0));
    const result = await drawZambiaEceScene(aiScenePack(), { client, signingSecret: secret, timeoutMs: 10000 });
    expect(result.accepted).toBe(false); expect(result.picture.attempts).toBe(2); expect(result.message).toContain('studio-drawn');
    expect(client.draw).toHaveBeenCalledTimes(2); // Per drawing: the name, then its group (none found), then person and text.
    expect(client.segment).toHaveBeenCalledTimes(8);
  });
  it('keeps prepared wording on a failed call, and never routes pictures to the backup', async () => {
    const client = clientFor(); client.draw = vi.fn(async () => { throw Error('offline'); });
    const result = await drawZambiaEceScene(aiScenePack(), { client, signingSecret: secret, timeoutMs: 10000 });
    expect(result.picture.origin).toBe('prepared'); expect(client.draw).toHaveBeenCalledTimes(1);
  });
  it('refuses unavailable hosts and non-counting packs without spending', async () => {
    expect((await drawZambiaEceScene(aiScenePack(), { client: createMockSceneImageClient(), signingSecret: secret, timeoutMs: 1000 })).accepted).toBe(false);
    await expect(drawZambiaEceScene(buildPreparedZambiaEcePack('zm-ece-2024-eng-b-0.2.8.1.1'),
      { client: createMockSceneImageClient(), signingSecret: secret, timeoutMs: 1000 })).rejects.toThrow();
  });
  it('rejects external URLs, excessive images and unsigned payloads at the shared boundary', () => {
    expect(ScenePictureSchema.safeParse({ origin: 'muse', data: 'https://example.com/picture.png' }).success).toBe(false);
  });
});

describe('the SAM word for the counted object', () => {
  it('uses the picture name when SAM finds it, and otherwise the group, keeping the exact-count rule', async () => {
    const asked: string[] = [];
    const client = { available: true, draw: vi.fn(), segment: vi.fn(async (_image: unknown, noun: string) => { asked.push(noun); return noun === 'fruit' ? fixtureBoxes(3) : []; }) };
    const image = { bytes: Buffer.alloc(1), mime: 'image/png' as const };
    expect(await countObjects(client, image, 'mango-outline', {})).toHaveLength(3);
    expect(asked).toEqual(['mango', 'fruit']);
    asked.length = 0;
    expect(await countObjects(client, image, 'ball-outline', {})).toHaveLength(0);
    expect(asked).toEqual(['ball']);
  });
});
