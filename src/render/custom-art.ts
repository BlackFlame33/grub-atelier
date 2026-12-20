import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

/** An image supplied by the theme owner. It is input material, never a bundled artwork asset. */
export interface CustomArtwork {
  data: Buffer;
  filename: string;
  sha256: string;
  bytes: number;
  width: number;
  height: number;
  transparent: boolean;
}

export const MAX_CUSTOM_ARTWORK_BYTES = 32 * 1024 * 1024;
export const MAX_CUSTOM_ARTWORK_PIXELS = 40_000_000;
const INPUT_FORMATS = new Set(["png", "jpeg", "webp"]);

/** Read and inspect a local PNG, JPEG or WebP. The source file is never modified. */
export async function loadCustomArtwork(
  filePath: string,
): Promise<CustomArtwork> {
  const resolved = path.resolve(filePath);
  const info = await stat(resolved);
  if (!info.isFile()) throw new Error(`Artwork is not a file: ${resolved}`);
  if (info.size > MAX_CUSTOM_ARTWORK_BYTES)
    throw new Error(
      `Artwork exceeds the ${MAX_CUSTOM_ARTWORK_BYTES / 1024 / 1024} MiB input limit.`,
    );
  const data = await readFile(resolved);
  let format: string | undefined;
  let width: number | undefined;
  let height: number | undefined;
  let transparent = false;
  try {
    const pipeline = sharp(data, {
      limitInputPixels: MAX_CUSTOM_ARTWORK_PIXELS,
      animated: false,
    });
    const meta = await pipeline.metadata();
    format = meta.format;
    width = meta.width;
    height = meta.height;
    if (!format || !INPUT_FORMATS.has(format))
      throw new Error("use a PNG, JPEG or WebP still image");
    if (!width || !height) throw new Error("image dimensions are missing");
    if (width * height > MAX_CUSTOM_ARTWORK_PIXELS)
      throw new Error("image is too large");
    if (meta.hasAlpha)
      transparent = (await pipeline.stats()).channels[3]?.min !== 255;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot read custom artwork ${resolved}: ${detail}`);
  }
  return {
    data,
    filename: path.basename(resolved),
    sha256: createHash("sha256").update(data).digest("hex"),
    bytes: data.byteLength,
    width,
    height,
    transparent,
  };
}
