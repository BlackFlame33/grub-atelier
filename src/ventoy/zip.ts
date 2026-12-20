import { strToU8, unzipSync, type Zippable, zipSync } from "fflate";

/** Fixed timestamp keeps ZIP metadata stable across rebuilds on the same machine. */
export const ZIP_MTIME = new Date(2026, 11, 20, 12, 0, 0);
export function deterministicZip(entries: Map<string, Uint8Array>): Uint8Array {
  const sorted = [...entries.keys()].sort((a, b) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  const input: Zippable = {};
  for (const name of sorted) {
    const data = entries.get(name);
    if (!data) continue;
    input[name] = [data, { level: 6, mtime: ZIP_MTIME }];
  }
  return zipSync(input, { level: 6, mtime: ZIP_MTIME });
}
export function readZipEntries(data: Uint8Array): Map<string, Uint8Array> {
  const raw = unzipSync(data, { filter: (file) => !file.name.endsWith("/") });
  return new Map(Object.entries(raw));
}
export function textEntry(value: string): Uint8Array {
  return strToU8(value);
}
export function escapeZipForLog(value: string): string {
  return value.replaceAll("\\", "/");
}
