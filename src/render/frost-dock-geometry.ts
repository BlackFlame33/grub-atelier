/**
 * Responsive geometry for the FROST DOCK theme (Rhodes / PRTS).
 *
 * The accepted 1920x1080 and 1280x720 layouts stay on the original pixel grid.
 * Every other resolution derives its column from the aspect ratio and its
 * vertical rhythm from height, so all 15 catalog resolutions are rendered
 * natively (vector open art, nine-sliced raster tiles) rather than stretched.
 *
 *   baseline    the two originally authored grids (untouched numbers)
 *   standard    16:9 family, 16:10 and other mid-aspect canvases
 *   compact     aspect < 1.5 (4:3, 3:2, 16:10 tablets) - column hugs the right,
 *               open art is re-centred in the bay left of the column
 *   ultra       aspect > 2.2 - wider column, enlarged artwork fills the bay
 *   small       compact and height < 680 (640x480, 800x600) - compact type scale
 */

export type FrostDockProfile =
  "baseline" | "standard" | "compact" | "ultra" | "small";

export interface FrostDockResponsiveGeometry {
  width: number;
  height: number;
  s: number;
  profile: FrostDockProfile;
  mx: number;
  colW: number;
  right: number;
  tileTop: number;
  tileH: number;
  /** Type/chrome scale of the title tile; equals s on every non-small profile. */
  titleK: number;
  menuTop: number;
  itemHeight: number;
  itemSpacing: number;
  cardH: number;
  border: number;
  menuBox: { x: number; y: number; w: number; h: number };
  progress: { x: number; y: number; w: number; h: number };
  statesTop: number;
  hotkey: { x: number; top: number };
  strip: { x: number; y: number; w: number; h: number };
  scrollbarWidth: number;
  stateSlots: number[];
  terminal: { x: number; y: number; w: number; h: number };
  sliderHeight: number;
  terminalBorder: number;
  /** Pixel sizes handed to the GRUB font objects (never fractional). */
  menuPx: number;
  infoPx: number;
  hotkeyPx: number;
  progressPx: number;
  /** Placement of the (already scaled) illustration bitmap inside the canvas. */
  art: { x: number; y: number; w: number; h: number };
  fade0: number;
  fade1: number;
  /** Decorative orbit mark; null on the small profile (simplified chrome). */
  markY: number | null;
}

/** Ink widths measured from the accepted 1080p GRUB capture (font 18px). */
const STATE_INK_18 = [84, 147, 108, 135, 62];
/** GRUB-rendered width of the six hotkey groups per font pixel (1080p: 668px @ 18px). */
const HOTKEY_PX_WIDTH = 37.2;
const r = Math.round;
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

function baseline(width: number, height: number): FrostDockResponsiveGeometry {
  const s = height / 1080;
  const mx = r(1180 * s);
  const colW = r(664 * s);
  const menuTop = r(264 * s);
  return {
    width,
    height,
    s,
    profile: "baseline",
    mx,
    colW,
    right: mx + colW,
    tileTop: r(62 * s),
    tileH: r(178 * s),
    titleK: s,
    menuTop,
    itemHeight: r(74 * s),
    itemSpacing: r(24 * s),
    cardH: r(86 * s),
    border: r(6 * s),
    menuBox: { x: mx - 1, y: menuTop - 1, w: colW + 2, h: r(480 * s) },
    progress: { x: mx, y: r(760 * s), w: colW, h: r(34 * s) },
    statesTop: r(802 * s),
    hotkey: { x: r(1188 * s), top: r(971 * s) },
    strip: { x: mx, y: r(959 * s), w: colW, h: r(58 * s) },
    scrollbarWidth: Math.max(6, r(10 * s)),
    stateSlots: [1180, 1292, 1465, 1598, 1758].map((v) => r(v * s)),
    terminal: { x: r(317 * s), y: r(81 * s), w: r(1286 * s), h: r(918 * s) },
    sliderHeight: Math.max(15, r(28 * s)),
    terminalBorder: r(20 * s),
    menuPx: height === 720 ? 20 : 30,
    infoPx: height === 720 ? 14 : 20,
    hotkeyPx: height === 720 ? 12 : 18,
    progressPx: height === 720 ? 14 : 18,
    art: { x: 0, y: 0, w: r(1280 * s), h: height },
    fade0: r(860 * s),
    fade1: r(1190 * s),
    markY: menuTop + 5 * (r(74 * s) + r(24 * s)) + 140 * s,
  };
}

export function frostDockResponsiveGeometry(
  width: number,
  height: number,
): FrostDockResponsiveGeometry {
  if (
    (width === 1920 && height === 1080) ||
    (width === 1280 && height === 720)
  ) {
    return baseline(width, height);
  }

  const s = height / 1080;
  const ratio = width / height;
  const small = ratio < 1.5 && height < 680;
  const ultra = ratio > 2.2;
  const compact = ratio < 1.5 && !small;
  const near169 = Math.abs(ratio - 16 / 9) < 0.02;
  const profile: FrostDockProfile = small
    ? "small"
    : ultra
      ? "ultra"
      : compact
        ? "compact"
        : "standard";

  const colW = ultra
    ? r(720 * s)
    : small
      ? Math.min(520, r(width * 0.73))
      : r(664 * s);
  const mx = small
    ? width - Math.max(8, r(width * 0.035)) - colW
    : ultra
      ? width - r(92 * s) - colW
      : compact
        ? width - r(width * 0.035) - colW
        : near169
          ? r(1180 * s)
          : width - r(76 * s) - colW;
  const right = mx + colW;

  // Type scale: non-small profiles follow height; the small tier boosts the
  // title and lifts body sizes to a readable floor.
  const titleK = small ? s * 1.12 : s;
  const menuPx = small ? r(20 + (height - 480) / 30) : r(30 * s);
  const infoPx = small ? Math.max(r(20 * s * 1.35), 12) : r(20 * s);
  const progressPx = small ? Math.max(12, r(18 * s * 1.35)) : r(18 * s);
  const hotkeyLimit = small ? 18 : Math.floor(18 * s);
  const hotkeyX = mx + r(8 * s);
  const hotkeyPx = clamp(
    Math.floor((colW - (hotkeyX - mx) - 4) / HOTKEY_PX_WIDTH),
    10,
    hotkeyLimit,
  );

  let tileTop: number;
  let tileH: number;
  let menuTop: number;
  let itemHeight: number;
  let itemSpacing: number;
  let border: number;
  let cardH: number;
  let boxH: number;
  let progress: { x: number; y: number; w: number; h: number };
  let statesTop: number;
  let strip: { x: number; y: number; w: number; h: number };
  let hotkeyTop: number;
  let terminal: { x: number; y: number; w: number; h: number };

  if (small) {
    // Leave room for Ventoy's fixed 2%-from-top runtime banner above the tile.
    tileTop = Math.max(r(height * 0.025), r(height * 0.055));
    tileH = r(178 * titleK);
    menuTop = tileTop + tileH + r(height * 0.02);
    itemHeight = r(menuPx * 2.1);
    itemSpacing = r(menuPx * 0.4);
    border = r(menuPx * 0.2);
    cardH = itemHeight + 2 * border;
    boxH = 5 * itemHeight + 4 * itemSpacing + 2 * border;
    const menuBottom = menuTop - 1 + boxH;
    progress = {
      x: mx,
      y: menuBottom + r(height * 0.0125),
      w: colW,
      h: r(34 * titleK),
    };
    statesTop = progress.y + progress.h + r(height * 0.0125);
    const stripH = r(58 * titleK);
    strip = {
      x: mx,
      y: height - r(height * 0.03) - stripH,
      w: colW,
      h: stripH,
    };
    hotkeyTop = strip.y + r(stripH * 0.207);
    terminal = {
      x: r(317 * s),
      y: r(81 * s),
      w: Math.min(r(1286 * s), right - r(317 * s)),
      h: Math.min(r(918 * s), height - r(81 * s) - r(height * 0.03)),
    };
  } else {
    tileTop = r(62 * s);
    tileH = r(178 * s);
    menuTop = r(264 * s);
    itemHeight = r(74 * s);
    itemSpacing = r(24 * s);
    border = r(6 * s);
    cardH = r(86 * s);
    boxH = r(480 * s);
    progress = { x: mx, y: r(760 * s), w: colW, h: r(34 * s) };
    statesTop = r(802 * s);
    strip = { x: mx, y: r(959 * s), w: colW, h: r(58 * s) };
    hotkeyTop = r(971 * s);
    terminal = {
      x: r(317 * s),
      y: r(81 * s),
      w: Math.min(r(1286 * s), right - r(317 * s)),
      h: Math.min(r(918 * s), height - r(81 * s) - r(10 * s)),
    };
  }

  // State legend slots follow the measured ink widths at the chosen hotkey
  // size; the baseline keeps its original fixed slots above.
  const gap = r(26 * s);
  const stateSlots: number[] = [mx];
  for (let i = 0; i < STATE_INK_18.length - 1; i++) {
    const wInk = Math.round((STATE_INK_18[i]! * hotkeyPx) / 18);
    stateSlots.push(r(stateSlots[i]! + wInk + gap));
  }

  // Illustration placement.
  let art: { x: number; y: number; w: number; h: number };
  let fade0: number;
  let fade1: number;
  if (ultra) {
    // Fill the newly available horizontal bay: enlarge the artwork by height,
    // pin it to the left edge and melt it out before the menu column.
    const artH = r(1.13 * height);
    const artW = r((1280 * artH) / 1080);
    const artX = r(width * 0.033);
    const artY = r((height - artH) * 0.46);
    art = { x: artX, y: artY, w: artW, h: artH };
    fade0 = artX + artW - r(480 * s);
    fade1 = artX + artW - r(40 * s);
  } else {
    // Centre the 1280x1080 illustration in the bay left of the column. On
    // 16:9 this is a no-op; on narrower canvases it dodges the menu and title.
    const aw = r(1280 * s);
    const dx = r(mx / 2 - 590 * s) || 0;
    art = { x: dx, y: 0, w: aw, h: height };
    const artRight = dx + aw;
    fade1 = Math.min(r(1190 * s), artRight);
    fade0 = fade1 - r(330 * s);
  }

  return {
    width,
    height,
    s,
    profile,
    mx,
    colW,
    right,
    tileTop,
    tileH,
    titleK,
    menuTop,
    itemHeight,
    itemSpacing,
    cardH,
    border,
    menuBox: { x: mx - 1, y: menuTop - 1, w: colW + 2, h: boxH },
    progress,
    statesTop,
    hotkey: { x: hotkeyX, top: hotkeyTop },
    strip,
    scrollbarWidth: Math.max(6, r(10 * s)),
    stateSlots,
    terminal,
    sliderHeight: Math.max(15, r(28 * s)),
    terminalBorder: r(20 * s),
    menuPx,
    infoPx,
    hotkeyPx,
    progressPx,
    art,
    fade0,
    fade1,
    markY: small ? null : r(menuTop + 5 * (itemHeight + itemSpacing) + 140 * s),
  };
}
