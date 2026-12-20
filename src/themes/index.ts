import type { ThemeKey, ThemeSpec } from "../core/types";
import { endfield } from "./endfield";
import { rhodes } from "./rhodes";
export const THEMES: Record<ThemeKey, ThemeSpec> = { rhodes, endfield };
export const THEME_LIST: ThemeSpec[] = [rhodes, endfield];
export { endfield, rhodes };
