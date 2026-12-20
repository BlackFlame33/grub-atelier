/** Rasterized Noto faces are large. Quantizing to reviewed anchors keeps the shared bank small. */
const PIXELS = {
  Bold: [16, 20, 24, 30, 40, 52, 60],
  Regular: [9, 12, 14, 16, 18, 20, 24, 32, 40],
} as const;

export type NotoStyle = keyof typeof PIXELS;

/** Floor to the nearest banked size; tiny values use the smallest banked size. */
export function bankedNotoPx(style: NotoStyle, requested: number): number {
  const ladder = PIXELS[style];
  if (!Number.isFinite(requested) || requested <= ladder[0]) return ladder[0];
  let selected: number = ladder[0];
  for (const px of ladder) if (px <= requested) selected = px;
  return selected;
}
