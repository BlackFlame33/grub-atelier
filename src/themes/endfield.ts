import type { InfoSlot, ThemeLayout, ThemeSpec } from "../core/types";
import { parseResolution, RESOLUTIONS } from "../core/types";
import { bankedNotoPx } from "../fonts/bank";
import { signalFieldPlan } from "../render/signal-field-geometry";

/** SIGNAL FIELD: concrete paper, neutral charcoal field and one signal-yellow action. */
const runtimeName = (style: "Bold" | "Regular", size: number): string =>
  `Noto Sans SC ${style} ${size} ${style} ${size}`;

const STATE = "#5E5E5E";

/**
 * Pure, deterministic layout for any canvas accepted by the resolution parser.
 * The responsive plan in signal-field-geometry owns every coordinate and font
 * size (integer px), so background artwork, slices and GRUB geometry stay aligned.
 */
export function layout(width: number, height: number): ThemeLayout {
  const p = signalFieldPlan(width, height);
  // The plan reserves space at the requested size; text uses the closest smaller banked face.
  const menuPx = bankedNotoPx("Bold", p.fonts.menu);
  const infoPx = bankedNotoPx("Regular", p.fonts.info);
  const hotkeyPx = bankedNotoPx("Regular", p.fonts.hotkey);
  const menuFont = runtimeName("Bold", menuPx);
  const infoFont = runtimeName("Regular", infoPx);
  const hotkeyFont = runtimeName("Regular", hotkeyPx);
  const [first, second] = p.stateRows.lefts;
  const [top0, top1, top2] = p.stateRows.tops;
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
      left: p.hotkey.left,
      top: p.hotkey.top,
      color: "#292929",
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
      left: p.menu.left,
      top: p.menu.top,
      width: p.menu.width,
      height: p.menu.height,
      itemHeight: p.menu.itemHeight,
      itemSpacing: p.menu.itemSpacing,
      itemPadding: 0,
      fontPx: menuPx,
      itemColor: "#292929",
      selectedItemColor: "#191919",
    },
    itemFont: menuFont,
    infoFont,
    infoFontPx: infoPx,
    hotkeyFont,
    hotkeyFontPx: hotkeyPx,
    progressFont: infoFont,
    info,
    progress: {
      left: p.progress.left,
      top: p.progress.top,
      width: p.progress.width,
      height: p.progress.height,
      textColor: "#191919",
      fill: "#F2E200",
      track: "#D9D9D9",
      border: "#5E5E5E",
    },
    terminal: {
      left: p.terminal.left,
      top: p.terminal.top,
      width: p.terminal.width,
      height: p.terminal.height,
    },
    ventoy: {
      left: width <= 640 ? "70%" : "77%",
      top: "2%",
      color: "#D9D9D9",
    },
  };
}

export const endfield: ThemeSpec = {
  key: "endfield",
  slug: "endfield-signal",
  title: "ENDFIELD // SIGNAL FIELD",
  subtitle: "终末地协议终端 · 日光混凝土 / Signal Field",
  tagline: "Read the field. Carry the signal.",
  palette: {
    ink: "#191919",
    slate: "#171717",
    bone: "#F2F2F2",
    muted: "#5E5E5E",
    primary: "#F2E200",
    accent: "#D9C700",
    cool: "#CFCFCF",
  },
  fonts: {
    display: "Saira",
    displayWeight: 800,
    micro: "Saira",
    microWeight: 600,
    menuFamily: "Noto Sans SC",
  },
  layouts: Object.fromEntries(
    RESOLUTIONS.map((name) => {
      const { width, height } = parseResolution(name);
      return [name, layout(width, height)];
    }),
  ) as Record<string, ThemeLayout>,
  layoutFor: (width, height) => layout(width, height),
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
