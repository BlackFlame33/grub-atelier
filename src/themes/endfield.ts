import type { InfoSlot, ThemeLayout, ThemeSpec } from "../core/types";
import { signalFieldGeometry } from "../render/geometry";

/** SIGNAL FIELD: aluminium paper, graphite tiles and a signal-yellow action wedge. */
const runtimeName = (style: "Bold" | "Regular", size: number): string =>
  `Noto Sans SC ${style} ${size} ${style} ${size}`;

const STATE = "#3A4A40";
function layout(width: number, height: number): ThemeLayout {
  const g = signalFieldGeometry(width, height);
  const hd = height === 720;
  const menuPx = hd ? 20 : 30;
  const infoPx = hd ? 14 : 20;
  const hotkeyPx = hd ? 12 : 18;
  const menuFont = runtimeName("Bold", menuPx);
  const infoFont = runtimeName("Regular", infoPx);
  const hotkeyFont = runtimeName("Regular", hotkeyPx);
  const first = g.stateRows.left[0] ?? g.left;
  const second =
    g.stateRows.left[1] ?? first + Math.round((340 * height) / 1080);
  const [top0 = g.menuTop, top1 = top0, top2 = top0] = g.stateRows.tops;
  const stateNames: Array<[InfoSlot["variable"], number, number]> = [
    ["VTOY_MEM_DISK", first, top0],
    ["VTOY_ISO_RAW", first, top1],
    ["VTOY_GRUB2_MODE", first, top2],
    ["VTOY_WIMBOOT_MODE", second, top0],
    ["VTOY_ISO_UEFI_DRV", second, top1],
  ];
  const info: InfoSlot[] = [
    {
      variable: "VTOY_HOTKEY_TIP",
      left: g.hotkey.left,
      top: g.hotkey.top,
      color: "#25322C",
    },
    ...stateNames.map(([variable, left, top]) => ({
      variable,
      left,
      top,
      color: STATE,
    })),
  ];
  return {
    width,
    height,
    menu: {
      left: g.grubMenu.left,
      top: g.grubMenu.top,
      width: g.grubMenu.width,
      height: g.grubMenu.height,
      itemHeight: g.rowH,
      itemSpacing: g.rowGap,
      itemPadding: 0,
      fontPx: menuPx,
      itemColor: "#F2F2E4",
      selectedItemColor: "#101511",
    },
    itemFont: menuFont,
    infoFont,
    infoFontPx: infoPx,
    hotkeyFont,
    hotkeyFontPx: hotkeyPx,
    progressFont: infoFont,
    info,
    progress: {
      left: g.progress.left,
      top: g.progress.top,
      width: g.progress.width,
      height: g.progress.height,
      textColor: "#101511",
      fill: "#FFE900",
      track: "#C4CEC3",
      border: "#45554B",
    },
    terminal: {
      left: g.terminal.left,
      top: g.terminal.top,
      width: g.terminal.width,
      height: g.terminal.height,
    },
    ventoy: { left: "77%", top: "2%", color: "#C4D8D4" },
  };
}

export const endfield: ThemeSpec = {
  key: "endfield",
  slug: "endfield-signal",
  title: "ENDFIELD // SIGNAL FIELD",
  subtitle: "终末地协议终端 · 工业铝白 / Signal Field",
  tagline: "Read the field. Carry the signal.",
  palette: {
    ink: "#111815",
    slate: "#1B2527",
    bone: "#F2F2E4",
    muted: "#5F6D64",
    primary: "#FFE900",
    accent: "#FF7A3D",
    cool: "#1FB7AD",
  },
  fonts: {
    display: "Archivo Black",
    displayWeight: 400,
    micro: "Rajdhani",
    microWeight: 600,
    menuFamily: "Noto Sans SC",
  },
  layouts: { "1920x1080": layout(1920, 1080), "1280x720": layout(1280, 720) },
  archiveArt: {
    id: "perlica-field-record",
    filename: "perlica-official.png",
    sha256: "ff1b42ff3dda9cd679f1f2133ee7bca2e1b90fd94a07e5ad0b9649496af9a5b0",
    bytes: 732113,
    width: 1680,
    height: 1623,
    title: "佩丽卡 / Perlica — archive field record",
    sourcePage: "https://endfield.hypergryph.com/",
    sourceUrl:
      "https://web.hycdn.cn/endfield/official-v4/_next/static/media/perlica.6710bc97.png",
    rights:
      "© HYPERGRYPH / GRYPHLINE. Official illustration; private archive use only, not covered by MIT.",
  },
};
