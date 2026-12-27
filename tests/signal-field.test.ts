import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { renderSignalField } from "../src/render/signal-field";
import { signalTerrain, terrainContours } from "../src/render/topography";
import { THEMES } from "../src/themes";

async function pixelAt(
  png: Buffer,
  x: number,
  y: number,
): Promise<[number, number, number]> {
  const { data } = await sharp(png)
    .extract({ left: x, top: y, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  return [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0];
}

describe("SIGNAL FIELD concrete survey system", () => {
  it("traces deterministic nested contours from the fixed terrain field", () => {
    const request = {
      x: 0,
      y: 0,
      width: 640,
      height: 640,
      cols: 36,
      rows: 36,
      levels: 16,
      field: signalTerrain,
      indexEvery: 4,
    };
    const first = terrainContours(request);
    const second = terrainContours(request);
    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThan(8);
    expect(first.some((contour) => contour.index)).toBe(true);
    expect(first.some((contour) => !contour.index)).toBe(true);
    for (const contour of first) {
      expect(contour.d).toMatch(/^M [\d.-]+ [\d.-]+ L [\d.-]+ [\d.-]+/);
      expect(contour.d).not.toMatch(/NaN|Infinity/);
    }
    expect(signalTerrain(0.3, 0.4)).toBe(signalTerrain(0.3, 0.4));
    expect(() => terrainContours({ ...request, width: 0 })).toThrowError(
      /Invalid terrain contour request/,
    );
  });

  it("keeps Open and Archive on neutral concrete and charcoal instead of tinted fields", async () => {
    const layout = THEMES.endfield.layouts["1280x720"];
    if (!layout) throw new Error("Missing Endfield 1280x720 layout");
    const open = await renderSignalField(THEMES.endfield, layout, "open");
    // Exercise the Archive slot with a synthetic transparent cut-out so the
    // public test suite never depends on the private licensed illustration.
    const previousArtDir = process.env.ARKNIGHTS_ARCHIVE_ART_DIR;
    await mkdir(".cache", { recursive: true });
    const fixtureDir = await mkdtemp(path.join(".cache", "signal-field-art-"));
    let archive: Awaited<ReturnType<typeof renderSignalField>>;
    try {
      await sharp({
        create: {
          width: 32,
          height: 32,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      })
        .png()
        .toFile(path.join(fixtureDir, "perlica-official.png"));
      process.env.ARKNIGHTS_ARCHIVE_ART_DIR = fixtureDir;
      archive = await renderSignalField(THEMES.endfield, layout, "archive");
    } finally {
      if (previousArtDir === undefined) {
        delete process.env.ARKNIGHTS_ARCHIVE_ART_DIR;
      } else {
        process.env.ARKNIGHTS_ARCHIVE_ART_DIR = previousArtDir;
      }
      await rm(fixtureDir, { recursive: true, force: true });
    }
    expect(open.assets.size).toBe(39);
    expect(archive.assets.size).toBe(39);
    for (const png of [open.background, archive.background]) {
      const paper = await pixelAt(png, 500, 650);
      expect(Math.max(...paper) - Math.min(...paper)).toBeLessThanOrEqual(1);
    }
    const openStage = await pixelAt(open.background, 1250, 580);
    expect(Math.max(...openStage) - Math.min(...openStage)).toBeLessThanOrEqual(
      1,
    );
    const field = await pixelAt(open.background, 996, 430);
    expect(Math.min(...field)).toBeLessThan(120);
  }, 120_000);
});
