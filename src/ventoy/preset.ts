import {
  type Edition,
  RESOLUTIONS,
  type ResolutionName,
  type ThemeKey,
  type ThemeSpec,
} from "../core/types";
import { type Pf2Request, pf2Filename, pf2Requests } from "../fonts/pf2";
import { THEMES } from "../themes/index";

export interface VentoyThemeSection {
  file: string | string[];
  display_mode: "GUI";
  default_file?: number;
  resolution_fit?: number;
  gfxmode?: string;
  fonts?: string[];
  ventoy_left?: string;
  ventoy_top?: string;
  ventoy_color?: string;
}
export interface VentoyConfig {
  theme: VentoyThemeSection;
}
export type PackageKind = "single-rhodes" | "single-endfield" | "dual";
export const PACKAGE_VERSION = "3.0.0";
/** First catalog resolution is the stable home of the shared font bank. */
export const FONT_HOME_RESOLUTION: ResolutionName =
  RESOLUTIONS[0] as ResolutionName;
const editionSuffix = (edition: Edition): string =>
  edition === "open" ? "-open" : edition === "custom" ? "-custom" : "";

export function themeDirName(
  spec: ThemeSpec,
  edition: Edition,
  res: ResolutionName,
): string {
  return `${spec.slug}${editionSuffix(edition)}-${res}`;
}
export function themeRoot(
  spec: ThemeSpec,
  edition: Edition,
  res: ResolutionName,
): string {
  return `/ventoy/themes/${themeDirName(spec, edition, res)}`;
}
/** Every theme and resolution that belongs in one release kind, in deterministic order. */
export function packageThemes(
  kind: PackageKind,
): Array<{ key: ThemeKey; res: ResolutionName }> {
  if (kind === "dual")
    return [
      ...RESOLUTIONS.map((res) => ({ key: "rhodes" as const, res })),
      ...RESOLUTIONS.map((res) => ({ key: "endfield" as const, res })),
    ];
  const key: ThemeKey = kind === "single-rhodes" ? "rhodes" : "endfield";
  return RESOLUTIONS.map((res) => ({ key, res }));
}
/** The one installed theme directory that also carries the deduplicated PF2 bank. */
export function fontHomeSpec(kind: PackageKind): ThemeSpec {
  return kind === "single-endfield" ? THEMES.endfield : THEMES.rhodes;
}
export function fontHomeRoot(kind: PackageKind, edition: Edition): string {
  return themeRoot(fontHomeSpec(kind), edition, FONT_HOME_RESOLUTION);
}
export function fontHomeRelative(kind: PackageKind, edition: Edition): string {
  return `ventoy/themes/${themeDirName(fontHomeSpec(kind), edition, FONT_HOME_RESOLUTION)}`;
}
function uniqueFonts(reqs: Pf2Request[]): Pf2Request[] {
  const byFile = new Map<string, Pf2Request>();
  for (const req of reqs) byFile.set(pf2Filename(req), req);
  return [...byFile.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, req]) => req);
}
/** Unique OFL bitmap fonts needed by a layout (progress may share another face). */
export function layoutFontRequests(
  spec: ThemeSpec,
  res: ResolutionName,
): Pf2Request[] {
  const layout = spec.layouts[res];
  if (!layout) throw new Error(`No layout for ${spec.key} at ${res}`);
  const r = pf2Requests(layout);
  return uniqueFonts([r.menu, r.info, r.hotkey, r.progress]);
}
/**
 * Ventoy 1.1.19 resolves registered faces from the directory of the first
 * registered theme. All native layouts share this one deduplicated bank.
 */
export function themeFonts(
  spec: ThemeSpec,
  edition: Edition,
  res: ResolutionName,
): string[] {
  return layoutFontRequests(spec, res).map(
    (req) =>
      `${themeRoot(spec, edition, FONT_HOME_RESOLUTION)}/fonts/${pf2Filename(req)}`,
  );
}
/** One deduplicated global loadfont list for the chosen package. */
export function presetFonts(kind: PackageKind, edition: Edition): string[] {
  const reqs = packageThemes(kind).flatMap(({ key, res }) =>
    layoutFontRequests(THEMES[key], res),
  );
  const root = fontHomeRoot(kind, edition);
  return uniqueFonts(reqs).map((req) => `${root}/fonts/${pf2Filename(req)}`);
}

export function buildPreset(kind: PackageKind, edition: Edition): VentoyConfig {
  const themes = packageThemes(kind);
  const files = themes.map(
    ({ key, res }) => `${themeRoot(THEMES[key], edition, res)}/theme.txt`,
  );
  const fonts = presetFonts(kind, edition);
  const chrome = THEMES[fontHomeSpec(kind).key].layouts[FONT_HOME_RESOLUTION];
  if (!chrome) throw new Error("Missing reference chrome layout");
  return {
    theme: {
      file: files,
      display_mode: "GUI",
      // 0 enables resolution_fit + a fresh random choice on each cold boot.
      // 1 pins the first entry, which is the 4K font home, so it must not be used.
      default_file: 0,
      resolution_fit: 1,
      gfxmode: RESOLUTIONS.join(","),
      fonts,
      // Universal label offset: the runtime version string is ~200 px wide at
      // Ventoy's built-in size; 65% keeps it inside a 640 px frame in every family.
      ventoy_left: "65%",
      ventoy_top: chrome.ventoy.top,
      ventoy_color: chrome.ventoy.color,
    },
  };
}

export function presetFilename(kind: PackageKind, edition: Edition): string {
  const base =
    kind === "dual"
      ? "dual-responsive"
      : kind === "single-rhodes"
        ? "rhodes-prts"
        : "endfield-signal";
  return `${base}${editionSuffix(edition)}.ventoy.json`;
}
export function packageZipName(kind: PackageKind, edition: Edition): string {
  const base =
    kind === "dual"
      ? "dual-responsive"
      : kind === "single-rhodes"
        ? "rhodes-prts"
        : "endfield-signal";
  return `${base}${editionSuffix(edition)}-ventoy-v${PACKAGE_VERSION}.zip`;
}
export const PACKAGE_KINDS: PackageKind[] = [
  "single-rhodes",
  "single-endfield",
  "dual",
];
