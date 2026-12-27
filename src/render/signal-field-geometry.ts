/**
 * SIGNAL FIELD responsive plan.
 *
 * One deterministic geometry source for the Endfield renderer and its runtime
 * ThemeLayout. The 1920x1080 reference values are reproduced exactly; other
 * aspect ratios get their own composition instead of a stretched 1080p film:
 *   - compact (4:3, 3:2): narrower carbon stage, wider paper column, rail shrinks
 *   - wide / ultra (>= 21:9): wider paper column, larger type, taller menu rows
 *   - in-between (16:10, 16:9): height-scaled reference grid
 * Font sizes are integer pixels for grub-mkfont / PF2 runtime names.
 */

const r = (x: number): number => Math.round(x);
const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export interface SignalFieldTagPlan {
  x: number;
  y: number;
  w: number;
  h: number;
  markX: number;
  markY: number;
  markSize: number;
  textX: number;
  textY: number;
  fontPx: number;
  spacing: number;
}
export interface SignalFieldSubPlan {
  x: number;
  y: number;
  fontPx: number;
  spacing: number;
  barX: number;
  barY: number;
  barW: number;
  barH: number;
  protoX: number;
  protoY: number;
  protoFontPx: number;
  protoSpacing: number;
  terminalX: number;
}
export interface SignalFieldChipPlan {
  x: number;
  y: number;
  w: number;
  h: number;
  chamfer: number;
  markX: number;
  markY: number;
  markW: number;
  markH: number;
  textX: number;
  textY: number;
  fontPx: number;
  spacing: number;
}
export interface SignalFieldRecordPlan {
  rightX: number;
  y: number;
  fontPx: number;
  spacing: number;
  lineX1: number;
  lineX2: number;
  lineY: number;
  squareX: number;
  squareY: number;
  squareSize: number;
}
export interface SignalFieldPlatePlan {
  noX: number;
  noY: number;
  noFontPx: number;
  labelX: number;
  labelY: number;
  labelFontPx: number;
  labelSpacing: number;
}

export interface SignalFieldPlan {
  width: number;
  height: number;
  s: number;
  aspect: number;
  narrow: number;
  ultra: number;
  kx: number;
  left: number;
  colW: number;
  fonts: { menu: number; info: number; hotkey: number };
  menu: {
    left: number;
    top: number;
    width: number;
    height: number;
    itemHeight: number;
    itemSpacing: number;
  };
  progress: { left: number; top: number; width: number; height: number };
  stateRows: { lefts: [number, number]; tops: [number, number, number] };
  hotkey: { left: number; top: number };
  terminal: { left: number; top: number; width: number; height: number };
  terminalBorder: number;
  cardBorder: { left: number; right: number; top: number; bottom: number };
  scrollbarWidth: number;
  boundary: { top: number; bottom: number; keyway: number };
  emblem: { cx: number; cy: number; radius: number; ring: number };
  archiveRing: { cx: number; cy: number; radius: number };
  tag: SignalFieldTagPlan;
  title: { x: number; y: number; fontPx: number; spacing: number };
  sub: SignalFieldSubPlan;
  hotkeySquare: { x: number; y: number; size: number };
  chip: SignalFieldChipPlan;
  record: SignalFieldRecordPlan;
  plate: SignalFieldPlatePlan;
}

/** X coordinate of the slanted paper/stage boundary at a given row. */
export function signalFieldBoundaryX(
  plan: Pick<SignalFieldPlan, "height" | "boundary">,
  y: number,
): number {
  const { top, bottom } = plan.boundary;
  return top - (top - bottom) * (y / plan.height);
}

export function signalFieldPlan(
  width: number,
  height: number,
): SignalFieldPlan {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width < 1 ||
    height < 1
  ) {
    throw new Error(
      `Signal Field geometry needs a positive canvas, got ${width}x${height}`,
    );
  }
  const s = height / 1080;
  const aspect = width / height;
  // 0 at 16:10 or wider, 1 at 4:3 and narrower.
  const narrow = clamp01((1.6 - aspect) / (1.6 - 4 / 3));
  // 0 up to 16:9, 1 at 21:9 and wider.
  const ultra = clamp01((aspect - 1.78) / (2.37 - 1.78));
  const kx = 1 + 0.33 * ultra;

  // ---- Fonts: integer px, floored so small screens stay legible. ----
  const menuPx = Math.max(15, r(30 * s * kx));
  const infoPx = Math.max(14, r(20 * s * kx));
  // At 640x480 the paper narrows to about 410 px beside the stage. The English
  // Ventoy hotkey string measures 427 px at 12 px, so this smallest tier uses
  // a dedicated 9 px Noto face (319 px measured) to stay inside the paper.
  const hotkeyPx = height <= 480 ? 9 : Math.max(12, r(18 * s * kx));

  // ---- Paper column ----
  const left = r(s * (80 + 20 * ultra + narrow * (0.07 * aspect * 1080 - 80)));
  const colW = r(s * lerp(766, 0.56 * aspect * 1080, narrow) * kx);

  // ---- Vertical rhythm ----
  const tagY = r(s * lerp(60, 36, ultra));
  const tagH = r(38 * s * kx);
  const titleY = r(s * lerp(232, 240, ultra));
  const subY = r(s * lerp(305, 330, ultra));
  const menuTop = r(s * lerp(348, 364, ultra));
  const rowH = r(s * lerp(86, 84, ultra));
  const rowGap = r(s * lerp(12, 10, ultra));
  const menuH = r(484 * s);
  const progressTop = r(s * lerp(844, 840, ultra));
  const progressH = r(28 * s * kx);
  const stateTop0 = r(s * lerp(878, 884, ultra));
  const stateStep = Math.max(
    r(s * lerp(34, 36, ultra)),
    Math.ceil(hotkeyPx * 1.45),
  );
  const stateTops: [number, number, number] = [
    stateTop0,
    stateTop0 + stateStep,
    stateTop0 + stateStep * 2,
  ];
  const stateLeft0 = left + r(24 * s * kx);
  const stateLeft1 = left + r(364 * s * kx);
  const hotkeyTop = Math.max(
    r(s * lerp(988, 992, ultra)),
    stateTops[2] + Math.ceil(hotkeyPx * 1.55),
  );

  // ---- Slanted paper / stage boundary ----
  const bTop = r(width * lerp(0.6052083333, 0.7, narrow));
  const bBottom = r(width * lerp(0.5, 0.64, narrow));
  const keyway = Math.max(8, r(18 * s));
  const boundary = { top: bTop, bottom: bBottom, keyway };
  const bx = (y: number): number => bTop - (bTop - bBottom) * (y / height);

  // ---- Open emblem: centred in the usable stage at mid height. ----
  const emblemCy = r(505 * s);
  const stageSpan = width - (bx(emblemCy) + keyway);
  const ring = Math.min(r(0.4375 * stageSpan), r(emblemCy - 28 * s));
  const emblemCx = r((bx(emblemCy) + keyway + width) / 2 - 0.0105 * stageSpan);
  const emblemRadius = r((ring * 320) / 365);
  const emblem = { cx: emblemCx, cy: emblemCy, radius: emblemRadius, ring };
  const archiveRing = {
    cx: emblemCx - r(0.463 * ring),
    cy: emblemCy - r(10 * s),
    radius: r(ring * 1.074),
  };

  // ---- Masthead ----
  const u = (v: number): number => r(v * s * kx);
  const tag: SignalFieldTagPlan = {
    x: left - u(4),
    y: tagY,
    w: u(505),
    h: tagH,
    markX: left - u(4) + u(18),
    markY: tagY + u(14),
    markSize: Math.max(3, u(10)),
    textX: left - u(4) + u(40),
    textY: tagY + u(27),
    fontPx: 16.5 * s * kx,
    spacing: 2.25 * s * kx,
  };
  const title = {
    x: left - u(7),
    y: titleY,
    fontPx: 154 * s * kx,
    spacing: -3 * s * kx,
  };
  const subX = left + u(2);
  const sub: SignalFieldSubPlan = {
    x: subX,
    y: subY,
    fontPx: 58 * s * kx,
    spacing: 1.4 * s * kx,
    barX: subX + u(285),
    barY: subY - u(30),
    barW: Math.max(2, u(7)),
    barH: u(31),
    protoX: left + u(314),
    protoY: subY - u(4),
    protoFontPx: 34 * s * kx,
    protoSpacing: 3 * s * kx,
    // Leave a clear optical pause after PROTOCOL. Rajdhani had narrower caps;
    // Saira Wide needs ~30 px more room before TERMINAL at the 1080p reference.
    terminalX: left + u(556),
  };
  const hotkeySquare = { x: left + u(2), y: hotkeyTop + u(14), size: u(9) };

  // ---- Stage chip / footer record / plate number ----
  const chipX = bTop + u(44);
  const chipY = r(52 * s);
  const chip: SignalFieldChipPlan = {
    x: chipX,
    y: chipY,
    w: u(326),
    h: r(30 * s * kx),
    chamfer: u(10),
    markX: chipX + u(17),
    markY: chipY + u(8),
    markW: Math.max(1, u(4)),
    markH: u(14),
    textX: chipX + u(31),
    textY: chipY + r(20.2 * s * kx),
    fontPx: 13.5 * s * kx,
    spacing: 1.6 * s * kx,
  };
  const rightAnchor = width - u(44);
  const record: SignalFieldRecordPlan = {
    rightX: rightAnchor,
    y: r(987 * s),
    fontPx: 12.5 * s * kx,
    spacing: 1.7 * s * kx,
    lineX1: rightAnchor - u(290),
    lineX2: rightAnchor,
    lineY: r(1004 * s),
    squareX: rightAnchor - u(298),
    squareY: r(1000 * s),
    squareSize: u(7),
  };
  const plate: SignalFieldPlatePlan = {
    noX: rightAnchor,
    noY: r(1052 * s),
    noFontPx: 46 * s * kx,
    labelX: rightAnchor - u(74),
    labelY: r(1050 * s),
    labelFontPx: 20 * s * kx,
    labelSpacing: 1 * s * kx,
  };

  return {
    width,
    height,
    s,
    aspect,
    narrow,
    ultra,
    kx,
    left,
    colW,
    fonts: { menu: menuPx, info: infoPx, hotkey: hotkeyPx },
    menu: {
      left: left - 1,
      top: menuTop - 1,
      width: colW + 2,
      height: menuH,
      itemHeight: rowH,
      itemSpacing: rowGap,
    },
    progress: { left, top: progressTop, width: colW, height: progressH },
    stateRows: { lefts: [stateLeft0, stateLeft1], tops: stateTops },
    hotkey: { left: stateLeft0, top: hotkeyTop },
    terminal: { left, top: r(116 * s), width: r(1286 * s), height: r(840 * s) },
    terminalBorder: Math.max(1, r(30 * s)),
    cardBorder: {
      left: r(42 * s),
      right: r(30 * s),
      top: Math.max(1, r(s)),
      bottom: Math.max(1, r(s)),
    },
    scrollbarWidth: Math.max(6, r(10 * s)),
    boundary,
    emblem,
    archiveRing,
    tag,
    title,
    sub,
    hotkeySquare,
    chip,
    record,
    plate,
  };
}
