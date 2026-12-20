import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { digest, loadPackageArchive } from "../installer/archive";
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
export const THEME_FILE_COUNT = 44;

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
  for (const id of pkg.themeDirIds) {
    const files = pkg.themes.get(id) ?? [];
    requireCheck(
      files.length === THEME_FILE_COUNT,
      `Theme ${id}: expected ${THEME_FILE_COUNT} files, found ${files.length}.`,
    );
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
    const size = id.endsWith("-1280x720")
      ? { width: 1280, height: 720 }
      : { width: 1920, height: 1080 };
    requireCheck(
      id.endsWith("-1280x720") || id.endsWith("-1920x1080"),
      `Theme ${id}: unrecognised resolution suffix.`,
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
    for (const [group, slices] of Object.entries(REQUIRED_GROUPS)) {
      for (const slice of slices) {
        const name = `${prefix}${group}_${slice}.png`;
        const asset = entries.get(name);
        requireCheck(
          asset,
          `Theme ${id}: missing slice ${group}_${slice}.png.`,
        );
        const info = await sharp(Buffer.from(asset)).metadata();
        requireCheck(
          info.format === "png" &&
            (info.width ?? 0) > 0 &&
            (info.height ?? 0) > 0,
          `Theme ${id}: invalid PNG ${group}_${slice}.png.`,
        );
      }
    }
    const fonts = files.filter(
      (f) => f.path.startsWith("fonts/") && f.path.endsWith(".pf2"),
    );
    requireCheck(
      fonts.length === 3,
      `Theme ${id}: expected menu, info and hotkey PF2 fonts.`,
    );
    for (const font of fonts)
      requireCheck(
        font.data.byteLength > 1024,
        `Theme ${id}: font ${font.path} is suspiciously small.`,
      );
    checks.push(
      `${id}: ${size.width}x${size.height}, 39 PNG slices + background, 3 PF2, six runtime labels`,
    );
  }
  const fileList = Array.isArray(pkg.preset.theme.file)
    ? pkg.preset.theme.file
    : [pkg.preset.theme.file];
  for (const file of fileList)
    requireCheck(
      entries.has(file.replace(/^\//, "")),
      `Preset references missing theme: ${file}`,
    );
  requireCheck(
    fileList.length === pkg.themeDirIds.length,
    "Preset/theme count mismatch.",
  );
  for (const font of pkg.preset.theme.fonts ?? [])
    requireCheck(
      entries.has(font.replace(/^\//, "")),
      `Preset references missing font: ${font}`,
    );
  requireCheck(
    (pkg.preset.theme.fonts ?? []).length === pkg.themeDirIds.length * 3,
    "Each theme needs exactly three registered PF2 fonts.",
  );
  checks.push(
    "manifest hashes, preset references, font registration list and slice inventory verified",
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
