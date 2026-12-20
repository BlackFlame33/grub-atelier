import {
  doctorReport,
  installArchive,
  listBackups,
  restoreBackup,
} from "./install";

function parse(argv: string[]): {
  flags: Map<string, string | true>;
  positionals: string[];
} {
  const flags = new Map<string, string | true>();
  const positionals: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a) continue;
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        flags.set(key, next);
        i++;
      } else flags.set(key, true);
    } else positionals.push(a);
  }
  return { flags, positionals };
}
const ALLOWED = new Set([
  "archive",
  "target",
  "backup",
  "backup-dir",
  "dry-run",
  "force",
  "help",
]);
const HELP = [
  "GRUB ATELIER installer — safe, reversible Ventoy theme installation",
  "",
  "Usage (inside the extracted release ZIP):",
  "  node tools/grub-atelier-install.mjs install --archive <release.zip> --target <Ventoy data partition> [--dry-run]",
  "  node tools/grub-atelier-install.mjs restore --target <Ventoy data partition> --backup <id> [--dry-run] [--force]",
  "  node tools/grub-atelier-install.mjs backups [--backup-dir <dir>]",
  "  node tools/grub-atelier-install.mjs doctor",
  "",
  "Options: --backup-dir <dir> (default ~/.grub-atelier/backups); --force (restore even if ventoy.json was edited after install).",
  "--target is the root containing ventoy/, NOT E:\\ventoy and NOT the VTOYEFI partition.",
].join("\n");

export async function runInstallerCli(
  command: string,
  argv: string[],
): Promise<void> {
  const { flags, positionals } = parse(argv);
  if (
    command !== "install" &&
    command !== "restore" &&
    command !== "doctor" &&
    command !== "backups" &&
    command !== "help"
  )
    throw new Error(`Unknown installer command: ${command}. Try help.`);
  for (const key of flags.keys())
    if (!ALLOWED.has(key))
      throw new Error(`Unknown option --${key}. Try help.`);
  if (positionals.length)
    throw new Error(`Unexpected argument: ${positionals[0]}`);
  if (command === "help" || flags.get("help")) {
    console.log(HELP);
    return;
  }
  const str = (key: string): string | undefined => {
    const v = flags.get(key);
    if (v === undefined) return undefined;
    if (v === true) throw new Error(`Option --${key} needs a value.`);
    return v;
  };
  const flag = (key: string): boolean => flags.get(key) === true;
  const backupDir = str("backup-dir");
  if (command === "doctor") {
    for (const line of await doctorReport()) console.log(`  ${line}`);
    return;
  }
  if (command === "backups") {
    const ids = await listBackups(backupDir);
    console.log(ids.length ? ids.join("\n") : "No backups yet.");
    return;
  }
  if (command === "install") {
    const r = await installArchive({
      archive: str("archive") ?? "",
      target: str("target") ?? "",
      dryRun: flag("dry-run"),
      backupDir,
    });
    console.log(
      `${r.dryRun ? "[dry-run] would install" : "Installed"} ${r.archive} (${r.edition} edition)`,
    );
    console.log(`  target: ${r.root}`);
    for (const t of r.themeDirs)
      console.log(
        `  ${r.dryRun ? "would " : ""}${t.action === "new" ? "add" : "replace"} ventoy/themes/${t.id} — ${t.files} files, ${t.bytes} bytes`,
      );
    if (r.configAction === "unchanged")
      console.log(
        "  ventoy.json already contains this theme configuration (unchanged).",
      );
    else
      console.log(
        `  ${r.dryRun ? "would " : ""}${r.configAction} theme in ventoy.json; preserved keys: ${r.preservesKeys.join(", ") || "(none)"}`,
      );
    if (r.dryRun) console.log("Dry run only — nothing was written.");
    else {
      console.log(`  backup id: ${r.backupId}`);
      console.log(
        `  restore: node tools/grub-atelier-install.mjs restore --target "${r.root}" --backup ${r.backupId}`,
      );
    }
    return;
  }
  const r = await restoreBackup({
    target: str("target") ?? "",
    backup: str("backup") ?? "",
    dryRun: flag("dry-run"),
    backupDir,
    force: flag("force"),
  });
  console.log(
    `${r.dryRun ? "[dry-run] would restore" : "Restored"} backup ${r.backupId} on ${r.root}`,
  );
  console.log(
    `  ventoy.json: ${r.restoredConfig ? "restored previous contents" : "removed (file did not exist before installation)"}`,
  );
  if (r.restoredThemes.length)
    console.log(`  restored earlier themes: ${r.restoredThemes.join(", ")}`);
  if (r.removedThemes.length)
    console.log(`  removed installed themes: ${r.removedThemes.join(", ")}`);
  if (r.dryRun) console.log("Dry run only — nothing was written.");
}

export async function runBundledCli(argv: string[]): Promise<void> {
  const [cmd = "help", ...rest] = argv;
  await runInstallerCli(cmd, rest);
}
