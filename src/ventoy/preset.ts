import type {
  Edition,
  ResolutionName,
  ThemeKey,
  ThemeSpec,
} from "../core/types";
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
export const PACKAGE_VERSION = "2.0.0";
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
export function themeFonts(
  spec: ThemeSpec,
  edition: Edition,
  res: ResolutionName,
): string[] {
  const l = spec.layouts[res];
  const size = (name: string) => / (\d+)$/.exec(name)?.[1];
  return [
    `${themeRoot(spec, edition, res)}/fonts/${spec.key}-menu-${size(l.itemFont)}.pf2`,
    `${themeRoot(spec, edition, res)}/fonts/${spec.key}-info-${size(l.infoFont)}.pf2`,
    `${themeRoot(spec, edition, res)}/fonts/${spec.key}-hotkey-${size(l.hotkeyFont)}.pf2`,
  ];
}

export function buildPreset(kind: PackageKind, edition: Edition): VentoyConfig {
  if (kind === "dual") {
    const rhodes = THEMES.rhodes;
    const endfield = THEMES.endfield;
    const lr = rhodes.layouts["1920x1080"];
    return {
      theme: {
        file: [
          `${themeRoot(rhodes, edition, "1920x1080")}/theme.txt`,
          `${themeRoot(endfield, edition, "1920x1080")}/theme.txt`,
        ],
        display_mode: "GUI",
        default_file: 1,
        gfxmode: "1920x1080",
        fonts: [
          ...themeFonts(rhodes, edition, "1920x1080"),
          ...themeFonts(endfield, edition, "1920x1080"),
        ],
        ventoy_left: lr.ventoy.left,
        ventoy_top: lr.ventoy.top,
        ventoy_color: lr.ventoy.color,
      },
    };
  }
  const key: ThemeKey = kind === "single-rhodes" ? "rhodes" : "endfield";
  const spec = THEMES[key];
  const a = spec.layouts["1920x1080"];
  return {
    theme: {
      file: [
        `${themeRoot(spec, edition, "1920x1080")}/theme.txt`,
        `${themeRoot(spec, edition, "1280x720")}/theme.txt`,
      ],
      display_mode: "GUI",
      default_file: 0,
      resolution_fit: 1,
      gfxmode: "1920x1080,1280x720",
      fonts: [
        ...themeFonts(spec, edition, "1920x1080"),
        ...themeFonts(spec, edition, "1280x720"),
      ],
      ventoy_left: a.ventoy.left,
      ventoy_top: a.ventoy.top,
      ventoy_color: a.ventoy.color,
    },
  };
}

export function presetFilename(kind: PackageKind, edition: Edition): string {
  const base =
    kind === "dual"
      ? "dual-1920x1080"
      : kind === "single-rhodes"
        ? "rhodes-prts"
        : "endfield-signal";
  return `${base}${editionSuffix(edition)}.ventoy.json`;
}
export function packageZipName(kind: PackageKind, edition: Edition): string {
  const base =
    kind === "dual"
      ? "dual-1920x1080"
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
