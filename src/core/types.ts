/** Core vocabulary shared by the atelier, the GRUB emitter and the installer. */
export type ThemeKey = "rhodes" | "endfield";
export type Edition = "open" | "archive" | "custom";
export type VentoyVariable =
  | "VTOY_HOTKEY_TIP"
  | "VTOY_MEM_DISK"
  | "VTOY_ISO_RAW"
  | "VTOY_GRUB2_MODE"
  | "VTOY_WIMBOOT_MODE"
  | "VTOY_ISO_UEFI_DRV";

export interface Rgb {
  hex: string;
  r: number;
  g: number;
  b: number;
}
export interface Palette {
  /** Deepest field colour. */ ink: string;
  /** Raised panel colour. */ slate: string;
  /** Primary type colour. */ bone: string;
  /** Secondary, quieter type colour. */ muted: string;
  /** Primary luminous accent. */ primary: string;
  /** Secondary warm accent, used sparingly. */ accent: string;
  /** Supporting cool accent. */ cool: string;
}

export interface MenuGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
  itemHeight: number;
  itemSpacing: number;
  itemPadding: number;
  fontPx: number;
  itemColor: string;
  selectedItemColor: string;
}

export interface InfoSlot {
  variable: VentoyVariable;
  left: number;
  top: number;
  color: string;
}
export interface BoxGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
}
export interface VentoyChrome {
  left: string;
  top: string;
  color: string;
}

export interface ThemeLayout {
  width: number;
  height: number;
  menu: MenuGeometry;
  /** Runtime font names as GRUB reports them inside the PF2 files (style suffix included). */
  itemFont: string;
  /** Terminal/message face. */
  infoFont: string;
  infoFontPx: number;
  /** Labels and the small runtime-hint face: Ventoy expands @VTOY_HOTKEY_TIP@ to one long line. */
  hotkeyFont: string;
  hotkeyFontPx: number;
  /** Countdown face; may differ from the terminal face (FROST DOCK uses Regular 18). */
  progressFont: string;
  info: InfoSlot[];
  progress: BoxGeometry & {
    textColor: string;
    fill: string;
    track: string;
    border: string;
  };
  terminal: BoxGeometry;
  ventoy: VentoyChrome;
}

export interface FontRequirement {
  name: string;
  family: string;
  sizePx: number;
  cjk: boolean;
  slug: string;
}

export interface ArchiveArtRequirement {
  id: string;
  filename: string;
  sha256: string;
  bytes: number;
  width: number;
  height: number;
  title: string;
  creator?: string;
  sourcePage: string;
  sourceUrl: string;
  rights: string;
}

export interface ThemeSpec {
  key: ThemeKey;
  slug: string;
  title: string;
  subtitle: string;
  tagline: string;
  palette: Palette;
  fonts: {
    display: string;
    displayWeight: number;
    micro: string;
    microWeight: number;
    menuFamily: string;
  };
  layouts: Record<"1920x1080" | "1280x720", ThemeLayout>;
  archiveArt: ArchiveArtRequirement;
}

export interface BuildOptions {
  edition: Edition;
  resolutions?: ResolutionName[];
  outDir?: string;
  skipFonts?: boolean;
}
export type ResolutionName = "1920x1080" | "1280x720";
export const RESOLUTIONS: ResolutionName[] = ["1920x1080", "1280x720"];
export function parseResolution(name: string): {
  width: number;
  height: number;
} {
  const match = /^(\d+)x(\d+)$/.exec(name);
  if (!match) throw new Error(`Invalid resolution: ${name}`);
  return { width: Number(match[1]), height: Number(match[2]) };
}
