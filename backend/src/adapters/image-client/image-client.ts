export interface SceneImage { bytes: Buffer; mime: 'image/webp' | 'image/png' | 'image/jpeg' }
export interface SegmentationBox {
  x1: number; y1: number; x2: number; y2: number; width: number; height: number; confidence: number;
}
export interface SceneImageClient {
  readonly available: boolean;
  draw(prompt: string, options: { signal?: AbortSignal }): Promise<SceneImage>;
  segment(image: SceneImage, noun: string, options: { signal?: AbortSignal }): Promise<SegmentationBox[]>;
}
