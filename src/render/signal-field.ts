import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Edition, ThemeLayout, ThemeSpec } from "../core/types";
import type { CustomArtwork } from "./custom-art";
import {
  type SignalFieldPlan,
  signalFieldBoundaryX,
  signalFieldPlan,
} from "./signal-field-geometry";
import { rasterize } from "./svg";
import type { RenderedTheme } from "./types";

const ROOT = path.resolve(import.meta.dirname, "../..");
const n = (x: number): number => Number(x.toFixed(2));
const esc = (v: string): string =>
  v
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
interface TextOpts {
  family?: string;
  weight?: number;
  spacing?: number;
  anchor?: string;
  opacity?: number;
}
const T = (
  x: number,
  y: number,
  s: string,
  fs: number,
  fill: string,
  o: TextOpts = {},
): string =>
  '<text x="' +
  n(x) +
  '" y="' +
  n(y) +
  '" font-family="' +
  esc(o.family ?? "Noto Sans SC") +
  '" font-size="' +
  n(fs) +
  '" font-weight="' +
  (o.weight ?? 400) +
  '" fill="' +
  fill +
  '"' +
  (o.spacing !== undefined ? ` letter-spacing="${n(o.spacing)}"` : "") +
  (o.anchor ? ` text-anchor="${o.anchor}"` : "") +
  (o.opacity !== undefined ? ` opacity="${n(o.opacity)}"` : "") +
  ">" +
  esc(s) +
  "</text>";
const R = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  o: { opacity?: number; rx?: number; stroke?: string; sw?: number } = {},
): string =>
  '<rect x="' +
  n(x) +
  '" y="' +
  n(y) +
  '" width="' +
  n(w) +
  '" height="' +
  n(h) +
  '" fill="' +
  fill +
  '"' +
  (o.opacity !== undefined ? ` opacity="${n(o.opacity)}"` : "") +
  (o.rx ? ` rx="${n(o.rx)}"` : "") +
  (o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : "") +
  "/>";
const LINE = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string,
  sw = 1,
  op = 1,
  extra = "",
): string =>
  '<line x1="' +
  n(x1) +
  '" y1="' +
  n(y1) +
  '" x2="' +
  n(x2) +
  '" y2="' +
  n(y2) +
  '" stroke="' +
  stroke +
  '" stroke-width="' +
  n(sw) +
  '" opacity="' +
  n(op) +
  '" ' +
  extra +
  "/>";
const C = (
  cx: number,
  cy: number,
  r: number,
  fill: string,
  extra = "",
): string =>
  '<circle cx="' +
  n(cx) +
  '" cy="' +
  n(cy) +
  '" r="' +
  n(r) +
  '" fill="' +
  fill +
  '" ' +
  extra +
  "/>";
const P = (pts: Array<[number, number]>): string =>
  pts.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");
const svgAt = (w: number, h: number, defs: string, body: string): string =>
  '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' +
  w +
  '" height="' +
  h +
  '" viewBox="0 0 ' +
  w +
  " " +
  h +
  '"><defs>' +
  defs +
  "</defs>" +
  body +
  "</svg>";
const polar = (
  cx: number,
  cy: number,
  r: number,
  deg: number,
): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};
const arcPath = (
  cx: number,
  cy: number,
  r: number,
  a0: number,
  a1: number,
): string => {
  const [x0, y0] = polar(cx, cy, r, a0),
    [x1, y1] = polar(cx, cy, r, a1);
  return (
    "M " +
    n(x0) +
    " " +
    n(y0) +
    " A " +
    r +
    " " +
    r +
    " 0 " +
    (Math.abs(a1 - a0) > 180 ? 1 : 0) +
    " 1 " +
    n(x1) +
    " " +
    n(y1)
  );
};

interface Halo {
  dx: number;
  dy: number;
  rx: number;
  ry: number;
  color: string;
  a: number;
}
interface Stage {
  colors: [string, string, string];
  halos: Halo[];
}
// Halo offsets are authored around the reference emblem centre (1494, 505) with
// a 320 px disc; the renderer scales them by the responsive disc radius.
const STAGE: Record<"open" | "archive", Stage> = {
  open: {
    colors: ["#101D1D", "#15302E", "#091214"],
    halos: [
      { dx: 6, dy: 5, rx: 500, ry: 470, color: "#FFE35F", a: 0.17 },
      { dx: -4, dy: 45, rx: 440, ry: 420, color: "#26D8C4", a: 0.24 },
      { dx: 26, dy: -105, rx: 290, ry: 280, color: "#FFF2BD", a: 0.11 },
    ],
  },
  archive: {
    colors: ["#10191B", "#172D2E", "#091113"],
    halos: [
      { dx: 6, dy: -5, rx: 500, ry: 460, color: "#FFE35F", a: 0.17 },
      { dx: -14, dy: 75, rx: 430, ry: 380, color: "#37CBE0", a: 0.25 },
      { dx: 46, dy: -155, rx: 260, ry: 280, color: "#FFF0C7", a: 0.16 },
    ],
  },
};

// Original Open Edition science emblem. It is vector artwork, not a game asset or logo trace.
function openEmblem(cx: number, cy: number, radius: number): string {
  const p = {
    ink: "#111815",
    bone: "#F3F4E4",
    primary: "#FFDE16",
    accent: "#FF7A3D",
  };
  let b = '<g clip-path="url(#discClip)">';
  b +=
    '<rect x="' +
    (cx - radius) +
    '" y="' +
    (cy - radius) +
    '" width="' +
    radius * 2 +
    '" height="' +
    radius * 2 +
    '" fill="url(#dialLines)"/>';
  b += C(
    cx + 16,
    cy - 28,
    radius * 0.72,
    "none",
    'stroke="' +
      p.ink +
      '" stroke-opacity="0.25" stroke-width="1.6" transform="rotate(-24 ' +
      cx +
      " " +
      cy +
      ')" stroke-dasharray="4 13"',
  );
  b +=
    '<ellipse cx="' +
    (cx + 16) +
    '" cy="' +
    (cy - 28) +
    '" rx="258" ry="102" fill="none" stroke="' +
    p.bone +
    '" stroke-opacity="0.34" stroke-width="1.5" transform="rotate(-26 ' +
    cx +
    " " +
    cy +
    ')"/>';
  b +=
    '<ellipse cx="' +
    (cx + 16) +
    '" cy="' +
    (cy - 28) +
    '" rx="290" ry="138" fill="none" stroke="' +
    p.ink +
    '" stroke-opacity="0.22" stroke-width="1.3" transform="rotate(28 ' +
    cx +
    " " +
    cy +
    ')"/>';
  b +=
    C(cx + 174, cy - 133, 34, p.accent) +
    C(
      cx + 174,
      cy - 133,
      34,
      "none",
      `stroke="${p.bone}" stroke-opacity="0.45" stroke-width="1.2"`,
    );
  b +=
    '<ellipse cx="' +
    (cx + 174) +
    '" cy="' +
    (cy - 133) +
    '" rx="61" ry="15" fill="none" stroke="' +
    p.primary +
    '" stroke-opacity="0.9" stroke-width="2.2" transform="rotate(-24 ' +
    (cx + 174) +
    " " +
    (cy - 133) +
    ')"/>';
  for (const [x, y, r] of [
    [-252, -130, 2.4],
    [-196, -82, 1.5],
    [-214, 38, 1.8],
    [72, -192, 2.1],
    [236, -52, 2.3],
    [122, -151, 1.5],
    [-110, -166, 1.7],
    [256, 26, 1.4],
  ] as Array<[number, number, number]>)
    b += C(cx + x, cy + y, r, p.primary, 'opacity="0.86"');
  const sx = cx + 18,
    sy = cy - 34;
  const star = [
    [0, -204],
    [23, -23],
    [180, 0],
    [20, 19],
    [8, 146],
    [-17, 19],
    [-148, 0],
    [-18, -20],
  ].map(([x, y]) => [sx + (x ?? 0), sy + (y ?? 0)] as [number, number]);
  b +=
    '<polygon points="' +
    P(star) +
    '" fill="' +
    p.primary +
    '" stroke="' +
    p.ink +
    '" stroke-opacity="0.42" stroke-width="1.5" stroke-linejoin="round"/>';
  b +=
    '<polygon points="' +
    P([
      [sx, sy - 104],
      [sx + 12, sy],
      [sx + 4, sy + 70],
      [sx - 12, sy],
      [sx - 4, sy - 68],
    ]) +
    '" fill="' +
    p.bone +
    '" opacity="0.48"/>';
  b += C(sx, sy, 11, p.accent);
  const ridge = (base: [number, number], pts: number[][]): string => {
    let d =
      "M " +
      (cx - base[0]) +
      " " +
      (cy + base[1]) +
      " L " +
      (cx + base[0]) +
      " " +
      (cy + base[1]);
    for (let i = pts.length - 1; i >= 0; i--) {
      const q = pts[i];
      if (q) d += ` L ${cx + (q[0] ?? 0)} ${cy + (q[1] ?? 0)}`;
    }
    return `${d} Z`;
  };
  b +=
    '<path d="' +
    ridge(
      [402, 118],
      [
        [-338, 132],
        [-280, 76],
        [-238, 92],
        [-196, 46],
        [-158, 66],
        [-110, 2],
        [-70, 52],
        [-24, 24],
        [14, 74],
        [48, 58],
        [92, 88],
        [138, 10],
        [178, 52],
        [236, -4],
        [292, 68],
        [338, 98],
      ],
    ) +
    '" fill="' +
    p.bone +
    '" opacity="0.28"/>';
  b +=
    '<path d="' +
    ridge(
      [402, 152],
      [
        [-352, 152],
        [-312, 114],
        [-254, 128],
        [-206, 78],
        [-162, 114],
        [-112, 66],
        [-82, 94],
        [-34, 42],
        [12, 100],
        [58, 70],
        [110, 124],
        [154, 82],
        [204, 112],
        [252, 66],
        [304, 110],
        [354, 136],
      ],
    ) +
    '" fill="' +
    p.ink +
    '" opacity="0.64"/>';
  b +=
    '<path d="' +
    ridge(
      [402, 184],
      [
        [-350, 184],
        [-320, 144],
        [-272, 160],
        [-214, 132],
        [-178, 152],
        [-128, 120],
        [-88, 154],
        [-38, 114],
        [8, 158],
        [46, 130],
        [92, 174],
        [136, 140],
        [184, 154],
        [232, 116],
        [280, 154],
        [328, 140],
        [352, 172],
      ],
    ) +
    '" fill="#091214" opacity="0.94"/>';
  b += "</g>";
  b += C(
    cx,
    cy,
    radius,
    "none",
    'stroke="#FFE9B0" stroke-opacity="0.47" stroke-width="1.4"',
  );
  b += C(
    cx,
    cy,
    radius + 12,
    "none",
    'stroke="#FFE900" stroke-opacity="0.8" stroke-width="2.2"',
  );
  return b;
}

async function signalBackground(
  plan: SignalFieldPlan,
  edition: Edition,
  custom?: CustomArtwork,
): Promise<Buffer> {
  const W = plan.width,
    H = plan.height,
    s = plan.s,
    kx = plan.kx;
  const c = STAGE[edition === "open" ? "open" : "archive"];
  const { top: bt, bottom: bb, keyway: kw } = plan.boundary;
  const paperPoly: Array<[number, number]> = [
    [0, 0],
    [bt, 0],
    [bb, H],
    [0, H],
  ];
  const stagePoly: Array<[number, number]> = [
    [bt + kw, 0],
    [W, 0],
    [W, H],
    [bb + kw, H],
  ];
  const bandPoly: Array<[number, number]> = [
    [bt, 0],
    [bt + kw, 0],
    [bb + kw, H],
    [bb, H],
  ];
  const sx0 = bb + kw;
  const E = plan.emblem;
  const ek = E.radius / 320;
  const halos = c.halos.map((h) => ({
    cx: E.cx + h.dx * ek,
    cy: E.cy + h.dy * ek,
    rx: h.rx * ek,
    ry: h.ry * ek,
    color: h.color,
    a: h.a,
  }));
  const defs: string[] = [];
  defs.push(
    '<linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F5EE"/><stop offset="0.55" stop-color="#E9ECE4"/><stop offset="1" stop-color="#DCE1D8"/></linearGradient>',
  );
  defs.push(
    '<radialGradient id="paperGlow" cx="0.22" cy="0.1" r="0.85"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.55"/><stop offset="0.55" stop-color="#FFFFFF" stop-opacity="0.12"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>',
  );
  defs.push(
    '<linearGradient id="keyway" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF400"/><stop offset="0.58" stop-color="#FFE900"/><stop offset="1" stop-color="#F5D900"/></linearGradient>',
  );
  defs.push(
    '<linearGradient id="stage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' +
      c.colors[0] +
      '"/><stop offset="0.46" stop-color="' +
      c.colors[1] +
      '"/><stop offset="1" stop-color="' +
      c.colors[2] +
      '"/></linearGradient>',
  );
  defs.push(
    '<pattern id="sdots" width="' +
      n(22 * s) +
      '" height="' +
      n(22 * s) +
      '" patternUnits="userSpaceOnUse"><circle cx="' +
      n(11 * s) +
      '" cy="' +
      n(11 * s) +
      '" r="' +
      n(Math.max(0.5, 1.35 * s)) +
      '" fill="#A9C8C0" opacity="0.17"/></pattern>',
  );
  defs.push(
    '<clipPath id="paperClip"><polygon points="' +
      P(paperPoly) +
      '"/></clipPath><clipPath id="stageClip"><polygon points="' +
      P(stagePoly) +
      '"/></clipPath>',
  );
  defs.push(
    '<linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060B0C" stop-opacity="0.68"/><stop offset="0.55" stop-color="#060B0C" stop-opacity="0.28"/><stop offset="1" stop-color="#060B0C" stop-opacity="0"/></linearGradient>',
  );
  defs.push(
    '<linearGradient id="botFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05090A" stop-opacity="0"/><stop offset="0.55" stop-color="#05090A" stop-opacity="0.26"/><stop offset="1" stop-color="#05090A" stop-opacity="0.82"/></linearGradient>',
  );
  defs.push(
    '<radialGradient id="capScrim"><stop offset="0" stop-color="#04090A" stop-opacity="0.80"/><stop offset="0.55" stop-color="#04090A" stop-opacity="0.55"/><stop offset="1" stop-color="#04090A" stop-opacity="0"/></radialGradient>',
  );
  defs.push(
    '<radialGradient id="vignette"><stop offset="0" stop-color="#04080A" stop-opacity="0"/><stop offset="0.62" stop-color="#04080A" stop-opacity="0"/><stop offset="1" stop-color="#04080A" stop-opacity="0.5"/></radialGradient>',
  );
  halos.forEach((h, i) => {
    defs.push(
      '<radialGradient id="halo' +
        i +
        '"><stop offset="0" stop-color="' +
        h.color +
        '" stop-opacity="' +
        h.a +
        '"/><stop offset="0.55" stop-color="' +
        h.color +
        '" stop-opacity="' +
        n(h.a * 0.42) +
        '"/><stop offset="1" stop-color="' +
        h.color +
        '" stop-opacity="0"/></radialGradient>',
    );
  });
  defs.push(
    '<radialGradient id="tealDisc" cx="34%" cy="24%" r="92%"><stop offset="0" stop-color="#5FE8D8"/><stop offset="0.43" stop-color="#1FB7AD"/><stop offset="1" stop-color="#0A6262"/></radialGradient>',
  );
  defs.push(
    '<pattern id="dialLines" width="2400" height="9" patternUnits="userSpaceOnUse"><rect width="2400" height="1.2" fill="#111815" opacity="0.12"/></pattern>',
  );
  // The emblem is authored around (1494, 505) with r=320 and drawn through a
  // scale transform, so this clip lives in the emblem's local coordinate space.
  defs.push(
    '<clipPath id="discClip"><circle cx="1494" cy="505" r="320"/></clipPath>',
  );
  const b: string[] = [];
  b.push(R(0, 0, W, H, "url(#paper)"));
  let gl = "",
    gm = "";
  for (let x = 0; x <= W + 0.01; x += 36 * s)
    gl += "M " + n(x) + " 0 V " + n(H) + " ";
  for (let y = 0; y <= H + 0.01; y += 36 * s)
    gl += "M 0 " + n(y) + " H " + n(W) + " ";
  for (let x = 0; x <= W + 0.01; x += 180 * s)
    gm += "M " + n(x) + " 0 V " + n(H) + " ";
  for (let y = 0; y <= H + 0.01; y += 180 * s)
    gm += "M 0 " + n(y) + " H " + n(W) + " ";
  let ruler = "";
  for (let i = 0; i <= 22; i++) {
    const yy = s * (320 + i * 24),
      major = i % 4 === 0;
    ruler += LINE(
      50 * s,
      yy,
      (major ? 68 : 60) * s,
      yy,
      "#17231D",
      Math.max(0.5, (major ? 1.1 : 0.9) * s),
      major ? 0.3 : 0.19,
    );
  }
  b.push(
    '<g clip-path="url(#paperClip)"><rect width="' +
      W +
      '" height="' +
      H +
      '" fill="url(#paperGlow)"/>',
  );
  b.push(
    '<path d="' +
      gl +
      '" fill="none" stroke="#26332C" stroke-opacity="0.10" stroke-width="' +
      n(Math.max(0.5, 0.8 * s)) +
      '"/><path d="' +
      gm +
      '" fill="none" stroke="#26332C" stroke-opacity="0.055" stroke-width="' +
      n(Math.max(0.5, 1 * s)) +
      '"/>' +
      ruler +
      '<path d="M ' +
      n(70 * s) +
      " " +
      n(314 * s) +
      " V " +
      n(862 * s) +
      '" fill="none" stroke="#17231D" stroke-opacity="0.18" stroke-width="' +
      n(Math.max(0.5, s)) +
      '"/></g>',
  );
  b.push('<polygon points="' + P(bandPoly) + '" fill="url(#keyway)"/>');
  b.push(LINE(bt + s, 0, bb + s, H, "#FFFB9C", Math.max(0.7, 1.3 * s), 0.68));
  b.push(
    '<polygon points="' +
      P(stagePoly) +
      '" fill="url(#stage)"/><g clip-path="url(#stageClip)"><rect x="' +
      sx0 +
      '" y="0" width="' +
      (W - sx0) +
      '" height="' +
      H +
      '" fill="url(#sdots)"/>',
  );
  halos.forEach((h, i) => {
    b.push(
      '<ellipse cx="' +
        n(h.cx) +
        '" cy="' +
        n(h.cy) +
        '" rx="' +
        n(h.rx) +
        '" ry="' +
        n(h.ry) +
        '" fill="url(#halo' +
        i +
        ')"/>',
    );
  });
  for (let i = 0; ; i++) {
    const yy = s * (62 + i * 62);
    if (yy >= H - 30 * s) break;
    const xx = bt + kw - (bt - bb) * (yy / H);
    b.push(
      LINE(
        xx + 8 * s,
        yy,
        xx + (i % 4 === 0 ? 26 : 18) * s,
        yy,
        "#FFE900",
        1,
        i % 4 === 0 ? 0.42 : 0.24,
      ),
    );
  }
  b.push("</g>");
  const ring =
    edition === "open"
      ? { cx: E.cx, cy: E.cy, r: E.ring }
      : {
          cx: plan.archiveRing.cx,
          cy: plan.archiveRing.cy,
          r: plan.archiveRing.radius,
        };
  const q = ring.r / 365;
  b.push(
    '<g fill="none">' +
      C(
        ring.cx,
        ring.cy,
        ring.r,
        "none",
        'stroke="#EFF6E9" stroke-opacity="0.12" stroke-width="' +
          n(Math.max(0.6, 1.2 * q)) +
          '"',
      ) +
      C(
        ring.cx,
        ring.cy,
        ring.r - 20 * q,
        "none",
        'stroke="#EFF6E9" stroke-opacity="0.16" stroke-width="' +
          n(Math.max(0.5, 1.1 * q)) +
          '" stroke-dasharray="' +
          n(1.5 * q) +
          " " +
          n(8.5 * q) +
          '"',
      ) +
      "</g>",
  );
  for (let i = 0; i < 72; i++) {
    const ang = i * 5,
      major = i % 6 === 0;
    const [x1, y1] = polar(ring.cx, ring.cy, ring.r + 2 * q, ang),
      [x2, y2] = polar(ring.cx, ring.cy, ring.r + (major ? 13 : 6) * q, ang);
    b.push(
      LINE(
        x1,
        y1,
        x2,
        y2,
        "#EFF6E9",
        Math.max(0.5, (major ? 1.25 : 0.85) * q),
        major ? 0.34 : 0.18,
      ),
    );
  }
  b.push(
    '<path d="' +
      arcPath(ring.cx, ring.cy, ring.r, 155, 274) +
      '" fill="none" stroke="#FFE900" stroke-width="' +
      n(Math.max(1, 2.1 * q)) +
      '" opacity="0.72" stroke-linecap="round"/><path d="' +
      arcPath(ring.cx, ring.cy, ring.r, 127, 155) +
      '" fill="none" stroke="#FFE900" stroke-width="' +
      n(Math.max(1, 3.4 * q)) +
      '" opacity="0.9" stroke-linecap="round"/>',
  );
  if (edition === "open") {
    b.push('<g clip-path="url(#stageClip)">');
    b.push(C(E.cx, E.cy, E.radius, "url(#tealDisc)"));
    b.push(
      '<g transform="translate(' +
        E.cx +
        " " +
        E.cy +
        ") scale(" +
        ek.toFixed(5) +
        ') translate(-1494 -505)">' +
        openEmblem(1494, 505, 320) +
        "</g>",
    );
    b.push("</g>");
  } else if (edition === "archive") {
    const file = path.join(
      ROOT,
      process.env.ARKNIGHTS_ARCHIVE_ART_DIR ?? "private/archive-art",
      "perlica-official.png",
    );
    const art = await readFile(file);
    // The archive slot accepts a transparent character illustration. It is clipped by the carbon stage.
    const artH = Math.round(1070 * s),
      artW = Math.round((artH * 1680) / 1623),
      artCx = Math.round((signalFieldBoundaryX(plan, E.cy) + kw + W) / 2) + 1,
      ax = artCx - Math.floor(artW / 2),
      ay = 0;
    b.push(
      '<image x="' +
        ax +
        '" y="' +
        ay +
        '" width="' +
        artW +
        '" height="' +
        artH +
        '" href="data:image/png;base64,' +
        art.toString("base64") +
        '" preserveAspectRatio="none" clip-path="url(#stageClip)"/>',
    );
  } else {
    if (!custom) throw new Error("Custom edition needs an artwork image.");
    if (custom.transparent) {
      // Alpha cut-out: scale inside the stage, never crop the subject. The
      // opening is the usable stage at half height; the box is capped at 80%
      // of that span so the disk/ring has room to breathe.
      const cyA = Math.round(H * 0.5);
      const usableA = W - (signalFieldBoundaryX(plan, cyA) + kw);
      const boxW = Math.round(usableA * 0.8);
      const boxH = Math.round(H * 0.92);
      const k = Math.min(
        boxW / Math.max(1, custom.width),
        boxH / Math.max(1, custom.height),
      );
      const aw = Math.max(1, Math.round(custom.width * k));
      const ah = Math.max(1, Math.round(custom.height * k));
      const y0 = Math.round((H - ah) * 0.48);
      const centerX = (signalFieldBoundaryX(plan, cyA) + kw + W) / 2;
      let x0 = Math.round(centerX - aw / 2);
      const minX = Math.ceil(
        signalFieldBoundaryX(plan, y0) + kw + Math.max(3, 4 * s),
      );
      if (x0 < minX) x0 = minX;
      if (x0 + aw > W - 4) x0 = Math.max(0, W - 4 - aw);
      const resized = await sharp(custom.data)
        .rotate()
        .resize({
          width: aw,
          height: ah,
          fit: "inside",
          withoutEnlargement: false,
          kernel: "lanczos3",
        })
        .png()
        .toBuffer();
      const meta = await sharp(resized).metadata();
      const rw = meta.width ?? aw,
        rh = meta.height ?? ah;
      const left = Math.round(x0 + (aw - rw) / 2);
      const top = Math.round(y0 + (ah - rh) / 2);
      const canvas = await sharp({
        create: {
          width: W,
          height: H,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      })
        .composite([{ input: resized, left, top }])
        .png()
        .toBuffer();
      b.push(
        '<image x="0" y="0" width="' +
          W +
          '" height="' +
          H +
          '" href="data:image/png;base64,' +
          canvas.toString("base64") +
          '" clip-path="url(#stageClip)"/>',
      );
    } else {
      // Opaque upload: fill the cut carbon stage as a poster plate; the stage polygon does the shaping.
      const boxX = Math.round(bb + kw - 78 * s);
      const boxW = W - boxX;
      const photo = await sharp(custom.data)
        .rotate()
        .resize(boxW, H, {
          fit: "cover",
          position: sharp.strategy.attention,
          kernel: "lanczos3",
        })
        .flatten({ background: "#111819" })
        .removeAlpha()
        .png()
        .toBuffer();
      b.push(
        '<image x="' +
          boxX +
          '" y="0" width="' +
          boxW +
          '" height="' +
          H +
          '" href="data:image/png;base64,' +
          photo.toString("base64") +
          '" preserveAspectRatio="none" clip-path="url(#stageClip)"/>',
      );
    }
  }
  const fadeX = bb + kw - Math.round(78 * s),
    fadeW = W - fadeX;
  b.push('<g clip-path="url(#stageClip)">');
  b.push(
    R(fadeX, 0, fadeW, Math.round(150 * s), "url(#topFade)") +
      R(
        fadeX,
        Math.round(740 * s),
        fadeW,
        Math.round(340 * s),
        "url(#botFade)",
      ),
  );
  b.push(
    '<ellipse cx="' +
      n(W - 160 * s * kx) +
      '" cy="' +
      n(H - 64 * s) +
      '" rx="' +
      n(470 * s * kx) +
      '" ry="' +
      n(190 * s) +
      '" fill="url(#capScrim)"/>' +
      R(fadeX, 0, fadeW, H, "url(#vignette)") +
      LINE(bt + kw, 0, bb + kw, H, "#FFE900", 1, 0.32) +
      "</g>",
  );
  const tg = plan.tag,
    ti = plan.title,
    sb = plan.sub,
    hs = plan.hotkeySquare,
    ch = plan.chip,
    pl = plan.plate;
  b.push(
    R(tg.x, tg.y, tg.w, tg.h, "#FFEA00") +
      R(tg.markX, tg.markY, tg.markSize, tg.markSize, "#111815"),
  );
  b.push(
    T(
      tg.textX,
      tg.textY,
      "ENDFIELD INDUSTRIES   //   FIELD TERMINAL",
      tg.fontPx,
      "#0D1311",
      { weight: 700, spacing: tg.spacing },
    ),
  );
  b.push(
    T(ti.x, ti.y, "ENDFIELD", ti.fontPx, "#111815", {
      family: "Archivo Black",
      weight: 400,
      spacing: ti.spacing,
    }),
  );
  b.push(
    T(sb.x, sb.y, "协议终端", sb.fontPx, "#141B18", {
      weight: 700,
      spacing: sb.spacing,
    }) + R(sb.barX, sb.barY, sb.barW, sb.barH, "#FFEA00"),
  );
  b.push(
    T(sb.protoX, sb.protoY, "PROTOCOL", sb.protoFontPx, "#18211D", {
      family: "Rajdhani",
      weight: 600,
      spacing: sb.protoSpacing,
    }) +
      T(sb.terminalX, sb.protoY, "TERMINAL", sb.protoFontPx, "#5F6D64", {
        family: "Rajdhani",
        weight: 500,
        spacing: sb.protoSpacing,
      }),
  );
  b.push(R(hs.x, hs.y, hs.size, hs.size, "#FFEA00"));
  const chipPath =
    "M " +
    n(ch.x) +
    " " +
    n(ch.y + ch.chamfer) +
    " L " +
    n(ch.x + ch.chamfer) +
    " " +
    n(ch.y) +
    " H " +
    n(ch.x + ch.w) +
    " V " +
    n(ch.y + ch.h) +
    " H " +
    n(ch.x) +
    " Z";
  b.push(
    '<path d="' +
      chipPath +
      '" fill="#0B1214" opacity="0.62"/><path d="' +
      chipPath +
      '" fill="none" stroke="#DCE7DB" stroke-opacity="0.22" stroke-width="' +
      n(Math.max(0.6, 0.9 * s)) +
      '"/>' +
      R(ch.markX, ch.markY, ch.markW, ch.markH, "#FFE900"),
  );
  const plate =
    edition === "open"
      ? "OPEN PLATE"
      : edition === "archive"
        ? "ARCHIVE PLATE"
        : "CUSTOM PLATE";
  const record =
    edition === "open"
      ? "ORIGINAL RECORD"
      : edition === "archive"
        ? "ARCHIVE RECORD"
        : "CUSTOM RECORD";
  b.push(
    T(ch.textX, ch.textY, "SIGNAL FIELD  //  " + plate, ch.fontPx, "#E6EEE3", {
      family: "IBM Plex Mono",
      weight: 500,
      spacing: ch.spacing,
      opacity: 0.9,
    }),
  );
  const rec = plan.record;
  b.push(
    T(
      rec.rightX,
      rec.y,
      "SIGNAL ARCHIVE  //  " + record,
      rec.fontPx,
      "#DCE6DB",
      {
        family: "IBM Plex Mono",
        weight: 500,
        spacing: rec.spacing,
        anchor: "end",
        opacity: 0.78,
      },
    ),
  );
  b.push(
    LINE(
      rec.lineX1,
      rec.lineY,
      rec.lineX2,
      rec.lineY,
      "#E8F0E6",
      Math.max(0.6, s),
      0.28,
    ) + R(rec.squareX, rec.squareY, rec.squareSize, rec.squareSize, "#FFE900"),
  );
  const plateNo =
    edition === "open" ? "00" : edition === "archive" ? "01" : "--";
  const plateLabel =
    edition === "open"
      ? "/ ORIGINAL"
      : edition === "archive"
        ? "/ ARCHIVE"
        : "/ CUSTOM";
  b.push(
    T(pl.noX, pl.noY, plateNo, pl.noFontPx, "#FFEA00", {
      family: "Archivo Black",
      weight: 400,
      anchor: "end",
      spacing: 0,
    }) +
      T(pl.labelX, pl.labelY, plateLabel, pl.labelFontPx, "#DCE6DB", {
        family: "Rajdhani",
        weight: 600,
        anchor: "end",
        spacing: pl.labelSpacing,
        opacity: 0.62,
      }),
  );
  return sharp(rasterize(svgAt(W, H, defs.join(""), b.join(""))))
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}
function itemMasterSvg(plan: SignalFieldPlan): string {
  const pts = "0,0 742,0 762,20 762,78 754,86 0,86";
  const defs =
    '<linearGradient id="ifill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B3530"/><stop offset="0.38" stop-color="#202A25"/><stop offset="0.8" stop-color="#171F1B"/><stop offset="1" stop-color="#111814"/></linearGradient><linearGradient id="ishine" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#E8F2E5" stop-opacity="0.0"/><stop offset="0.5" stop-color="#E8F2E5" stop-opacity="0.055"/><stop offset="1" stop-color="#E8F2E5" stop-opacity="0"/></linearGradient><linearGradient id="ibar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1F5E9"/><stop offset="1" stop-color="#A2B3A7"/></linearGradient><clipPath id="iclip"><polygon points="' +
    pts +
    '"/></clipPath>';
  let s =
    '<polygon points="' +
    pts +
    '" fill="url(#ifill)"/><g clip-path="url(#iclip)"><polygon points="526,0 716,0 574,86 384,86" fill="#DDE9DD" opacity="0.04"/><polygon points="638,0 745,0 603,86 496,86" fill="#DDE9DD" opacity="0.075"/><rect x="0" y="0" width="766" height="28" fill="url(#ishine)"/>';
  s +=
    '<path d="M 624 34 L 632 34 L 617 54 L 609 54 Z" fill="#BAC7BA" opacity="0.17"/><path d="M 640 34 L 648 34 L 633 54 L 625 54 Z" fill="#BAC7BA" opacity="0.125"/><path d="M 656 34 L 664 34 L 649 54 L 641 54 Z" fill="#BAC7BA" opacity="0.08"/>';
  s +=
    '<rect x="30" y="22" width="5" height="42" fill="url(#ibar)" opacity="0.78"/><rect x="38" y="22" width="1.2" height="42" fill="#A6B8AA" opacity="0.32"/></g>';
  s +=
    '<polygon points="' +
    pts +
    '" fill="none" stroke="#4A5A50" stroke-width="1.1" stroke-linejoin="round"/><path d="M 1 1.2 H 741.2" fill="none" stroke="#DDE8DC" stroke-width="1" opacity="0.28"/><path d="M 0.8 84.6 H 753.4" fill="none" stroke="#070C0A" stroke-width="1.2" opacity="0.6"/>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    plan.colW +
    '" height="' +
    plan.menu.itemHeight +
    '" viewBox="0 0 766 86" preserveAspectRatio="none"><defs>' +
    defs +
    "</defs>" +
    s +
    "</svg>"
  );
}
function selectMasterSvg(plan: SignalFieldPlan): string {
  const pts = "0,0 726,0 764,43 726,86 0,86";
  const defs =
    '<linearGradient id="sfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF500"/><stop offset="0.5" stop-color="#FFE900"/><stop offset="1" stop-color="#EFD000"/></linearGradient><linearGradient id="stip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFD900" stop-opacity="0"/><stop offset="1" stop-color="#D9B300" stop-opacity="0.42"/></linearGradient><clipPath id="sclip"><polygon points="' +
    pts +
    '"/></clipPath>';
  let s =
    '<polygon points="' +
    pts +
    '" fill="url(#sfill)"/><g clip-path="url(#sclip)"><polygon points="726,0 764,43 726,86" fill="url(#stip)"/><polygon points="694,0 726,0 726,86 694,86" fill="#FFD600" opacity="0.25"/><path d="M 700 26 L 706 26 L 693 60 L 687 60 Z" fill="#9A7C00" opacity="0.20"/><path d="M 714 26 L 720 26 L 707 60 L 701 60 Z" fill="#9A7C00" opacity="0.17"/>';
  s +=
    '<polygon points="' +
    pts +
    '" fill="none" stroke="#FFFBD0" stroke-width="2" opacity="0.42"/><path d="M 0 3 H 723 L 755 43" fill="none" stroke="#FFFFCE" stroke-width="1.6" opacity="0.62"/></g><polygon points="' +
    pts +
    '" fill="none" stroke="#FFF68B" stroke-width="1.2" stroke-linejoin="round"/><path d="M 20 20 L 28 20 L 19 66 L 11 66 Z" fill="#101511"/><path d="M 1.2 84.6 H 726" fill="none" stroke="#BFA800" stroke-width="1.2" opacity="0.5"/>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    plan.colW +
    '" height="' +
    plan.menu.itemHeight +
    '" viewBox="0 0 766 86" preserveAspectRatio="none"><defs>' +
    defs +
    "</defs>" +
    s +
    "</svg>"
  );
}
function terminalMasterSvg(plan: SignalFieldPlan): string {
  const tw = Math.round(plan.terminal.width),
    th = Math.round(plan.terminal.height);
  // The console header is decorative: lift its viewBox font size on compact
  // screens so it stays above ~10 px on the rendered terminal box.
  const tf = Math.max(13, (10 * 920) / th),
    ts = Math.max(1.7, (0.7 * 920) / th),
    ef = Math.max(12, (9.5 * 920) / th);
  let s =
    '<rect x="2" y="2" width="1342" height="916" rx="25" fill="url(#tfill)"/><rect x="2" y="2" width="1342" height="916" rx="25" fill="none" stroke="#FFE900" stroke-width="2.2"/><rect x="7" y="7" width="1332" height="906" rx="21" fill="none" stroke="#EFF6E9" stroke-width="0.8" opacity="0.10"/><rect x="16" y="12" width="8" height="8" fill="#FFE900"/>';
  s +=
    '<text x="40" y="23" font-family="IBM Plex Mono" font-size="' +
    n(tf) +
    '" font-weight="500" fill="#DCE7DB" letter-spacing="' +
    n(ts) +
    '" opacity="0.72">ENDFIELD // FIELD CONSOLE</text><text x="1306" y="23" font-family="IBM Plex Mono" font-size="' +
    n(ef) +
    '" font-weight="500" fill="#DCE7DB" letter-spacing="' +
    n(ts) +
    '" opacity="0.42" text-anchor="end">ESC = RETURN</text><path d="M 16 884 H 1330" fill="none" stroke="#FFE900" stroke-opacity="0.24" stroke-width="1"/><rect x="16" y="893" width="34" height="4" fill="#FFE900" opacity="0.7"/><rect x="56" y="893" width="8" height="4" fill="#FFE900" opacity="0.38"/><rect x="70" y="893" width="8" height="4" fill="#FFE900" opacity="0.2"/>';
  const defs =
    '<linearGradient id="tfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B2527"/><stop offset="0.4" stop-color="#121A1C"/><stop offset="1" stop-color="#0A1012"/></linearGradient>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    tw +
    '" height="' +
    th +
    '" viewBox="0 0 1346 920" preserveAspectRatio="none"><defs>' +
    defs +
    "</defs>" +
    s +
    "</svg>"
  );
}

async function signalAssets(
  plan: SignalFieldPlan,
): Promise<Map<string, Buffer>> {
  const a = new Map<string, Buffer>();
  const cut = async (
    prefix: string,
    svg: string,
    w: number,
    h: number,
    l: number,
    r: number,
    t: number,
    b: number,
  ): Promise<void> => {
    const png = Buffer.from(rasterize(svg));
    const cw = w - l - r,
      ch = h - t - b;
    const parts: Array<
      [(typeof NINE)[number], number, number, number, number]
    > = [
      ["nw", 0, 0, l, t],
      ["n", l, 0, cw, t],
      ["ne", w - r, 0, r, t],
      ["w", 0, t, l, ch],
      ["c", l, t, cw, ch],
      ["e", w - r, t, r, ch],
      ["sw", 0, h - b, l, b],
      ["s", l, h - b, cw, b],
      ["se", w - r, h - b, r, b],
    ];
    for (const [name, left, top, width, height] of parts)
      a.set(
        prefix + "_" + name + ".png",
        await sharp(png)
          .extract({ left, top, width, height })
          .png({ compressionLevel: 9, adaptiveFiltering: true })
          .toBuffer(),
      );
  };
  const border = plan.cardBorder;
  await cut(
    "item",
    itemMasterSvg(plan),
    plan.colW,
    plan.menu.itemHeight,
    border.left,
    border.right,
    border.top,
    border.bottom,
  );
  await cut(
    "select",
    selectMasterSvg(plan),
    plan.colW,
    plan.menu.itemHeight,
    border.left,
    border.right,
    border.top,
    border.bottom,
  );
  const tb = plan.terminalBorder;
  await cut(
    "terminal_box",
    terminalMasterSvg(plan),
    plan.terminal.width,
    plan.terminal.height,
    tb,
    tb,
    tb,
    tb,
  );
  const sw = plan.scrollbarWidth,
    sh = Math.round((80 * sw) / 10),
    nH = Math.round((5 * sw) / 10),
    cH = Math.round((4 * sw) / 10),
    sH = sh - nH - cH;
  const defs =
    '<linearGradient id="sgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF86A"/><stop offset="0.065" stop-color="#FFE900"/><stop offset="0.93" stop-color="#FFE900"/><stop offset="1" stop-color="#E8CC00"/></linearGradient>';
  const body =
    '<rect x="0" y="0" width="10" height="80" rx="5" fill="url(#sgrad)"/><rect x="1.4" y="8" width="1.2" height="64" rx="0.6" fill="#FFFFD0" opacity="0.55"/><path d="M 8.2 8 V 72" fill="none" stroke="#A88900" stroke-width="0.9" opacity="0.38"/>';
  const sliderSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    sw +
    '" height="' +
    sh +
    '" viewBox="0 0 10 80"><defs>' +
    defs +
    "</defs>" +
    body +
    "</svg>";
  const slider = Buffer.from(rasterize(sliderSvg));
  a.set(
    "slider_n.png",
    await sharp(slider)
      .extract({ left: 0, top: 0, width: sw, height: nH })
      .png()
      .toBuffer(),
  );
  a.set(
    "slider_c.png",
    await sharp(slider)
      .extract({ left: 0, top: nH, width: sw, height: cH })
      .png()
      .toBuffer(),
  );
  a.set(
    "slider_s.png",
    await sharp(slider)
      .extract({ left: 0, top: sh - sH, width: sw, height: sH })
      .png()
      .toBuffer(),
  );
  const pixel = await sharp({
    create: {
      width: 1,
      height: 1,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .png()
    .toBuffer();
  for (const name of NINE) a.set("menu_" + name + ".png", pixel);
  return a;
}
const NINE = ["nw", "n", "ne", "w", "c", "e", "sw", "s", "se"] as const;

/** SIGNAL FIELD: aluminium-light editorial UI, graphite tiles, one signal-yellow action wedge. */
export async function renderSignalField(
  _spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition = "open",
  custom?: CustomArtwork,
): Promise<RenderedTheme> {
  const plan = signalFieldPlan(layout.width, layout.height);
  return {
    background: await signalBackground(plan, edition, custom),
    assets: await signalAssets(plan),
  };
}
