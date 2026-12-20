import {
  type InfoSlot,
  parseResolution,
  RESOLUTIONS,
  type ThemeLayout,
  type ThemeSpec,
} from "../core/types";
import { bankedNotoPx } from "../fonts/bank";
import { frostDockResponsiveGeometry } from "../render/frost-dock-geometry";

/** FROST DOCK: cool, translucent cards for a Rhodes Island / PRTS boot console. */
const runtimeName = (style: "Bold" | "Regular", size: number): string =>
  `Noto Sans SC ${style} ${size} ${style} ${size}`;

const STATE = "#9CC5CA";
/** Responsive FROST DOCK layout for any canvas size (pure). */
export function layout(width: number, height: number): ThemeLayout {
  const g = frostDockResponsiveGeometry(width, height);
  // Geometry reserves space at the requested size; text uses the closest smaller banked face.
  const menuPx = bankedNotoPx("Bold", g.menuPx);
  const infoPx = bankedNotoPx("Regular", g.infoPx);
  const hotkeyPx = bankedNotoPx("Regular", g.hotkeyPx);
  const progressPx = bankedNotoPx("Regular", g.progressPx);
  const menuFont = runtimeName("Bold", menuPx);
  const infoFont = runtimeName("Regular", infoPx);
  const hotkeyFont = runtimeName("Regular", hotkeyPx);
  const stateNames: Array<[InfoSlot["variable"], number]> = [
    ["VTOY_MEM_DISK", 0],
    ["VTOY_ISO_RAW", 1],
    ["VTOY_GRUB2_MODE", 2],
    ["VTOY_WIMBOOT_MODE", 3],
    ["VTOY_ISO_UEFI_DRV", 4],
  ];
  const info: InfoSlot[] = [
    {
      variable: "VTOY_HOTKEY_TIP",
      left: g.hotkey.x,
      top: g.hotkey.top,
      color: "#C8E4E1",
    },
    ...stateNames.map(([variable, i]) => ({
      variable,
      left: g.stateSlots[i] ?? g.mx,
      top: g.statesTop,
      color: STATE,
    })),
  ];
  return {
    width,
    height,
    menu: {
      left: g.menuBox.x,
      top: g.menuBox.y,
      width: g.menuBox.w,
      height: g.menuBox.h,
      itemHeight: g.itemHeight,
      itemSpacing: g.itemSpacing,
      itemPadding: 0,
      fontPx: menuPx,
      itemColor: "#102A33",
      selectedItemColor: "#F8FEFF",
    },
    itemFont: menuFont,
    infoFont,
    infoFontPx: infoPx,
    hotkeyFont,
    hotkeyFontPx: hotkeyPx,
    progressFont: runtimeName("Regular", progressPx),
    info,
    progress: {
      left: g.progress.x,
      top: g.progress.y,
      width: g.progress.w,
      height: g.progress.h,
      textColor: "#FFD2B8",
      fill: "#0A7F98",
      track: "#0B2230",
      border: "#2F7284",
    },
    terminal: {
      left: g.terminal.x,
      top: g.terminal.y,
      width: g.terminal.w,
      height: g.terminal.h,
    },
    ventoy: {
      left: width <= 640 ? "70%" : "77%",
      top: "2%",
      color: "#A6CDD1",
    },
  };
}

const layouts: Record<string, ThemeLayout> = {};
for (const res of RESOLUTIONS) {
  const { width, height } = parseResolution(res);
  layouts[res] = layout(width, height);
}

export const rhodes: ThemeSpec = {
  key: "rhodes",
  slug: "rhodes-prts",
  title: "RHODES ISLAND // PRTS — FROST DOCK",
  subtitle: "罗德岛终端 · 冷白磁贴 / Frost Dock",
  tagline: "Quiet glass tiles in the long night.",
  palette: {
    ink: "#0A2231",
    slate: "#0B2230",
    bone: "#F8FCFF",
    muted: "#9CC5CA",
    primary: "#0BAED1",
    accent: "#FF6A2D",
    cool: "#45D3E6",
  },
  fonts: {
    display: "Noto Sans SC",
    displayWeight: 700,
    micro: "Rajdhani",
    microWeight: 600,
    menuFamily: "Noto Sans SC",
  },
  layouts,
  layoutFor: (width, height) => layout(width, height),
  archiveArt: {
    id: "amiya-in-a-myriad-of-universes",
    filename: "amiya-archive-a.png",
    sha256: "7c4a2ae3309c4b63186331e7f5f085eb902c0ab3ecf5cee7791e91c88bbecef3",
    bytes: 3188536,
    width: 1920,
    height: 1080,
    title: "于万千宇宙之中 — 阿米娅 / In A Myriad of Universes — Amiya",
    creator: "三目YYB",
    sourcePage: "https://ak.hypergryph.com/archive/dynamicCompile/7786",
    sourceUrl:
      "https://web.hycdn.cn/upload/image/20251223/a62fe63ecd62dfbc205d4b31f627d7cb.png",
    rights:
      "© HYPERGRYPH. Official illustration; private archive use only, not covered by MIT.",
  },
};
