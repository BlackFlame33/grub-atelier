import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BLOCKED_ART_SHA256,
  checkPublicCandidate,
} from "../scripts/audit-public.mjs";

const bytes = (value: string) => Buffer.from(value, "utf8");

describe("public repository provenance boundary", () => {
  it("blocks both official archive illustrations by exact content hash", () => {
    expect(
      BLOCKED_ART_SHA256.has(
        "7c4a2ae3309c4b63186331e7f5f085eb902c0ab3ecf5cee7791e91c88bbecef3",
      ),
    ).toBe(true);
    expect(
      BLOCKED_ART_SHA256.has(
        "ff1b42ff3dda9cd679f1f2133ee7bca2e1b90fd94a07e5ad0b9649496af9a5b0",
      ),
    ).toBe(true);
    expect(BLOCKED_ART_SHA256.size).toBeGreaterThanOrEqual(2);
  });

  it("accepts source, texts, OFL fonts and only the two original-art runtime screenshots as raster assets", () => {
    expect(
      checkPublicCandidate(
        "src/render/frost-dock.ts",
        bytes("export const signal = 1;"),
      ),
    ).toEqual([]);
    expect(checkPublicCandidate("README.md", bytes("# GRUB ATELIER"))).toEqual(
      [],
    );
    expect(
      checkPublicCandidate(
        "assets/fonts/Rajdhani-SemiBold.ttf",
        new Uint8Array([0, 1, 0, 0]),
      ),
    ).toEqual([]);
    expect(
      checkPublicCandidate(
        "docs/screenshots/open-rhodes-1920x1080.png",
        new Uint8Array([137, 80, 78, 71]),
      ),
    ).toEqual([]);
    expect(
      checkPublicCandidate(
        "docs/screenshots/open-endfield-1920x1080.png",
        new Uint8Array([137, 80, 78, 71]),
      ),
    ).toEqual([]);
    expect(
      checkPublicCandidate(
        "docs/screenshots/open-rhodes-1280x720.png",
        new Uint8Array([137, 80, 78, 71]),
      ),
    ).toEqual([]);
    expect(
      checkPublicCandidate(
        "docs/screenshots/open-endfield-1280x720.png",
        new Uint8Array([137, 80, 78, 71]),
      ),
    ).toEqual([]);
  });

  it.each([
    "private/archive-art/amiya-archive-a.png",
    "private/screenshots/rhodes-1080.png",
    ".scratch/art-candidates/ak-hero.jpg",
    "dist/private/dual.zip",
    "private/dist/talos.zip",
    ".cache/pf2/font.pf2",
  ])("rejects private/generated path %s even if force-added", (name) => {
    const issues = checkPublicCandidate(name, new Uint8Array([1, 2, 3]));
    expect(issues.join(" ")).toMatch(/private or generated|release archives/);
  });

  it("rejects official-source basenames, unapproved raster assets and any archive ZIP", () => {
    expect(
      checkPublicCandidate(
        "renamed/amiya-archive-a.png",
        new Uint8Array([1]),
      ).join(" "),
    ).toMatch(/official-source filename/);
    expect(
      checkPublicCandidate(
        "docs/screenshots/archive-rhodes.png",
        new Uint8Array([1]),
      ).join(" "),
    ).toMatch(/unexpected raster asset/);
    expect(
      checkPublicCandidate(
        "assets/wallpapers/ak-hero.jpg",
        new Uint8Array([1]),
      ).join(" "),
    ).toMatch(/unexpected raster asset/);
    expect(
      checkPublicCandidate("docs/download.zip", new Uint8Array([1])).join(" "),
    ).toMatch(/GitHub Releases/);
    expect(
      checkPublicCandidate("../outside.txt", bytes("x")).join(" "),
    ).toMatch(/unsafe path/);
  });

  it("rejects credentials and local workstation paths in text candidates", () => {
    expect(
      checkPublicCandidate(
        "notes.md",
        bytes(`token ghp_${"a".repeat(36)}`),
      ).join(" "),
    ).toMatch(/credential/);
    expect(
      checkPublicCandidate(
        "notes.json",
        bytes(`{"key":"sk-${"a".repeat(32)}"}`),
      ).join(" "),
    ).toMatch(/credential/);
    expect(
      checkPublicCandidate(
        "notes.txt",
        bytes(
          `${["-----BEGIN", "OPENSSH", "PRIVATE KEY-----"].join(" ")}\nabc`,
        ),
      ).join(" "),
    ).toMatch(/credential/);
    expect(
      checkPublicCandidate(
        "notes.md",
        bytes(
          `from D:${String.fromCharCode(92)}CodeProject${String.fromCharCode(92)}05-arknights-grub-theme`,
        ),
      ).join(" "),
    ).toMatch(/local workstation path/);
  });

  it("keeps all private and generated directories out of normal git candidate enumeration", async () => {
    const { execFileSync } = await import("node:child_process");
    const listed = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
      { cwd: path.resolve("."), encoding: "utf8" },
    )
      .split("\0")
      .filter(Boolean);
    expect(listed.length).toBeGreaterThan(10);
    expect(
      listed.filter((n) =>
        /^(private|\.scratch|dist|\.cache|node_modules|coverage)\//.test(n),
      ),
    ).toEqual([]);
  });
});
