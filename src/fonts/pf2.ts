import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { ThemeLayout } from "../core/types";

export const PROJECT_ROOT = path.resolve(import.meta.dirname, "../..");
export const PF2_CACHE = path.join(PROJECT_ROOT, ".cache", "pf2");
const NOTO_DIR = path.join(PROJECT_ROOT, "assets", "fonts");
export type NotoWeight = "Bold" | "Regular";

export interface Pf2Request {
  weight: NotoWeight;
  sizePx: number;
  name: string;
}
export function pf2Requests(layout: ThemeLayout): {
  menu: Pf2Request;
  info: Pf2Request;
  hotkey: Pf2Request;
  progress: Pf2Request;
} {
  const parse = (name: string, weight?: NotoWeight): Pf2Request => {
    const m = /^Noto Sans SC (Bold|Regular) (\d+) \1 \2$/.exec(name);
    if (!m || (weight && m[1] !== weight))
      throw new Error(`Unexpected PF2 font descriptor: ${name}`);
    return { weight: m[1] as NotoWeight, sizePx: Number(m[2]), name };
  };
  return {
    menu: parse(layout.itemFont, "Bold"),
    info: parse(layout.infoFont, "Regular"),
    hotkey: parse(layout.hotkeyFont, "Regular"),
    progress: parse(layout.progressFont),
  };
}

/** Stable payload filename shared by every theme that needs the same Noto face and size. */
export function pf2Filename(req: Pf2Request): string {
  return `NotoSansSC-${req.weight}-${req.sizePx}.pf2`;
}

function toWsl(p: string): string {
  const abs = path.resolve(p);
  const m = /^([A-Za-z]):[\\/](.*)$/.exec(abs);
  if (!m) return abs.replaceAll("\\", "/");
  return `/mnt/${String(m[1]).toLowerCase()}/${String(m[2]).replaceAll("\\", "/")}`;
}

/** Generate (or reuse) a GRUB PF2 from the full Noto Sans SC OFL fonts via grub-mkfont. */
export function getPf2(req: Pf2Request): Buffer {
  mkdirSync(PF2_CACHE, { recursive: true });
  // grub-mkfont appends the source face style to the name passed with -n.
  // Pass the short Pango-style name once; GRUB then exposes e.g. "Noto Sans SC Bold 30 Bold 30",
  // which is the doubled full name referenced by item_font and friends.
  const mkName = `Noto Sans SC ${req.weight} ${req.sizePx}`;
  const file = path.join(
    PF2_CACHE,
    `NotoSansSC-${req.weight}-${req.sizePx}-full.pf2`,
  );
  if (existsSync(file) && statSync(file).size > 1024) return readFileSync(file);
  const source = path.join(NOTO_DIR, `NotoSansSC-${req.weight}.otf`);
  if (!existsSync(source))
    throw new Error(`Missing OFL source font: ${source}`);
  const tmp = `${file}.partial-${process.pid}.pf2`;
  try {
    if (process.platform === "win32") {
      const distro = process.env.GRUB_ATELIER_WSL_DISTRO ?? "Ubuntu-24.04";
      const args = [
        "-d",
        distro,
        "-u",
        "root",
        "--",
        "grub-mkfont",
        "-s",
        String(req.sizePx),
        "-o",
        toWsl(tmp),
        "-n",
        mkName,
        toWsl(source),
      ];
      execFileSync("wsl.exe", args, {
        stdio: ["ignore", "pipe", "pipe"],
        timeout: 120_000,
      });
    } else {
      execFileSync(
        "grub-mkfont",
        ["-s", String(req.sizePx), "-o", tmp, "-n", mkName, source],
        { stdio: ["ignore", "pipe", "pipe"], timeout: 120_000 },
      );
    }
    if (!existsSync(tmp) || statSync(tmp).size <= 1024)
      throw new Error("grub-mkfont produced no usable PF2");
    renameSync(tmp, file);
    return readFileSync(file);
  } catch (error) {
    try {
      if (existsSync(tmp)) writeFileSync(`${tmp}.error`, String(error));
    } catch {
      /* diagnostic only */
    }
    throw new Error(
      `grub-mkfont failed for ${mkName}. Install grub-mkfont (grub-common). On Windows, run inside WSL Ubuntu with GRUB tools installed or set GRUB_ATELIER_WSL_DISTRO. Cause: ${String(error)}`,
    );
  }
}
