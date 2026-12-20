import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { unzipSync } from "fflate";
import type { VentoyConfig } from "../ventoy/preset";

export interface ManifestFile {
  bytes: number;
  sha256: string;
}
export interface ReleaseManifest {
  schema: string;
  name: string;
  version: string;
  edition: string;
  kind: string;
  target: string;
  preset: string;
  themes: string[];
  files: Record<string, ManifestFile>;
}
export interface ThemeFile {
  path: string;
  data: Uint8Array;
}
export interface LoadedPackage {
  zipPath: string;
  sha256: string;
  manifest: ReleaseManifest;
  preset: VentoyConfig;
  themeDirIds: string[];
  themes: Map<string, ThemeFile[]>;
  entryCount: number;
}
const HEX64 = /^[0-9a-f]{64}$/;
const SAFE_ID = /^[a-z0-9][a-z0-9-]{1,80}$/;
export const digest = (data: Uint8Array | string): string =>
  createHash("sha256").update(data).digest("hex");

function safeRelativePath(name: string): string {
  if (
    !name ||
    name.startsWith("/") ||
    name.includes("\\") ||
    /^[A-Za-z]:/.test(name) ||
    name.includes("\0")
  )
    throw new Error(`Unsafe archive entry path: ${JSON.stringify(name)}`);
  const parts = name.split("/");
  if (parts.some((p) => p === "" || p === "." || p === ".."))
    throw new Error(`Unsafe archive entry path: ${JSON.stringify(name)}`);
  return name;
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Read a GRUB Atelier release ZIP entirely in memory and verify every byte against its manifest. */
export async function loadPackageArchive(
  zipPath: string,
): Promise<LoadedPackage> {
  const compressed = new Uint8Array(await readFile(zipPath));
  // The 30-theme responsive bundle shares one deduplicated PF2 bank, so the
  // original compressed and expanded archive limits remain ample.
  if (compressed.byteLength > 128 * 1024 * 1024)
    throw new Error("Archive exceeds the 128 MiB safety limit.");
  let raw: Record<string, Uint8Array>;
  try {
    raw = unzipSync(compressed, {
      filter: (file) => {
        if (file.originalSize > 256 * 1024 * 1024)
          throw new Error("Archive entry exceeds the 256 MiB safety limit.");
        return true;
      },
    });
  } catch (error) {
    throw new Error(
      `Not a readable release archive: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const entries = new Map<string, Uint8Array>();
  let total = 0;
  for (const [name, data] of Object.entries(raw)) {
    safeRelativePath(name);
    total += data.byteLength;
    if (total > 256 * 1024 * 1024)
      throw new Error("Archive expands beyond the 256 MiB safety limit.");
    entries.set(name, data);
  }
  const manifestBytes = entries.get("manifest.json");
  if (!manifestBytes)
    throw new Error(
      "Release archive has no manifest.json; it was not produced by GRUB Atelier.",
    );
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(manifestBytes));
  } catch {
    throw new Error("Release archive manifest.json is not valid JSON.");
  }
  if (
    !isRecord(parsed) ||
    parsed.schema !== "grub-atelier.release/1" ||
    typeof parsed.edition !== "string" ||
    !["open", "archive", "custom"].includes(parsed.edition) ||
    !isRecord(parsed.files) ||
    typeof parsed.preset !== "string" ||
    !Array.isArray(parsed.themes)
  )
    throw new Error("Unsupported or incomplete release manifest.");
  const manifest = parsed as unknown as ReleaseManifest;
  const listed = Object.keys(manifest.files);
  for (const name of listed) {
    safeRelativePath(name);
    const meta = manifest.files[name];
    if (
      !isRecord(meta) ||
      typeof meta.bytes !== "number" ||
      typeof meta.sha256 !== "string" ||
      !HEX64.test(meta.sha256)
    )
      throw new Error(`Invalid manifest record for ${name}.`);
    const data = entries.get(name);
    if (!data) throw new Error(`Archive is missing ${name}.`);
    if (data.byteLength !== meta.bytes)
      throw new Error(`Size mismatch for ${name}.`);
    if (digest(data) !== meta.sha256)
      throw new Error(`SHA-256 mismatch for ${name}.`);
  }
  const extras = [...entries.keys()].filter(
    (n) => n !== "manifest.json" && !(n in manifest.files),
  );
  if (extras.length)
    throw new Error(
      `Archive contains files not listed in the manifest: ${extras.join(", ")}`,
    );
  const presetSafe = safeRelativePath(manifest.preset);
  if (
    !presetSafe.startsWith("presets/") ||
    !presetSafe.endsWith(".ventoy.json")
  )
    throw new Error("Manifest preset path is outside presets/.");
  const presetBytes = entries.get(presetSafe);
  if (!presetBytes) throw new Error("Archive is missing its Ventoy preset.");
  let rawPreset: unknown;
  try {
    rawPreset = JSON.parse(new TextDecoder().decode(presetBytes));
  } catch {
    throw new Error("Ventoy preset is not valid JSON.");
  }
  if (
    !isRecord(rawPreset) ||
    !isRecord(rawPreset.theme) ||
    (typeof rawPreset.theme.file !== "string" &&
      !Array.isArray(rawPreset.theme.file))
  )
    throw new Error("Ventoy preset does not contain a valid theme.file entry.");
  const preset = rawPreset as unknown as VentoyConfig;
  const files = Array.isArray(preset.theme.file)
    ? preset.theme.file
    : [preset.theme.file];
  const referenced = new Set<string>();
  for (const file of files) {
    if (typeof file !== "string") throw new Error("Invalid theme.file path.");
    const match =
      /^\/ventoy\/themes\/([a-z0-9][a-z0-9-]{1,80})\/theme\.txt$/.exec(file);
    if (!match?.[1] || !SAFE_ID.test(match[1]))
      throw new Error(`Unsupported theme path in preset: ${file}`);
    referenced.add(match[1]);
  }
  const themes = new Map<string, ThemeFile[]>();
  for (const name of listed) {
    if (!name.startsWith("ventoy/themes/")) continue;
    const match = /^ventoy\/themes\/([^/]+)\/(.+)$/.exec(name);
    if (!match?.[1] || !match[2] || !SAFE_ID.test(match[1]))
      throw new Error(`Unsafe theme payload path: ${name}`);
    const list = themes.get(match[1]) ?? [];
    list.push({ path: match[2], data: entries.get(name) as Uint8Array });
    themes.set(match[1], list);
  }
  for (const id of themes.keys())
    if (!referenced.has(id))
      throw new Error(
        `Archive contains an unreferenced theme directory: ${id}`,
      );
  for (const id of referenced) {
    if (!themes.get(id)?.some((f) => f.path === "theme.txt"))
      throw new Error(`Theme ${id} is missing its theme.txt.`);
  }
  for (const id of manifest.themes)
    if (!themes.has(id))
      throw new Error(`Manifest lists a missing theme: ${id}`);
  return {
    zipPath,
    sha256: digest(compressed),
    manifest,
    preset,
    themeDirIds: [...themes.keys()],
    themes,
    entryCount: entries.size,
  };
}
