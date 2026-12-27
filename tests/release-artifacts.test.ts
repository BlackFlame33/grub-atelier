import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RESOLUTIONS } from "../src/core/types";
import { THEMES } from "../src/themes";
import {
  type PackageKind,
  packageThemes,
  presetFonts,
  themeDirName,
} from "../src/ventoy/preset";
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
      const ids = (kind: PackageKind, edition: "open" | "archive") =>
        (kind === "dual"
          ? packageThemes(kind).map(({ key, res }) =>
              themeDirName(THEMES[key], edition, res),
            )
          : RESOLUTIONS.map((res) =>
              themeDirName(
                THEMES[kind === "single-rhodes" ? "rhodes" : "endfield"],
                edition,
                res,
              ),
            )
        ).sort();
      expect(byKind["single-rhodes"]?.themes).toEqual(
        ids("single-rhodes", "open"),
      );
      expect(byKind["single-endfield"]?.themes).toEqual(
        ids("single-endfield", "open"),
      );
      expect(byKind.dual?.themes).toEqual(ids("dual", "open"));
      for (const r of reports)
        expect(r.entries).toBe(
          r.themes.length * 41 +
            presetFonts(r.kind as PackageKind, "open").length +
            11, // licence, six font licences, README, preset, manifest, installer
        );
      expect(reports.every((r) => r.themes.length >= RESOLUTIONS.length)).toBe(
        true,
      );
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
      const ids = (kind: PackageKind, edition: "open" | "archive") =>
        (kind === "dual"
          ? packageThemes(kind).map(({ key, res }) =>
              themeDirName(THEMES[key], edition, res),
            )
          : RESOLUTIONS.map((res) =>
              themeDirName(
                THEMES[kind === "single-rhodes" ? "rhodes" : "endfield"],
                edition,
                res,
              ),
            )
        ).sort();
      expect(byKind["single-rhodes"]?.themes).toEqual(
        ids("single-rhodes", "archive"),
      );
      expect(byKind["single-endfield"]?.themes).toEqual(
        ids("single-endfield", "archive"),
      );
      expect(byKind.dual?.themes).toEqual(ids("dual", "archive"));
      for (const r of reports)
        expect(r.entries).toBe(
          r.themes.length * 41 +
            presetFonts(r.kind as PackageKind, "archive").length +
            11, // licence, six font licences, README, preset, manifest, installer
        );
      expect(reports.every((r) => r.themes.length >= RESOLUTIONS.length)).toBe(
        true,
      );
      expect(
        path.resolve(archiveDir).startsWith(path.resolve("private") + path.sep),
      ).toBe(true);
    }, 120_000);
  },
);
