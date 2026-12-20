import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { constants as FS, type Stats } from "node:fs";
import {
  access,
  cp,
  lstat,
  mkdir,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  applyEdits,
  modify,
  type ParseError,
  parse,
} from "jsonc-parser/lib/esm/main.js";
import type { VentoyThemeSection } from "../ventoy/preset";
import { digest, type LoadedPackage, loadPackageArchive } from "./archive";

export interface TargetInfo {
  input: string;
  root: string;
  ventoyDir: string;
  configPath: string;
}
export interface InstallOptions {
  archive: string;
  target: string;
  dryRun?: boolean;
  backupDir?: string;
}
export interface RestoreOptions {
  target: string;
  backup: string;
  dryRun?: boolean;
  backupDir?: string;
  force?: boolean;
}
export interface BackupRecord {
  schema: "grub-atelier.backup/1";
  id: string;
  createdAt: string;
  archiveName: string;
  archiveSha256: string;
  root: string;
  ventoyJsonExisted: boolean;
  beforeSha256: string | null;
  afterSha256: string;
  installedThemeDirs: string[];
  replacedThemeDirs: string[];
}
export interface InstallReport {
  dryRun: boolean;
  archive: string;
  archiveSha256: string;
  edition: string;
  root: string;
  configAction: "create" | "update" | "unchanged";
  preservesKeys: string[];
  themeDirs: Array<{
    id: string;
    files: number;
    bytes: number;
    action: "new" | "replace" | "restore";
  }>;
  backupDir: string | null;
  backupId: string | null;
  installed: boolean;
}
export interface RestoreReport {
  dryRun: boolean;
  root: string;
  backupId: string;
  restoredConfig: boolean;
  restoredThemes: string[];
  removedThemes: string[];
  restored: boolean;
}

/** Ask Windows for the volume label of a drive-letter root. UNC paths and non-Windows systems return null. */
function windowsVolumeLabel(root: string): string | null {
  const drive = path.parse(root).root;
  if (!/^[A-Za-z]:\\$/.test(drive)) return null;
  try {
    const exe = path.join(
      process.env.SystemRoot ?? "C:\\Windows",
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    );
    const script = `[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false); $d=Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='${drive.slice(0, 2)}'" -ErrorAction SilentlyContinue; if ($d) { [Console]::Out.Write($d.VolumeName) }`;
    return (
      execFileSync(exe, ["-NoProfile", "-NonInteractive", "-Command", script], {
        encoding: "utf8",
        timeout: 8000,
        windowsHide: true,
      }).trim() || null
    );
  } catch {
    return null;
  }
}

const isMissing = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "ENOENT";
export function backupRoot(override?: string): string {
  return path.resolve(
    override ??
      process.env.GRUB_ATELIER_BACKUP_DIR ??
      path.join(os.homedir(), ".grub-atelier", "backups"),
  );
}

/** Accept only an already-mounted Ventoy data partition; never create a Ventoy layout on an arbitrary path. */
export async function validateTarget(input: string): Promise<TargetInfo> {
  const absolute = path.resolve(input);
  let real: string;
  try {
    real = await realpath(absolute);
  } catch {
    throw new Error(`Target does not exist: ${absolute}`);
  }
  const info = await stat(real);
  if (!info.isDirectory())
    throw new Error(`Target is not a directory: ${absolute}`);
  const base = path.basename(real).toUpperCase();
  if (base === "VTOYEFI")
    throw new Error(
      "Refusing VTOYEFI: install to the Ventoy data partition that contains the ventoy/ folder, not the EFI boot partition.",
    );
  if (process.platform === "win32") {
    const systemDrive = path
      .parse(process.env.SystemRoot ?? process.env.windir ?? "C:\\Windows")
      .root.toLowerCase();
    const root = path.parse(real).root.toLowerCase();
    if (root === systemDrive)
      throw new Error(
        `Refusing to modify the Windows system drive root (${path.parse(real).root}). Point --target at the mounted Ventoy data partition.`,
      );
  } else if (
    [
      "/",
      "/boot",
      "/boot/efi",
      "/etc",
      "/usr",
      "/var",
      "/bin",
      "/sbin",
      "/lib",
      "/lib64",
    ].includes(real)
  )
    throw new Error(
      `Refusing to modify system path ${real}. Point --target at the mounted Ventoy data partition.`,
    );
  const ventoyDir = path.join(real, "ventoy");
  let directoryMarker = false;
  try {
    directoryMarker = (await stat(ventoyDir)).isDirectory();
  } catch {
    directoryMarker = false;
  }
  // A brand-new Ventoy installation can have an empty data partition. Recognise its exFAT volume label as a second, read-only marker.
  const label = process.platform === "win32" ? windowsVolumeLabel(real) : null;
  if (label?.toUpperCase() === "VTOYEFI")
    throw new Error(
      "Refusing VTOYEFI: that is the EFI boot volume. Install to the Ventoy data volume (normally labelled Ventoy).",
    );
  if (label?.toUpperCase() !== "VENTOY" && !directoryMarker)
    throw new Error(
      `Not a mounted Ventoy data partition: ${ventoyDir} is missing and the volume label is not Ventoy. Mount the data partition first (EFI/VTOYEFI is not the target).`,
    );
  if (await exists(ventoyDir)) {
    let st: Stats | null;
    try {
      st = await lstat(ventoyDir);
    } catch {
      st = null;
    }
    if (!st?.isDirectory() || st.isSymbolicLink())
      throw new Error(
        `Not a Ventoy data partition: ${ventoyDir} must be a real directory, not a file or link.`,
      );
  }
  return {
    input,
    root: real,
    ventoyDir,
    configPath: path.join(ventoyDir, "ventoy.json"),
  };
}

/** Merge only the theme object into an existing JSONC document without reformatting unrelated keys. */
export function mergeThemeDocument(
  source: string | null,
  theme: VentoyThemeSection,
): string {
  const base = (source ?? "").replace(/^\uFEFF/, "");
  const blank = base.trim().length === 0;
  const errors: ParseError[] = [];
  const value: unknown = parse(base, errors, {
    allowTrailingComma: true,
    disallowComments: false,
  });
  if (errors.length && !(blank || value === undefined))
    throw new Error(
      "Existing ventoy.json is not valid JSON/JSONC; refusing to edit it. Fix the file first (a backup is never modified).",
    );
  if (
    !blank &&
    value !== undefined &&
    (typeof value !== "object" || value === null || Array.isArray(value))
  )
    throw new Error("Existing ventoy.json must contain an object at its root.");
  const roots =
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.keys(value as Record<string, unknown>)
      : [];
  const preserved = roots.filter((k) => k !== "theme");
  const doc = blank || value === undefined ? "{}" : base;
  const eol = doc.includes("\r\n") ? "\r\n" : "\n";
  const edits = modify(doc, ["theme"], theme, {
    formattingOptions: { insertSpaces: true, tabSize: 2, eol },
  });
  let result = applyEdits(doc, edits);
  if (!result.endsWith("\n")) result += eol;
  // A tiny sanity check: the merged document must parse and carry our theme.
  const mergedErrors: ParseError[] = [];
  const merged: unknown = parse(result, mergedErrors, {
    allowTrailingComma: true,
    disallowComments: false,
  });
  if (mergedErrors.length)
    throw new Error("Internal error: merged ventoy.json did not parse.");
  if (
    !merged ||
    typeof merged !== "object" ||
    Array.isArray(merged) ||
    !(merged as Record<string, unknown>).theme
  )
    throw new Error("Internal error: theme was not merged.");
  void preserved;
  return result;
}

async function readOptional(file: string): Promise<Buffer | null> {
  try {
    return await readFile(file);
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}
async function exists(file: string): Promise<boolean> {
  try {
    await access(file, FS.F_OK);
    return true;
  } catch {
    return false;
  }
}
async function atomicWrite(
  file: string,
  data: Uint8Array | string,
): Promise<void> {
  const temp = `${file}.grub-atelier-${process.pid}.tmp`;
  await writeFile(temp, data);
  try {
    await rename(temp, file);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

function newBackupId(): string {
  const stamp = new Date()
    .toISOString()
    .replace(/[-:TZ.]/g, "")
    .slice(0, 14);
  return `${stamp}-${randomBytes(3).toString("hex")}`;
}
const SAFE_ID = /^[a-z0-9][a-z0-9-]{1,80}$/;

function themePlans(
  pkg: LoadedPackage,
): Array<{ id: string; files: number; bytes: number }> {
  return pkg.themeDirIds.map((id) => {
    const files = pkg.themes.get(id) ?? [];
    return {
      id,
      files: files.length,
      bytes: files.reduce((n, f) => n + f.data.byteLength, 0),
    };
  });
}

export async function installArchive(
  options: InstallOptions,
): Promise<InstallReport> {
  if (!options.archive)
    throw new Error("install requires --archive <release.zip>.");
  if (!options.target)
    throw new Error(
      "install requires --target <mounted Ventoy data partition root>.",
    );
  const target = await validateTarget(options.target);
  const pkg = await loadPackageArchive(path.resolve(options.archive));
  const before = await readOptional(target.configPath);
  if (before) {
    let st: Stats | null;
    try {
      st = await lstat(target.configPath);
    } catch {
      st = null;
    }
    if (st && !st.isFile())
      throw new Error(`${target.configPath} is not a regular file.`);
  }
  const beforeText = before ? before.toString("utf8") : null;
  const afterText = mergeThemeDocument(beforeText, pkg.preset.theme);
  const afterSha = digest(afterText);
  const beforeTextSha = before ? digest(before.toString("utf8")) : null;
  const unchangedConfig =
    beforeText !== null && digest(beforeText) === afterSha;
  let oldObj: Record<string, unknown> = {};
  if (beforeText) {
    const errors: ParseError[] = [];
    const parsed = parse(beforeText, errors, {
      allowTrailingComma: true,
    }) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      oldObj = parsed as Record<string, unknown>;
  }
  const plans = themePlans(pkg);
  const actions: InstallReport["themeDirs"] = [];
  for (const p of plans) {
    const dir = path.join(target.ventoyDir, "themes", p.id);
    actions.push({ ...p, action: (await exists(dir)) ? "replace" : "new" });
  }
  const report: InstallReport = {
    dryRun: Boolean(options.dryRun),
    archive: pkg.zipPath,
    archiveSha256: pkg.sha256,
    edition: pkg.manifest.edition,
    root: target.root,
    configAction:
      beforeText === null ? "create" : unchangedConfig ? "unchanged" : "update",
    preservesKeys: Object.keys(oldObj).filter((k) => k !== "theme"),
    themeDirs: actions,
    backupDir: null,
    backupId: null,
    installed: false,
  };
  if (options.dryRun) return report;
  const root = backupRoot(options.backupDir);
  const id = newBackupId();
  const backup = path.join(root, id);
  await mkdir(path.join(backup, "themes"), { recursive: true });
  if (before) await writeFile(path.join(backup, "ventoy.json.before"), before);
  const replaced: string[] = [];
  for (const p of plans) {
    const dir = path.join(target.ventoyDir, "themes", p.id);
    if (await exists(dir)) {
      await cp(dir, path.join(backup, "themes", p.id), {
        recursive: true,
        errorOnExist: true,
        force: false,
      });
      replaced.push(p.id);
    }
  }
  const record: BackupRecord = {
    schema: "grub-atelier.backup/1",
    id,
    createdAt: new Date().toISOString(),
    archiveName: path.basename(pkg.zipPath),
    archiveSha256: pkg.sha256,
    root: target.root,
    ventoyJsonExisted: before !== null,
    beforeSha256: beforeTextSha,
    afterSha256: afterSha,
    installedThemeDirs: plans.map((p) => p.id),
    replacedThemeDirs: replaced,
  };
  await writeFile(
    path.join(backup, "record.json"),
    `${JSON.stringify(record, null, 2)}\n`,
  );
  report.backupDir = backup;
  report.backupId = id;
  report.themeDirs = actions.map((a) => ({
    ...a,
    action: a.action === "new" ? "new" : "replace",
  }));
  const staging = path.join(target.ventoyDir, `.grub-atelier-staging-${id}`);
  let configTouched = false;
  let swapStarted = false;
  try {
    for (const p of plans) {
      const dir = path.join(staging, "themes", p.id);
      for (const file of pkg.themes.get(p.id) ?? []) {
        const dest = path.join(dir, ...file.path.split("/"));
        await mkdir(path.dirname(dest), { recursive: true });
        await writeFile(dest, file.data);
      }
    }
    await mkdir(path.join(target.ventoyDir, "themes"), { recursive: true });
    swapStarted = true;
    for (const p of plans) {
      const final = path.join(target.ventoyDir, "themes", p.id);
      const next = path.join(staging, "themes", p.id);
      const parked = path.join(staging, `previous-${p.id}`);
      const hadOld = await exists(final);
      if (hadOld) await rename(final, parked);
      try {
        await rename(next, final);
      } catch (error) {
        if (hadOld) await rename(parked, final);
        throw error;
      }
    }
    if (!unchangedConfig) {
      await atomicWrite(target.configPath, afterText);
      configTouched = true;
    }
  } catch (error) {
    // Best-effort rollback. Backups are intentionally kept for manual restore.
    for (const p of plans) {
      try {
        const final = path.join(target.ventoyDir, "themes", p.id);
        if (await exists(path.join(backup, "themes", p.id))) {
          await rm(final, { recursive: true, force: true });
          await cp(path.join(backup, "themes", p.id), final, {
            recursive: true,
          });
        } else if (swapStarted)
          await rm(final, { recursive: true, force: true });
      } catch {
        /* reported below through original error */
      }
    }
    if (!configTouched) {
      try {
        if (before) await atomicWrite(target.configPath, before);
        else await rm(target.configPath, { force: true });
      } catch {
        /* original error wins */
      }
    }
    await rm(staging, { recursive: true, force: true });
    throw new Error(
      `Installation failed and was rolled back on a best-effort basis: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  await rm(staging, { recursive: true, force: true });
  report.installed = true;
  return report;
}

function validId(id: string): boolean {
  return SAFE_ID.test(id);
}
async function readRecord(backup: string): Promise<BackupRecord> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(path.join(backup, "record.json"), "utf8"));
  } catch {
    throw new Error(`Backup ${backup} has no readable record.json.`);
  }
  if (!raw || typeof raw !== "object")
    throw new Error("Malformed backup record.");
  const r = raw as Partial<BackupRecord>;
  if (
    r.schema !== "grub-atelier.backup/1" ||
    typeof r.id !== "string" ||
    typeof r.root !== "string" ||
    typeof r.afterSha256 !== "string" ||
    !Array.isArray(r.installedThemeDirs) ||
    !Array.isArray(r.replacedThemeDirs)
  )
    throw new Error("Malformed or incompatible backup record.");
  return r as BackupRecord;
}

export async function restoreBackup(
  options: RestoreOptions,
): Promise<RestoreReport> {
  if (!options.target)
    throw new Error(
      "restore requires --target <mounted Ventoy data partition root>.",
    );
  if (
    !options.backup ||
    !/^[A-Za-z0-9][A-Za-z0-9-]{2,80}$/.test(options.backup)
  )
    throw new Error(
      "restore requires a valid --backup <id> printed by install.",
    );
  const target = await validateTarget(options.target);
  const backup = path.join(backupRoot(options.backupDir), options.backup);
  const record = await readRecord(backup);
  const same =
    process.platform === "win32"
      ? record.root.toLowerCase() === target.root.toLowerCase()
      : record.root === target.root;
  if (!same)
    throw new Error(
      `Backup ${record.id} belongs to ${record.root}, not ${target.root}.`,
    );
  const ids = record.installedThemeDirs;
  if (!ids.every(validId) || !record.replacedThemeDirs.every(validId))
    throw new Error("Backup record contains an unsafe theme directory name.");
  const currentBefore = await readOptional(target.configPath);
  const currentHash = currentBefore
    ? digest(currentBefore.toString("utf8"))
    : null;
  if (currentHash !== record.afterSha256 && !options.force)
    throw new Error(
      "ventoy.json changed since this installation. Refusing to overwrite newer edits; re-run restore with --force to restore the backed-up configuration.",
    );
  const report: RestoreReport = {
    dryRun: Boolean(options.dryRun),
    root: target.root,
    backupId: record.id,
    restoredConfig: record.ventoyJsonExisted,
    restoredThemes: ids.filter((id) => record.replacedThemeDirs.includes(id)),
    removedThemes: ids.filter((id) => !record.replacedThemeDirs.includes(id)),
    restored: false,
  };
  if (options.dryRun) return report;
  const staging = path.join(
    target.ventoyDir,
    `.grub-atelier-restore-${record.id}`,
  );
  await mkdir(staging, { recursive: true });
  try {
    for (const id of ids) {
      const final = path.join(target.ventoyDir, "themes", id);
      const saved = path.join(backup, "themes", id);
      if (await exists(final)) {
        await rm(path.join(staging, id), { recursive: true, force: true });
        await rename(final, path.join(staging, id));
      }
      if (record.replacedThemeDirs.includes(id) && (await exists(saved))) {
        await cp(saved, final, { recursive: true, force: false });
      }
    }
    if (record.ventoyJsonExisted) {
      const savedConfig = await readFile(
        path.join(backup, "ventoy.json.before"),
      );
      await atomicWrite(target.configPath, savedConfig);
    } else await rm(target.configPath, { force: true });
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
  report.restored = true;
  return report;
}

export async function doctorReport(): Promise<string[]> {
  return [
    `Node.js ${process.version} on ${process.platform}/${process.arch}`,
    `backup root: ${backupRoot()}`,
    "installer checks archive SHA-256, manifest, JSONC and mounted-partition markers before writing.",
  ];
}

export async function listBackups(backupDir?: string): Promise<string[]> {
  const dir = backupRoot(backupDir);
  let names: string[];
  try {
    names = await readdir(dir);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
  return names.sort();
}
export const INSTALLER_SCHEMA = "grub-atelier.installer/1";
