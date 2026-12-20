import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { verifyOutputDir } from "../src/verify/check";

// Release outputs are generated and gitignored. These tests activate after `npm run build:all`.
const publicDir = path.resolve("dist/public");
const archiveDir = path.resolve("private/dist");

describe.skipIf(!existsSync(path.join(publicDir, "SHA256SUMS.txt")))(
  "built Open Edition releases",
  () => {
    it("three ZIPs match SHA256SUMS and contain only original-art FROST DOCK and SIGNAL FIELD themes with intact slices and fonts", async () => {
      const reports = await verifyOutputDir(publicDir);
      expect(reports).toHaveLength(3);
      expect(reports.every((r) => r.edition === "open")).toBe(true);
      const byKind = Object.fromEntries(reports.map((r) => [r.kind, r]));
      expect(byKind["single-rhodes"]?.themes).toEqual([
        "rhodes-prts-open-1280x720",
        "rhodes-prts-open-1920x1080",
      ]);
      expect(byKind["single-endfield"]?.themes).toEqual([
        "endfield-signal-open-1280x720",
        "endfield-signal-open-1920x1080",
      ]);
      expect(byKind.dual?.themes).toEqual([
        "endfield-signal-open-1920x1080",
        "rhodes-prts-open-1920x1080",
      ]);
      expect(reports.every((r) => r.entries === 98)).toBe(true);
    }, 120_000);
  },
);

describe.skipIf(!existsSync(path.join(archiveDir, "SHA256SUMS.txt")))(
  "built Archive Edition releases",
  () => {
    it("three private ZIPs pass the same integrity gate but are never public deliverables", async () => {
      const reports = await verifyOutputDir(archiveDir);
      expect(reports).toHaveLength(3);
      expect(reports.every((r) => r.edition === "archive")).toBe(true);
      const byKind = Object.fromEntries(reports.map((r) => [r.kind, r]));
      expect(byKind["single-rhodes"]?.themes).toEqual([
        "rhodes-prts-1280x720",
        "rhodes-prts-1920x1080",
      ]);
      expect(byKind["single-endfield"]?.themes).toEqual([
        "endfield-signal-1280x720",
        "endfield-signal-1920x1080",
      ]);
      expect(byKind.dual?.themes).toEqual([
        "endfield-signal-1920x1080",
        "rhodes-prts-1920x1080",
      ]);
      expect(reports.every((r) => r.entries === 98)).toBe(true);
      expect(
        path.resolve(archiveDir).startsWith(path.resolve("private") + path.sep),
      ).toBe(true);
    }, 120_000);
  },
);
