import type { Build } from './types.ts';

/**
 * Picks a story frame that has not yet been used for this key in the current draft,
 * so a worked example and the practice items never share the same setting.
 * Once every frame has been used, the cycle starts again.
 */
export function pickFrame<T>(build: Build, key: string, frames: readonly T[]): T {
  const used = build.usedFrames.get(key) ?? new Set<number>();
  if (used.size >= frames.length) used.clear();
  const free = frames.map((_, index) => index).filter((index) => !used.has(index));
  const index = build.rng.pick(free);
  used.add(index);
  build.usedFrames.set(key, used);
  const frame = frames[index];
  if (frame === undefined) throw new Error(`No story frames for ${key}.`);
  return frame;
}
