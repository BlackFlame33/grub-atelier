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
    const archive = await renderSignalField(THEMES.endfield, layout, "archive");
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
