import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  type Edition,
  parseResolution,
  RESOLUTIONS,
  type ThemeKey,
} from "../core/types";
import { pf2Filename, pf2Requests } from "../fonts/pf2";
import { digest, loadPackageArchive } from "../installer/archive";
import { THEMES } from "../themes/index";
import {
  FONT_HOME_RESOLUTION,
  fontHomeSpec,
  layoutFontRequests,
  PACKAGE_VERSION,
  type PackageKind,
  packageThemes,
  presetFonts,
  themeDirName,
} from "../ventoy/preset";
import { readZipEntries } from "../ventoy/zip";

const NINE = ["nw", "n", "ne", "w", "c", "e", "sw", "s", "se"] as const;
const REQUIRED_GROUPS: Record<string, readonly string[]> = {
  menu: NINE,
  item: NINE,
  select: NINE,
  terminal_box: NINE,
  slider: ["c", "n", "s"],
};
const VENTOY_VARIABLES = [
  "VTOY_HOTKEY_TIP",
  "VTOY_MEM_DISK",
  "VTOY_ISO_RAW",
  "VTOY_GRUB2_MODE",
  "VTOY_WIMBOOT_MODE",
  "VTOY_ISO_UEFI_DRV",
] as const;
/** One variant holds a background, theme.txt and 39 PNG slices. PF2 files live in the shared bank. */
export const THEME_FILE_COUNT = 41;
const KINDS: PackageKind[] = ["single-rhodes", "single-endfield", "dual"];

export interface VerifiedRelease {
  zipPath: string;
  sha256: string;
  edition: string;
  kind: string;
  themes: string[];
  entries: number;
  checks: string[];
}

function requireCheck(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/** Structural verification of one release ZIP after its manifest has been authenticated. */
export async function verifyReleaseZip(
  zipPath: string,
): Promise<VerifiedRelease> {
  const pkg = await loadPackageArchive(zipPath);
  const bytes = new Uint8Array(await readFile(zipPath));
  const entries = readZipEntries(bytes);
  const checks: string[] = [];
  requireCheck(
    pkg.manifest.target.includes("Ventoy 1.1.19"),
    "Manifest does not name the Ventoy 1.1.19 target.",
  );
  requireCheck(entries.has("LICENSE"), "Release is missing the MIT LICENSE.");
  requireCheck(entries.has("README.txt"), "Release is missing README.txt.");
  requireCheck(
    pkg.manifest.version === PACKAGE_VERSION,
    `Manifest version must be ${PACKAGE_VERSION}.`,
  );
  const kind = pkg.manifest.kind as PackageKind;
  requireCheck(
    KINDS.includes(kind),
    `Unknown package kind: ${pkg.manifest.kind}`,
  );
  const edition = pkg.manifest.edition as Edition;
  const expected = packageThemes(kind).map(({ key, res }) => ({
    key,
    res,
    id: themeDirName(THEMES[key], edition, res),
  }));
  const expectedIds = expected.map(({ id }) => id).sort();
  const homeId = themeDirName(
    fontHomeSpec(kind),
    edition,
    FONT_HOME_RESOLUTION,
  );
  const bankByFile = new Map<string, string>();
  for (const { key, res } of expected)
    for (const req of layoutFontRequests(THEMES[key], res))
      bankByFile.set(pf2Filename(req), req.name);
  const expectedFontFiles = [...bankByFile.keys()].sort();
  requireCheck(
    pkg.themeDirIds.length === expectedIds.length &&
      [...pkg.themeDirIds].sort().every((id, i) => id === expectedIds[i]),
    `Package ${kind}: theme inventory does not match the bundled catalog.`,
  );
  for (const { key, res, id } of expected) {
    const files = pkg.themes.get(id) ?? [];
    const canonical = id === homeId;
    const expectedCount =
      THEME_FILE_COUNT + (canonical ? expectedFontFiles.length : 0);
    requireCheck(
      files.length === expectedCount,
      `Theme ${id}: expected ${expectedCount} files, found ${files.length}.`,
    );
    const size = parseResolution(res);
    const prefix = `ventoy/themes/${id}/`;
    const data = entries.get(`${prefix}theme.txt`);
    requireCheck(data, `Theme ${id}: missing theme.txt.`);
    const text = new TextDecoder().decode(data);
    requireCheck(
      text.includes('desktop-image: "background.png"'),
      `Theme ${id}: no desktop background.`,
    );
    requireCheck(text.includes("+ boot_menu"), `Theme ${id}: no boot_menu.`);
    requireCheck(
      text.includes("+ progress_bar") && text.includes('id = "__timeout__"'),
      `Theme ${id}: no countdown progress bar.`,
    );
    requireCheck(
      text.includes("terminal-box:"),
      `Theme ${id}: terminal box is not configured.`,
    );
    requireCheck(
      !/^\s*(bar_style|highlight_style)\s*=/m.test(text),
      `Theme ${id}: unmatched progress-bar pixmap styles would render nothing.`,
    );
    for (const variable of VENTOY_VARIABLES) {
      const needle = `@${variable}@`;
      requireCheck(
        text.split(needle).length === 2,
        `Theme ${id}: expected one label for ${needle}.`,
      );
    }
    const layout = THEMES[key as ThemeKey].layouts[res];
    requireCheck(layout, `Theme ${id}: no layout contract for ${res}.`);
    const runtime = pf2Requests(layout);
    const expectedNames = new Set([
      runtime.menu.name,
      runtime.info.name,
      runtime.hotkey.name,
      runtime.progress.name,
    ]);
    for (const name of expectedNames)
      requireCheck(
        text.includes(name),
        `Theme ${id}: theme.txt does not reference required face ${name}.`,
      );
    const referenced =
      text.match(/Noto Sans SC (?:Bold|Regular) \d+ (?:Bold|Regular) \d+/g) ??
      [];
    requireCheck(
      referenced.every((name) => expectedNames.has(name)),
      `Theme ${id}: theme.txt references an undeclared face.`,
    );
    const bg = entries.get(`${prefix}background.png`);
    requireCheck(bg, `Theme ${id}: missing background.png.`);
    const meta = await sharp(Buffer.from(bg)).metadata();
    requireCheck(
      meta.format === "png" &&
        meta.width === size.width &&
        meta.height === size.height,
      `Theme ${id}: background must be ${size.width}x${size.height}, got ${meta.width}x${meta.height}.`,
    );
    const expectedFiles = new Set(["theme.txt", "background.png"]);
    for (const [group, slices] of Object.entries(REQUIRED_GROUPS)) {
      for (const slice of slices) {
        const leaf = `${group}_${slice}.png`;
        expectedFiles.add(leaf);
        const asset = entries.get(`${prefix}${leaf}`);
        requireCheck(asset, `Theme ${id}: missing slice ${leaf}.`);
        const info = await sharp(Buffer.from(asset)).metadata();
        requireCheck(
          info.format === "png" &&
            (info.width ?? 0) > 0 &&
            (info.height ?? 0) > 0,
          `Theme ${id}: invalid PNG ${leaf}.`,
        );
      }
    }
    const fonts = files.filter(
      (f) => f.path.startsWith("fonts/") && f.path.endsWith(".pf2"),
    );
    if (canonical) {
      const actual = fonts.map((f) => path.basename(f.path)).sort();
      requireCheck(
        JSON.stringify(actual) === JSON.stringify(expectedFontFiles),
        "Shared font bank does not match the deduplicated faces required by the catalog.",
      );
      for (const font of fonts) {
        requireCheck(
          font.data.byteLength > 1024,
          `Shared font ${font.path} is suspiciously small.`,
        );
        const expectedName = bankByFile.get(path.basename(font.path));
        requireCheck(expectedName, `Shared font ${font.path} is not declared.`);
        expectedFiles.add(`fonts/${path.basename(font.path)}`);
      }
    } else {
      requireCheck(
        fonts.length === 0,
        `Theme ${id}: PF2 files must live only in the canonical shared bank.`,
      );
    }
    for (const file of files)
      requireCheck(
        expectedFiles.has(file.path),
        `Theme ${id}: unexpected payload file ${file.path}.`,
      );
    checks.push(
      `${id}: ${size.width}x${size.height}, 39 PNG slices + background, ${canonical ? `${fonts.length} shared PF2 faces` : "uses shared PF2 bank"}, six runtime labels`,
    );
  }
  const fileList = Array.isArray(pkg.preset.theme.file)
    ? pkg.preset.theme.file
    : [pkg.preset.theme.file];
  const expectedFileList = expected.map(
    ({ id }) => `/ventoy/themes/${id}/theme.txt`,
  );
  requireCheck(
    JSON.stringify(fileList) === JSON.stringify(expectedFileList),
    "Preset theme list or order does not match the bundled responsive catalog.",
  );
  for (const file of fileList)
    requireCheck(
      entries.has(file.replace(/^\//, "")),
      `Preset references missing theme: ${file}`,
    );
  requireCheck(
    fileList.length === pkg.themeDirIds.length,
    "Preset/theme count mismatch.",
  );
  const fonts = pkg.preset.theme.fonts ?? [];
  const expectedFonts = presetFonts(kind, edition);
  requireCheck(
    JSON.stringify(fonts) === JSON.stringify(expectedFonts),
    "Preset font registration list does not match the deduplicated canonical bank.",
  );
  requireCheck(
    new Set(fonts).size === fonts.length &&
      fonts.length === expectedFontFiles.length,
    "Preset shared font registration contains duplicates or omits a required face.",
  );
  for (const font of fonts)
    requireCheck(
      entries.has(font.replace(/^\//, "")),
      `Preset references missing font: ${font}`,
    );
  requireCheck(
    pkg.preset.theme.gfxmode === RESOLUTIONS.join(","),
    "Preset gfxmode does not list every bundled native resolution in order.",
  );
  requireCheck(
    pkg.preset.theme.resolution_fit === 1,
    "Preset must enable Ventoy resolution_fit.",
  );
  requireCheck(
    pkg.preset.theme.default_file === 0,
    "Preset default_file must be 0 so resolution_fit can choose a matching native canvas.",
  );
  checks.push(
    "manifest hashes, native-resolution catalog, shared PF2 bank registration and slice inventory verified",
  );
  return {
    zipPath,
    sha256: digest(bytes),
    edition: pkg.manifest.edition,
    kind: pkg.manifest.kind,
    themes: [...pkg.themeDirIds],
    entries: pkg.entryCount,
    checks,
  };
}

/** Verify every ZIP named by SHA256SUMS.txt in a build output directory. */
export async function verifyOutputDir(
  outDir: string,
): Promise<VerifiedRelease[]> {
  const resolved = path.resolve(outDir);
  const sumFile = path.join(resolved, "SHA256SUMS.txt");
  requireCheck(
    existsSync(sumFile),
    `No SHA256SUMS.txt in ${resolved}. Build an edition first.`,
  );
  const sums = (await readFile(sumFile, "utf8"))
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
  const expected = new Map<string, string>();
  for (const line of sums) {
    const m = /^([0-9a-f]{64}) {2}([a-z0-9.-]+\.zip)$/.exec(line);
    requireCheck(m, `Malformed SHA256SUMS line: ${line}`);
    expected.set(m[2] as string, m[1] as string);
  }
  const actualZips = (await readdir(resolved))
    .filter((n) => n.endsWith(".zip"))
    .sort();
  requireCheck(
    actualZips.length === expected.size &&
      actualZips.every((n) => expected.has(n)),
    "SHA256SUMS.txt does not list exactly the ZIPs in this directory.",
  );
  const reports: VerifiedRelease[] = [];
  for (const name of actualZips) {
    const zipPath = path.join(resolved, name);
    const actual = digest(new Uint8Array(await readFile(zipPath)));
    requireCheck(
      actual === expected.get(name),
      `SHA-256 mismatch for ${name}.`,
    );
    reports.push(await verifyReleaseZip(zipPath));
  }
  return reports;
}
