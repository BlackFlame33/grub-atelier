#!/usr/bin/env node
import { execFileSync } from "node:child_process";
// Public-tree provenance gate. Reads tracked AND untracked-unignored files without modifying anything.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const BLOCKED_ART_SHA256 = new Set([
  // Official Amiya archive illustration (1920x1080 PNG), private/archive-art only.
  "7c4a2ae3309c4b63186331e7f5f085eb902c0ab3ecf5cee7791e91c88bbecef3",
  // Official Perlica operator illustration (1680x1623 transparent PNG), private/archive-art only.
  "ff1b42ff3dda9cd679f1f2133ee7bca2e1b90fd94a07e5ad0b9649496af9a5b0",
  // Secondary low-resolution candidates inspected during art direction; never part of a release.
  "01a573d2b8c4a6be80d07dc0b90ff09d218829b21624d800f536b4b31038251e",
  "1e63796d0f6e0874572abc8a15da7a0be4817fe350b9b3b76e927bdc82cdaf7e",
  "4c8dbea64db87b6e00ceb1c33f78cf2d132250ab8b28992fc3758fcdefb29785",
]);
const PRIVATE_NAMES =
  /^(amiya-archive-a\.png|perlica-official\.png|amiya-official\.png|ak-hero\.jpg|ef-poster\.png)$/i;
const RASTER = /\.(png|jpe?g|webp|gif|bmp|tiff?|avif|psd|xcf|ora|heic)$/i;
const PUBLIC_SCREENSHOT =
  /^docs\/screenshots\/open-(rhodes|endfield)-(1920x1080|1280x720)\.png$/;
const TEXT =
  /\.(md|txt|json|jsonc|ts|tsx|js|mjs|cjs|yml|yaml|toml|html|css|svg|ps1|sh)$/i;
const PRIVATE_PATH =
  /(^|\/)(private|\.scratch|\.cache|coverage|dist|node_modules)(\/|$)/;
const SECRET_PATTERNS = [
  /gh[pousr]_[A-Za-z0-9]{36,}/,
  /github_pat_[A-Za-z0-9_]{40,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /AKIA[0-9A-Z]{16}/,
  /sk-(?:proj-)?[A-Za-z0-9_-]{32,}/,
];

/** Pure per-file gate used by tests and the CLI. */
export function checkPublicCandidate(name, data) {
  const normalized = name.replaceAll("\\", "/").replace(/^\.\//, "");
  const issues = [];
  if (normalized.startsWith("/") || normalized.split("/").includes(".."))
    issues.push("unsafe path");
  if (PRIVATE_PATH.test(normalized))
    issues.push("private or generated directory must never be published");
  if (/\.zip$/i.test(normalized))
    issues.push(
      "release archives belong in GitHub Releases, not in the public tree",
    );
  if (PRIVATE_NAMES.test(path.basename(normalized)))
    issues.push("official-source filename is private");
  if (RASTER.test(normalized) && !PUBLIC_SCREENSHOT.test(normalized))
    issues.push(
      "unexpected raster asset (public tree permits only original Open Edition screenshots)",
    );
  const hash = createHash("sha256").update(data).digest("hex");
  if (BLOCKED_ART_SHA256.has(hash))
    issues.push("bytes match a private official illustration");
  if (TEXT.test(normalized)) {
    const text = data.toString("utf8");
    if (SECRET_PATTERNS.some((re) => re.test(text)))
      issues.push("possible credential in public text");
    if (/D:\\CodeProject\\05-arknights|E:\\Download\\ubuntu-24/.test(text))
      issues.push("local workstation path");
  }
  return issues;
}

export async function auditPublicTree(root) {
  const issues = [];
  let names;
  try {
    names = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
      { cwd: root, encoding: "utf8" },
    )
      .split("\0")
      .filter(Boolean)
      // A tracked file deleted in the working tree is absent until staged.
      .filter((name) => existsSync(path.join(root, name)));
  } catch (error) {
    throw new Error(
      `audit:public needs a Git checkout: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const ignore = await readFile(path.join(root, ".gitignore"), "utf8");
  for (const required of [
    "private/",
    ".scratch/",
    ".cache/",
    "dist/",
    "node_modules/",
    "coverage/",
  ]) {
    if (!ignore.split(/\r?\n/).includes(required))
      issues.push({
        name: ".gitignore",
        problems: [`missing ignore rule ${required}`],
      });
  }
  let allowedRaster = 0;
  let scanned = 0;
  for (const name of names.sort()) {
    const data = await readFile(path.join(root, name));
    const problems = checkPublicCandidate(name, data);
    if (!problems.length && RASTER.test(name)) allowedRaster++;
    scanned++;
    if (problems.length) issues.push({ name, problems });
  }
  if (!existsSync(path.join(root, "LICENSE")))
    issues.push({ name: "LICENSE", problems: ["missing MIT licence"] });
  return { ok: issues.length === 0, scanned, allowedRaster, issues };
}

async function main() {
  const root = process.cwd();
  const report = await auditPublicTree(root);
  if (!report.ok) {
    for (const entry of report.issues)
      console.error(`✗ ${entry.name}: ${entry.problems.join("; ")}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `Public provenance audit passed: ${report.scanned} publishable files, ${report.allowedRaster} allowlisted original-art screenshots, 0 private/official raster payloads.`,
  );
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
)
  await main();
