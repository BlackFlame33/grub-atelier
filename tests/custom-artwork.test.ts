import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { strFromU8, unzipSync } from "fflate";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildCustomArtwork } from "../src/build/build";
import { RESOLUTIONS } from "../src/core/types";
import {
  loadCustomArtwork,
  MAX_CUSTOM_ARTWORK_BYTES,
} from "../src/render/custom-art";
import { renderFrostDock } from "../src/render/frost-dock";
import { renderSignalField } from "../src/render/signal-field";
import { THEMES } from "../src/themes";
import {
  PACKAGE_VERSION,
  packageZipName,
  presetFonts,
  themeDirName,
} from "../src/ventoy/preset";
import { verifyReleaseZip } from "../src/verify/check";

const FROST = THEMES.rhodes.layouts["1280x720"]!;
const SIGNAL = THEMES.endfield.layouts["1280x720"]!;

describe("owner-supplied custom artwork", () => {
  let sandbox = "";
  let opaque = "";
  let cutout = "";
  let opaqueBytes: Buffer;
  let cutoutBytes: Buffer;

  beforeAll(async () => {
    await mkdir(".cache", { recursive: true });
    sandbox = await mkdtemp(
      path.join(path.resolve(".cache"), "grub-atelier-art-"),
    );
    opaqueBytes = await sharp(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420"><rect width="640" height="420" fill="#E49B55"/><circle cx="320" cy="210" r="150" fill="#164A48"/></svg>',
      ),
    )
      .png()
      .toBuffer();
    cutoutBytes = await sharp(
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="420" height="500"><circle cx="210" cy="160" r="120" fill="#FFD166"/><rect x="90" y="300" width="240" height="200" rx="20" fill="#118A80"/></svg>',
      ),
    )
      .png()
      .toBuffer();
    opaque = path.join(sandbox, "owner-photo.png");
    cutout = path.join(sandbox, "owner-cutout.png");
    await writeFile(opaque, opaqueBytes);
    await writeFile(cutout, cutoutBytes);
  });

  afterAll(async () => {
    if (sandbox) await rm(sandbox, { recursive: true, force: true });
  });

  it("inspects the original file without rewriting it and distinguishes opaque images from cut-outs", async () => {
    const a = await loadCustomArtwork(opaque);
    expect(a).toMatchObject({
      filename: "owner-photo.png",
      bytes: opaqueBytes.byteLength,
      width: 640,
      height: 420,
      transparent: false,
    });
    expect(a.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(Buffer.compare(await readFile(opaque), opaqueBytes)).toBe(0);

    const b = await loadCustomArtwork(cutout);
    expect(b).toMatchObject({
      filename: "owner-cutout.png",
      width: 420,
      height: 500,
      transparent: true,
    });
    expect(await readFile(cutout)).toEqual(cutoutBytes);
  });

  it("rejects unsupported, corrupt and oversized inputs before touching a package", async () => {
    const svg = path.join(sandbox, "vector.svg");
    await writeFile(svg, '<svg xmlns="http://www.w3.org/2000/svg"/>');
    await expect(loadCustomArtwork(svg)).rejects.toThrow(
      /Cannot read custom artwork/,
    );
    const corrupt = path.join(sandbox, "broken.png");
    await writeFile(corrupt, "not an image");
    await expect(loadCustomArtwork(corrupt)).rejects.toThrow(
      /Cannot read custom artwork/,
    );
    const huge = path.join(sandbox, "oversize.png");
    await writeFile(huge, Buffer.alloc(MAX_CUSTOM_ARTWORK_BYTES + 1));
    await expect(loadCustomArtwork(huge)).rejects.toThrow(/input limit/);
  });

  it("uses the same layout engines for all four artwork transparency combinations", async () => {
    const a = await loadCustomArtwork(opaque);
    const b = await loadCustomArtwork(cutout);
    const rounds = [
      await renderFrostDock(THEMES.rhodes, FROST, "custom", a),
      await renderFrostDock(THEMES.rhodes, FROST, "custom", b),
      await renderSignalField(THEMES.endfield, SIGNAL, "custom", a),
      await renderSignalField(THEMES.endfield, SIGNAL, "custom", b),
    ] as const;
    for (const theme of rounds) {
      const meta = await sharp(theme.background).metadata();
      expect(meta).toMatchObject({ width: 1280, height: 720, format: "png" });
      expect(meta.hasAlpha).toBe(false);
      expect(theme.assets.size).toBe(39);
    }
  });

  it("composes custom opaque and transparent art natively at compact, tall and 4K canvases", async () => {
    const a = await loadCustomArtwork(opaque);
    const b = await loadCustomArtwork(cutout);
    for (const res of ["640x480", "1280x840", "2560x1440", "3840x2160"]) {
      const size = res.split("x").map(Number) as [number, number];
      const frostLayout = THEMES.rhodes.layouts[res];
      const signalLayout = THEMES.endfield.layouts[res];
      expect(frostLayout).toBeDefined();
      expect(signalLayout).toBeDefined();
      if (!frostLayout || !signalLayout) continue;
      const rounds = [
        await renderFrostDock(THEMES.rhodes, frostLayout, "custom", a),
        await renderFrostDock(THEMES.rhodes, frostLayout, "custom", b),
        await renderSignalField(THEMES.endfield, signalLayout, "custom", a),
        await renderSignalField(THEMES.endfield, signalLayout, "custom", b),
      ] as const;
      for (const theme of rounds) {
        expect(await sharp(theme.background).metadata()).toMatchObject({
          width: size[0],
          height: size[1],
          format: "png",
          hasAlpha: false,
        });
        expect(theme.assets.size).toBe(39);
      }
    }
  }, 120_000);
  it("builds a redistributable-code custom package that records provenance and keeps the image outside MIT", async () => {
    const outDir = path.join(sandbox, "out-rhodes");
    const before = await readFile(opaque);
    const result = await buildCustomArtwork("rhodes", opaque, { outDir });
    expect(Buffer.compare(await readFile(opaque), before)).toBe(0);
    expect(result.edition).toBe("custom");
    expect(result.assets).toHaveLength(1);
    const asset = result.assets[0];
    expect(asset?.zipName).toBe(packageZipName("single-rhodes", "custom"));
    expect(asset?.zipName).toBe(
      `rhodes-prts-custom-ventoy-v${PACKAGE_VERSION}.zip`,
    );
    const report = await verifyReleaseZip(asset?.path as string);
    expect(report.edition).toBe("custom");
    expect(report.kind).toBe("single-rhodes");
    expect(report.themes).toEqual(
      RESOLUTIONS.map((res) =>
        themeDirName(THEMES.rhodes, "custom", res),
      ).sort(),
    );
    expect(report.entries).toBeGreaterThan(15 * 41);
    const zip = unzipSync(
      new Uint8Array(await readFile(asset?.path as string)),
    );
    const manifest = JSON.parse(strFromU8(zip["manifest.json"] as Uint8Array));
    expect(manifest.artwork).toMatchObject({
      filename: "owner-photo.png",
      transparent: false,
      width: 640,
      height: 420,
    });
    const artwork = strFromU8(zip["ARTWORK.txt"] as Uint8Array);
    expect(artwork).toContain("CUSTOM ARTWORK RECORD");
    expect(artwork).toContain(manifest.artwork.sha256);
    expect(artwork).toContain("transparent source: no");
    expect(artwork).toContain("excluded from the MIT licence");
    const preset = JSON.parse(
      strFromU8(zip["presets/rhodes-prts-custom.ventoy.json"] as Uint8Array),
    );
    expect(preset.theme.file).toHaveLength(RESOLUTIONS.length);
    expect(preset.theme.fonts).toEqual(presetFonts("single-rhodes", "custom"));
    expect(Object.keys(zip).length).toBe(report.entries);
    expect(
      preset.theme.fonts?.every((f: string) => f.includes("-custom-")),
    ).toBe(true);
    const bg = zip["ventoy/themes/rhodes-prts-custom-1920x1080/background.png"];
    expect(await sharp(bg as Uint8Array).metadata()).toMatchObject({
      width: 1920,
      height: 1080,
      hasAlpha: false,
    });
    const checksums = await readFile(
      path.join(outDir, "SHA256SUMS.txt"),
      "utf8",
    );
    expect(checksums.trim()).toBe(`${asset?.sha256}  ${asset?.zipName}`);
  }, 120_000);

  it("builds a transparent Endfield cut-out on its stage with matching safety records", async () => {
    const outDir = path.join(sandbox, "out-endfield");
    const result = await buildCustomArtwork("endfield", cutout, { outDir });
    const asset = result.assets[0];
    expect(asset?.zipName).toBe(packageZipName("single-endfield", "custom"));
    expect(asset?.zipName).toBe(
      `endfield-signal-custom-ventoy-v${PACKAGE_VERSION}.zip`,
    );
    const report = await verifyReleaseZip(asset?.path as string);
    expect(report).toMatchObject({
      edition: "custom",
      kind: "single-endfield",
    });
    expect(report.themes).toEqual(
      RESOLUTIONS.map((res) =>
        themeDirName(THEMES.endfield, "custom", res),
      ).sort(),
    );
    const zip = unzipSync(
      new Uint8Array(await readFile(asset?.path as string)),
    );
    const manifest = JSON.parse(strFromU8(zip["manifest.json"] as Uint8Array));
    expect(manifest.artwork).toMatchObject({
      filename: "owner-cutout.png",
      transparent: true,
      width: 420,
      height: 500,
    });
    const artwork = strFromU8(zip["ARTWORK.txt"] as Uint8Array);
    expect(artwork).toContain("transparent source: yes");
    expect(artwork).toContain("source image itself is not included");
    const preset = JSON.parse(
      strFromU8(
        zip["presets/endfield-signal-custom.ventoy.json"] as Uint8Array,
      ),
    );
    expect(preset.theme.display_mode).toBe("GUI");
    expect(preset.theme.default_file).toBe(0);
    expect(preset.theme.resolution_fit).toBe(1);
    expect(preset.theme.file).toEqual(
      RESOLUTIONS.map(
        (res) =>
          `/ventoy/themes/${themeDirName(THEMES.endfield, "custom", res)}/theme.txt`,
      ),
    );
    expect(preset.theme.fonts).toEqual(
      presetFonts("single-endfield", "custom"),
    );
    expect(Object.keys(zip).length).toBe(report.entries);
  }, 120_000);
});
