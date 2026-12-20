#!/usr/bin/env node
import { buildCustomArtwork, buildEdition } from "./build/build";
import { formatBytes } from "./cli/utils";
import {
  type Edition,
  RESOLUTIONS,
  type ResolutionName,
  type ThemeKey,
} from "./core/types";

interface Flags {
  [key: string]: string | boolean;
}
function parseFlags(argv: string[]): { positional: string[]; flags: Flags } {
  const positional: string[] = [];
  const flags: Flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a) continue;
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags[key] = next;
        i++;
      } else flags[key] = true;
    } else positional.push(a);
  }
  return { positional, flags };
}

async function main(): Promise<void> {
  const { positional, flags } = parseFlags(process.argv.slice(2));
  const command = positional[0] ?? "help";
  const requestedResolutions = (): ResolutionName[] | undefined => {
    if (typeof flags.resolutions !== "string") return undefined;
    const names = flags.resolutions
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);
    if (names.length === 0)
      throw new Error("--resolutions needs at least one WxH value.");
    const unknown = names.filter(
      (name) => !RESOLUTIONS.includes(name as ResolutionName),
    );
    if (unknown.length)
      throw new Error(
        "Resolution is not in the native catalog: " +
          unknown.join(", ") +
          ". See README.md.",
      );
    return names as ResolutionName[];
  };
  if (command === "build") {
    const requested = String(flags.edition ?? "open");
    if (!["open", "archive", "both"].includes(requested))
      throw new Error(`Unknown edition: ${requested}`);
    const editions: Edition[] =
      requested === "both" ? ["open", "archive"] : [requested as Edition];
    for (const edition of editions) {
      const started = performance.now();
      console.log(`▸ building ${edition} edition`);
      const result = await buildEdition(edition, {
        outDir: typeof flags.out === "string" ? flags.out : undefined,
        resolutions: requestedResolutions(),
      });
      for (const t of result.themes)
        console.log(
          `  ✓ ${t.id}  ${t.fileCount} files, background ${formatBytes(t.backgroundBytes)}`,
        );
      for (const a of result.assets)
        console.log(
          `  ◆ ${a.zipName}  ${formatBytes(a.bytes)}  sha256 ${a.sha256.slice(0, 16)}…`,
        );
      console.log(
        `  → ${result.outDir}  (${((performance.now() - started) / 1000).toFixed(1)}s)`,
      );
    }
    return;
  }
  if (command === "artwork") {
    const theme = String(flags.theme ?? "");
    if (theme !== "rhodes" && theme !== "endfield")
      throw new Error(
        "Choose a theme with --theme rhodes or --theme endfield.",
      );
    if (typeof flags.image !== "string")
      throw new Error("Provide a local PNG, JPEG or WebP with --image <path>.");
    const started = performance.now();
    console.log(
      `▸ composing ${theme} with custom artwork (kept outside the MIT artwork terms)`,
    );
    const result = await buildCustomArtwork(theme as ThemeKey, flags.image, {
      outDir: typeof flags.out === "string" ? flags.out : undefined,
      resolutions: requestedResolutions(),
    });
    for (const t of result.themes)
      console.log(
        `  ✓ ${t.id}  ${t.fileCount} files, background ${formatBytes(t.backgroundBytes)}`,
      );
    for (const a of result.assets)
      console.log(
        `  ◆ ${a.zipName}  ${formatBytes(a.bytes)}  sha256 ${a.sha256.slice(0, 16)}…`,
      );
    console.log(
      `  → ${result.outDir}  (${((performance.now() - started) / 1000).toFixed(1)}s)`,
    );
    return;
  }
  if (command === "verify") {
    const { verifyOutputDir } = await import("./verify/check");
    const dir = typeof flags.dir === "string" ? flags.dir : "dist/public";
    const reports = await verifyOutputDir(dir);
    for (const report of reports) {
      console.log(`  ✓ ${report.zipPath}`);
      console.log(
        `    ${report.edition}/${report.kind} · ${report.themes.length} theme(s) · ${report.entries} ZIP entries · sha256 ${report.sha256}`,
      );
    }
    console.log(
      `Verified ${reports.length} release archive(s) and SHA256SUMS.txt in ${dir}`,
    );
    return;
  }
  if (command === "help" || flags.help) {
    // Help text lives below with the other commands.
    console.log(
      [
        "GRUB ATELIER — RHODES ISLAND // PRTS + ENDFIELD // SIGNAL FIELD",
        "",
        "Usage:",
        "  atelier build [--edition open|archive|both] [--out dir] [--resolutions WxH,WxH]",
        "  atelier artwork --theme rhodes|endfield --image <png|jpg|webp> [--out dir] [--resolutions WxH,WxH]",
        "  atelier verify [--dir dist/public]",
        "  atelier install --archive release.zip --target E:\\ [--dry-run]",
        "  atelier restore --target E:\\ --backup <id>",
        "  atelier doctor",
        "",
        "Docs: README.md (简体中文主文档) · docs/en/README.md (English)",
      ].join("\n"),
    );
    return;
  }
  if (command === "install" || command === "restore" || command === "doctor") {
    const m = await import("./installer/main");
    await m.runInstallerCli(
      command === "doctor" ? "doctor" : command,
      process.argv.slice(3),
    );
    return;
  }
  throw new Error(`Unknown command: ${command}. Run with --help.`);
}
main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
