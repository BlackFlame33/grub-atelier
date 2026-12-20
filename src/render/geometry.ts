/** Pixel geometry for the two v2 design systems. Authored at 1080p; native 720p rounds independently. */
export interface FrostDockGeometry {
  width: number;
  height: number;
  mx: number;
  colW: number;
  right: number;
  tileTop: number;
  tileH: number;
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
}
export function frostDockGeometry(
  width: number,
  height: number,
): FrostDockGeometry {
  const s = height / 1080;
  const r = Math.round;
  const mx = r(1180 * s),
    colW = r(664 * s);
  return {
    width,
    height,
    mx,
    colW,
    right: mx + colW,
    tileTop: r(62 * s),
    tileH: r(178 * s),
    menuTop: r(264 * s),
    itemHeight: r(74 * s),
    itemSpacing: r(24 * s),
    cardH: r(86 * s),
    border: r(6 * s),
    menuBox: { x: mx - 1, y: r(264 * s) - 1, w: colW + 2, h: r(480 * s) },
    progress: { x: mx, y: r(760 * s), w: colW, h: r(34 * s) },
    statesTop: r(802 * s),
    hotkey: { x: r(1188 * s), top: r(971 * s) },
    strip: { x: mx, y: r(959 * s), w: colW, h: r(58 * s) },
    scrollbarWidth: Math.max(6, r(10 * s)),
    stateSlots: [1180, 1292, 1465, 1598, 1758].map((v) => r(v * s)),
    terminal: { x: r(317 * s), y: r(81 * s), w: r(1286 * s), h: r(918 * s) },
    sliderHeight: Math.max(15, r(28 * s)),
    terminalBorder: r(20 * s),
  };
}
export interface SignalFieldGeometry {
  width: number;
  height: number;
  left: number;
  colW: number;
  tagTop: number;
  tagH: number;
  bigBaseline: number;
  subBaseline: number;
  menuTop: number;
  rowH: number;
  rowGap: number;
  footY: number;
  grubMenu: { left: number; top: number; width: number; height: number };
  progress: { left: number; top: number; width: number; height: number };
  terminal: { left: number; top: number; width: number; height: number };
  scrollbarWidth: number;
  stateRows: { left: number[]; tops: number[] };
  hotkey: { left: number; top: number };
  cardBorder: { left: number; right: number; top: number; bottom: number };
}
export function signalFieldGeometry(
  width: number,
  height: number,
): SignalFieldGeometry {
  const s = height / 1080;
  const r = Math.round;
  const left = r(80 * s),
    colW = r(766 * s);
  const menuTop = r(348 * s);
  return {
    width,
    height,
    left,
    colW,
    tagTop: r(60 * s),
    tagH: r(38 * s),
    bigBaseline: r(232 * s),
    subBaseline: r(305 * s),
    menuTop,
    rowH: r(86 * s),
    rowGap: r(12 * s),
    footY: r(1012 * s),
    grubMenu: {
      left: left - 1,
      top: menuTop - 1,
      width: colW + 2,
      height: r(484 * s),
    },
    progress: { left, top: r(844 * s), width: colW, height: r(28 * s) },
    terminal: { left, top: r(116 * s), width: r(1286 * s), height: r(840 * s) },
    scrollbarWidth: Math.max(6, r(10 * s)),
    stateRows: {
      left: [104, 444].map((v) => r(v * s)),
      tops: [878, 912, 946].map((v) => r(v * s)),
    },
    hotkey: { left: r(104 * s), top: r(988 * s) },
    cardBorder: {
      left: r(42 * s),
      right: r(30 * s),
      top: Math.max(1, r(s)),
      bottom: Math.max(1, r(s)),
    },
  };
}
