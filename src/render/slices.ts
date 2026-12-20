import sharp from "sharp";

export const NINE_NAMES = [
  "nw",
  "n",
  "ne",
  "w",
  "c",
  "e",
  "sw",
  "s",
  "se",
] as const;
export type NineName = (typeof NINE_NAMES)[number];
export const SLICE_FILES: Record<NineName, string> = {
  nw: "nw.png",
  n: "n.png",
  ne: "ne.png",
  w: "w.png",
  c: "c.png",
  e: "e.png",
  sw: "sw.png",
  s: "s.png",
  se: "se.png",
};

/**
 * Cut a rendered box master into GRUB styled-box slices.
 * Corners stay pixel-exact; the straight edge slices are thin centre samples
 * which the GRUB renderer stretches, exactly like the upstream Ventoy theme.
 */
export async function sliceMaster(
  master: Buffer,
  width: number,
  height: number,
  border: number,
): Promise<Record<NineName, Buffer>> {
  if (border * 2 >= height || border * 2 >= width)
    throw new Error(`Border ${border} too large for ${width}x${height}`);
  const img = sharp(master);
  const midX = Math.floor(width / 2) - 2;
  const midY = Math.floor(height / 2) - 2;
  const boxes: Record<
    NineName,
    { left: number; top: number; width: number; height: number }
  > = {
    nw: { left: 0, top: 0, width: border, height: border },
    n: { left: midX, top: 0, width: 4, height: border },
    ne: { left: width - border, top: 0, width: border, height: border },
    w: { left: 0, top: midY, width: border, height: 4 },
    c: { left: midX, top: midY, width: 4, height: 4 },
    e: { left: width - border, top: midY, width: border, height: 4 },
    sw: { left: 0, top: height - border, width: border, height: border },
    s: { left: midX, top: height - border, width: 4, height: border },
    se: {
      left: width - border,
      top: height - border,
      width: border,
      height: border,
    },
  };
  const out = {} as Record<NineName, Buffer>;
  for (const name of NINE_NAMES) {
    const region = img.clone().extract(boxes[name]);
    out[name] = await region.png({ compressionLevel: 9 }).toBuffer();
  }
  return out;
}

/** Turn a slice record into theme-relative filename -> buffer entries. */
export function namedSlices(
  prefix: string,
  slices: Record<NineName, Buffer>,
): Array<[string, Buffer]> {
  return NINE_NAMES.map((name) => [`${prefix}_${name}.png`, slices[name]]);
}
