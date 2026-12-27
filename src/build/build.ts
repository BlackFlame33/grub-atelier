import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  BuildOptions,
  Edition,
  ResolutionName,
  ThemeKey,
  ThemeSpec,
} from "../core/types";
import { RESOLUTIONS } from "../core/types";
import {
  getPf2,
  type Pf2Request,
  PROJECT_ROOT,
  pf2Filename,
} from "../fonts/pf2";
import { renderThemeTxt } from "../grub/theme";
import { type CustomArtwork, loadCustomArtwork } from "../render/custom-art";
import { renderFrostDock } from "../render/frost-dock";
import { renderSignalField } from "../render/signal-field";
import type { RenderedTheme } from "../render/types";
import { THEMES } from "../themes";
import {
  buildPreset,
  FONT_HOME_RESOLUTION,
  fontHomeRelative,
  layoutFontRequests,
  PACKAGE_KINDS,
  PACKAGE_VERSION,
  type PackageKind,
  packageThemes,
  packageZipName,
  presetFilename,
  themeDirName,
} from "../ventoy/preset";
import { deterministicZip, textEntry } from "../ventoy/zip";

export const sha256 = (data: Uint8Array | string): string =>
  createHash("sha256").update(data).digest("hex");
export const architecture = process.arch;
export function outDirFor(edition: Edition, override?: string): string {
  return path.resolve(
    override ??
      (edition === "open"
        ? "dist/public"
        : edition === "custom"
          ? "dist/custom"
          : "private/dist"),
  );
}
export function stagingFor(edition: Edition): string {
  return path.join(PROJECT_ROOT, ".cache", "build", edition);
}

export interface BuiltThemeInfo {
  key: ThemeKey;
  id: string;
  res: ResolutionName;
  path: string;
  fileCount: number;
  backgroundBytes: number;
}
export interface ReleaseAsset {
  zipName: string;
  path: string;
  bytes: number;
  sha256: string;
  kind: PackageKind;
  edition: Edition;
  themes: string[];
}
export interface BuildResult {
  edition: Edition;
  outDir: string;
  themes: BuiltThemeInfo[];
  assets: ReleaseAsset[];
}

const RENDERERS: Record<
  ThemeKey,
  (
    spec: ThemeSpec,
    layout: ThemeSpec["layouts"][ResolutionName],
    edition: Edition,
    custom?: CustomArtwork,
  ) => Promise<RenderedTheme>
> = { rhodes: renderFrostDock, endfield: renderSignalField };

async function verifyArchiveSources(
  edition: Edition,
  spec: ThemeSpec,
  archiveDir: string,
): Promise<void> {
  if (edition !== "archive") return;
  const file = path.join(
    path.resolve(PROJECT_ROOT, archiveDir),
    spec.archiveArt.filename,
  );
  if (!existsSync(file))
    throw new Error(
      `Archive edition needs the local official illustration: ${file}. Copy private/archive-art into place (see private/SOURCES.md).`,
    );
  const bytes = await readFile(file);
  const digest = sha256(bytes);
  if (
    digest !== spec.archiveArt.sha256 ||
    bytes.byteLength !== spec.archiveArt.bytes
  )
    throw new Error(
      `Archive source checksum mismatch for ${file}. Expected ${spec.archiveArt.sha256} (${spec.archiveArt.bytes} bytes), got ${digest} (${bytes.byteLength} bytes).`,
    );
}

async function renderOne(
  spec: ThemeSpec,
  edition: Edition,
  res: ResolutionName,
  archiveDir: string,
  custom?: CustomArtwork,
): Promise<BuiltThemeInfo> {
  await verifyArchiveSources(edition, spec, archiveDir);
  const layout = spec.layouts[res];
  if (!layout) throw new Error(`No layout for ${spec.key} at ${res}`);
  const id = themeDirName(spec, edition, res);
  const dir = path.join(stagingFor(edition), "ventoy", "themes", id);
  await mkdir(dir, { recursive: true });
  const rendered = await RENDERERS[spec.key](spec, layout, edition, custom);
  await writeFile(path.join(dir, "background.png"), rendered.background);
  for (const [name, data] of rendered.assets)
    await writeFile(path.join(dir, name), data);
  await writeFile(
    path.join(dir, "theme.txt"),
    renderThemeTxt(spec, layout),
    "utf8",
  );
  const fileCount = 1 + rendered.assets.size + 1;
  return {
    key: spec.key,
    id,
    res,
    path: dir,
    fileCount,
    backgroundBytes: rendered.background.byteLength,
  };
}

/** Remove only prior generated release ZIPs for this edition; leave user files alone. */
async function cleanGeneratedReleases(
  outDir: string,
  edition: Edition,
): Promise<void> {
  const token =
    edition === "open" ? "-open" : edition === "custom" ? "-custom" : "";
  const generated = new RegExp(
    "^(?:rhodes-prts|talos-survey|endfield-signal|dual-1920x1080|dual-responsive)" +
      token +
      "-ventoy-v[0-9]+\\.[0-9]+\\.[0-9]+\\.zip$",
  );
  for (const entry of await readdir(outDir, { withFileTypes: true })) {
    if (entry.isFile() && generated.test(entry.name))
      await rm(path.join(outDir, entry.name));
  }
}

/** Install the OFL bitmap faces required by a package beside its first registered theme. */
async function writeFontBank(
  stagingEdition: string,
  homeRelative: string,
  requests: Pf2Request[],
): Promise<{ files: number; bytes: number }> {
  const dir = path.join(stagingEdition, homeRelative, "fonts");
  await mkdir(dir, { recursive: true });
  const unique = new Map<string, Pf2Request>();
  for (const req of requests) unique.set(pf2Filename(req), req);
  let bytes = 0;
  for (const [name, req] of [...unique.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const data = getPf2(req);
    await writeFile(path.join(dir, name), data);
    bytes += data.byteLength;
  }
  return { files: unique.size, bytes };
}

async function collectFiles(
  root: string,
  prefix: string,
  out: Map<string, Uint8Array>,
): Promise<void> {
  const { readdir } = await import("node:fs/promises");
  for (const entry of (await readdir(root, { withFileTypes: true })).sort(
    (a, b) => a.name.localeCompare(b.name),
  )) {
    const full = path.join(root, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) await collectFiles(full, rel, out);
    else out.set(rel, new Uint8Array(await readFile(full)));
  }
}

function readmeFor(
  kind: PackageKind,
  edition: Edition,
  preset: string,
  themes: string[],
): string {
  return [
    `GRUB ATELIER // ${packageRubric(kind, edition)}`,
    `Ventoy theme package v${PACKAGE_VERSION}`,
    "",
    "CONTENTS",
    ...themes.map(
      (id) =>
        `  /ventoy/themes/${id}  (native layout, vector-composed background and PNG slices)`,
    ),
    `  Shared OFL PF2 font bank: ${RESOLUTIONS.length} native layouts use one deduplicated set of Noto faces`,
    "  stored in the first registered theme directory's /fonts. Ventoy loads this global face set once.",
    `  /presets/${preset}`,
    "  /manifest.json  (SHA-256 for every payload file)",
    "  /licenses/",
    "  /tools/grub-atelier-install.mjs  (Node.js 22+ installer, when bundled)",
    "",
    "INSTALL (safe merge, recommended)",
    "  Extract this ZIP to a temporary folder, then run the bundled installer:",
    "    node tools/grub-atelier-install.mjs install --archive path/to/this.zip --target E:\\ --dry-run",
    "    node tools/grub-atelier-install.mjs install --archive path/to/this.zip --target E:\\",
    "  Target the mounted Ventoy data partition root (volume label Ventoy, or a real ventoy/ folder).",
    "  Never target VTOYEFI or a system drive. The tool backs up ventoy.json and replaced themes,",
    "  preserves unrelated config keys, and prints a restore command. Use --dry-run to preview.",
    "",
    "MANUAL INSTALL",
    "  1. Copy the contents of this archive ventoy/ folder into the Ventoy data partition root.",
    "  2. Back up your existing ventoy.json. Merge only the theme object from the bundled preset",
    `     presets/${preset} into it. Keep ISO, persistence, menu_alias and control keys untouched.`,
    "  3. Reboot into Ventoy. F5 > Theme Select switches themes temporarily.",
    `  ACTIVE PRESET: ${RESOLUTIONS.length} native layouts ${kind === "dual" ? "per family" : "of one family"}, default_file=0, resolution_fit=1, gfxmode lists all bundled modes.`,
    `  Included canvases: ${RESOLUTIONS.join(", ")}.`,
    "  Ventoy selects the theme whose canvas name matches the active display; other canvases do not load.",
    "",
    "LICENCES",
    "  Original source code and original decorative artwork: MIT (see LICENSE).",
    "  Bundled OFL fonts and derived PF2 bitmaps: SIL Open Font License 1.1 (see licenses/).",
    edition === "open"
      ? "  Open Edition uses only original vector artwork; no official game illustrations are included."
      : edition === "archive"
        ? "  ARCHIVE EDITION contains official Hypergryph illustrations for private, non-commercial local use."
        : "  CUSTOM ARTWORK was supplied by the theme owner. It is NOT covered by the MIT licence; see ARTWORK.txt.",
    edition === "open"
      ? "  You may redistribute this ZIP under its licence terms."
      : edition === "archive"
        ? "  The official artwork is excluded from the repository MIT licence. Do not redistribute this ZIP."
        : "  Share or publish this ZIP only if you have the right to redistribute the supplied image.",
    "",
  ].join("\n");
}

function packageRubric(kind: PackageKind, edition: Edition): string {
  const style =
    kind === "dual"
      ? "Dual Theme"
      : kind === "single-rhodes"
        ? "RHODES ISLAND // PRTS — FROST DOCK"
        : "ENDFIELD // SIGNAL FIELD";
  return `${style} / ${edition === "open" ? "Open Edition" : edition === "archive" ? "Archive Edition" : "Custom Artwork"}`;
}

async function makePackage(
  kind: PackageKind,
  edition: Edition,
  outDir: string,
  sourceBuilt: BuiltThemeInfo[],
  custom?: CustomArtwork,
): Promise<ReleaseAsset> {
  const entries = new Map<string, Uint8Array>();
  const needed = packageThemes(kind);
  const themeIds: string[] = [];
  for (const { key, res } of needed) {
    const spec = THEMES[key];
    const id = themeDirName(spec, edition, res);
    const info = sourceBuilt.find((t) => t.id === id);
    if (!info)
      throw new Error(`Cannot package ${kind}: missing built theme ${id}`);
    await collectFiles(info.path, `ventoy/themes/${id}`, entries);
    themeIds.push(id);
  }
  const presetName = presetFilename(kind, edition);
  const preset = `${JSON.stringify(buildPreset(kind, edition), null, 2)}\n`;
  entries.set(`presets/${presetName}`, textEntry(preset));
  // Licence material.
  if (existsSync(path.join(PROJECT_ROOT, "LICENSE")))
    entries.set(
      "LICENSE",
      new Uint8Array(await readFile(path.join(PROJECT_ROOT, "LICENSE"))),
    );
  for (const name of [
    "OFL-ArchivoBlack.txt",
    "OFL-Rajdhani.txt",
    "OFL-IBMPlexMono.txt",
    "OFL-BarlowCondensed.txt",
    "OFL-NotoSansSC.txt",
    "OFL-Saira.txt",
  ]) {
    const f = path.join(PROJECT_ROOT, "assets/fonts", name);
    if (existsSync(f))
      entries.set(`licenses/${name}`, new Uint8Array(await readFile(f)));
  }
  entries.set(
    "README.txt",
    textEntry(readmeFor(kind, edition, presetName, themeIds)),
  );
  if (edition === "custom" && custom) {
    entries.set(
      "ARTWORK.txt",
      textEntry(
        [
          "CUSTOM ARTWORK RECORD",
          `  file: ${custom.filename}`,
          `  source dimensions: ${custom.width} x ${custom.height}`,
          `  source bytes: ${custom.bytes}`,
          `  source SHA-256: ${custom.sha256}`,
          `  transparent source: ${custom.transparent ? "yes" : "no"}`,
          "",
          "This image was supplied by the theme owner for local composition.",
          "It is not original GRUB Atelier artwork and is excluded from the MIT licence.",
          "The source image itself is not included in this archive; only its composed theme",
          "background is. Check the image rights before sharing or publishing the ZIP.",
          "",
        ].join("\n"),
      ),
    );
  }
  const bundledInstaller = path.join(PROJECT_ROOT, "dist/bin/install.mjs");
  if (existsSync(bundledInstaller))
    entries.set(
      "tools/grub-atelier-install.mjs",
      new Uint8Array(await readFile(bundledInstaller)),
    );
  const files: Record<string, { bytes: number; sha256: string }> = {};
  for (const name of [...entries.keys()].sort()) {
    const data = entries.get(name);
    if (data) files[name] = { bytes: data.byteLength, sha256: sha256(data) };
  }
  const manifest = {
    schema: "grub-atelier.release/1",
    name: packageRubric(kind, edition),
    version: PACKAGE_VERSION,
    edition,
    kind,
    target: "Ventoy 1.1.19 / GNU GRUB gfxmenu",
    preset: `presets/${presetName}`,
    themes: themeIds,
    files,
    ...(edition === "custom" && custom
      ? {
          artwork: {
            filename: custom.filename,
            sha256: custom.sha256,
            bytes: custom.bytes,
            width: custom.width,
            height: custom.height,
            transparent: custom.transparent,
          },
        }
      : {}),
  };
  entries.set(
    "manifest.json",
    textEntry(`${JSON.stringify(manifest, null, 2)}\n`),
  );
  const zip = deterministicZip(entries);
  const zipName = packageZipName(kind, edition);
  const zipPath = path.join(outDir, zipName);
  await writeFile(zipPath, zip);
  return {
    zipName,
    path: zipPath,
    bytes: zip.byteLength,
    sha256: sha256(zip),
    kind,
    edition,
    themes: themeIds,
  };
}

/** Build all rendered themes for an edition, then assemble deterministic release ZIPs. */
export async function buildEdition(
  edition: Edition,
  options: Omit<BuildOptions, "edition"> = {},
): Promise<BuildResult> {
  const outDir = outDirFor(edition, options.outDir);
  const archiveDir =
    process.env.ARKNIGHTS_ARCHIVE_ART_DIR ?? "private/archive-art";
  await mkdir(outDir, { recursive: true });
  await cleanGeneratedReleases(outDir, edition);
  await rm(stagingFor(edition), { recursive: true, force: true });
  const built: BuiltThemeInfo[] = [];
  const requested = options.resolutions?.length
    ? options.resolutions
    : RESOLUTIONS;
  const wanted = [...new Set([FONT_HOME_RESOLUTION, ...requested])];
  for (const spec of Object.values(THEMES))
    for (const res of wanted)
      built.push(await renderOne(spec, edition, res, archiveDir));
  const assets: ReleaseAsset[] = [];
  for (const kind of PACKAGE_KINDS) {
    const members = packageThemes(kind);
    const ok = members.every(({ key, res }) =>
      built.some((t) => t.id === themeDirName(THEMES[key], edition, res)),
    );
    if (!ok) continue;
    const home = fontHomeRelative(kind, edition);
    const bankDir = path.join(stagingFor(edition), home, "fonts");
    await rm(bankDir, { recursive: true, force: true });
    await writeFontBank(
      stagingFor(edition),
      home,
      members.flatMap(({ key, res }) => layoutFontRequests(THEMES[key], res)),
    );
    assets.push(await makePackage(kind, edition, outDir, built));
    if (kind !== "dual") await rm(bankDir, { recursive: true, force: true });
  }
  const sums = `${assets
    .map((a) => `${a.sha256}  ${a.zipName}`)
    .sort()
    .join("\n")}\n`;
  await writeFile(path.join(outDir, "SHA256SUMS.txt"), sums, "utf8");
  return { edition, outDir, themes: built, assets };
}

/**
 * Compose one theme family with an image supplied by the theme owner.
 * The same renderers, GRUB contract and installer format are used as the Open and Archive editions.
 */
export async function buildCustomArtwork(
  theme: ThemeKey,
  imagePath: string,
  options: { outDir?: string; resolutions?: ResolutionName[] } = {},
): Promise<BuildResult> {
  const edition: Edition = "custom";
  const spec = THEMES[theme];
  const custom = await loadCustomArtwork(imagePath);
  const outDir = outDirFor(edition, options.outDir);
  await mkdir(outDir, { recursive: true });
  await cleanGeneratedReleases(outDir, edition);
  await rm(stagingFor(edition), { recursive: true, force: true });
  const built: BuiltThemeInfo[] = [];
  const requested = options.resolutions?.length
    ? options.resolutions
    : RESOLUTIONS;
  const wanted = [...new Set([FONT_HOME_RESOLUTION, ...requested])];
  for (const res of wanted)
    built.push(await renderOne(spec, edition, res, "", custom));
  const kind: PackageKind =
    theme === "rhodes" ? "single-rhodes" : "single-endfield";
  await writeFontBank(
    stagingFor(edition),
    fontHomeRelative(kind, edition),
    built.flatMap(({ res }) => layoutFontRequests(spec, res)),
  );
  const asset = await makePackage(kind, edition, outDir, built, custom);
  await writeFile(
    path.join(outDir, "SHA256SUMS.txt"),
    `${asset.sha256}  ${asset.zipName}\n`,
    "utf8",
  );
  return { edition, outDir, themes: built, assets: [asset] };
}

export type { BuiltThemeInfo as ThemeBuildInfo };
export const BUILD_SIGNATURE = "rhodes-endfield-grub-atelier/3.0.0";
export { PACKAGE_VERSION };
