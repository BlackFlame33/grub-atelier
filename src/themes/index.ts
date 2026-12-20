import type { ThemeKey, ThemeSpec } from "../core/types";
import { rhodes } from "./rhodes";
import { talos } from "./talos";
export const THEMES: Record<ThemeKey, ThemeSpec> = { rhodes, talos };
export const THEME_LIST: ThemeSpec[] = [rhodes, talos];
export { rhodes, talos };
