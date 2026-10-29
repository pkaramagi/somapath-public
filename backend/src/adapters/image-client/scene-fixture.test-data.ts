import { readFileSync } from 'node:fs';
import { buildPreparedZambiaEcePack } from '../../content/zambia-ece/builder.ts';
import { preparePrintImage } from './print-image.ts';
import type { SegmentationBox } from './image-client.ts';
export const fixtureWebp = readFileSync(new URL('../../../../docs/agent-briefs/assets/23-muse-mangoes.webp', import.meta.url));
let png: ReturnType<typeof preparePrintImage> | undefined;
export const fixturePng = () => png ??= preparePrintImage({ bytes: fixtureWebp, mime: 'image/webp' });
export function aiScenePack() {
  const { demoLabel: _demo, ...pack } = buildPreparedZambiaEcePack();
  return { ...pack, provider: 'meta' as const };
}
/** Synthetic non-overlapping boxes for deterministic tests, not recorded model detections. */
export function fixtureBoxes(count: number): SegmentationBox[] {
  return Array.from({ length: count }, (_, i) => ({ x1: 20 + i * 80, y1: 40, x2: 60 + i * 80, y2: 80, width: 1200, height: 800, confidence: 0.75 }));
}
