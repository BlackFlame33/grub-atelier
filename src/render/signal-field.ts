import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Edition, ThemeLayout, ThemeSpec } from "../core/types";
import type { CustomArtwork } from "./custom-art";
import { type SignalFieldGeometry, signalFieldGeometry } from "./geometry";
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
  '" viewBox="0 0 1920 1080"><defs>' +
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

interface Stage {
  colors: [string, string, string];
  halos: Array<{
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    color: string;
    a: number;
  }>;
}
const STAGE: Record<"open" | "archive", Stage> = {
  open: {
    colors: ["#101D1D", "#15302E", "#091214"],
    halos: [
      { cx: 1500, cy: 510, rx: 500, ry: 470, color: "#FFE35F", a: 0.17 },
      { cx: 1490, cy: 550, rx: 440, ry: 420, color: "#26D8C4", a: 0.24 },
      { cx: 1520, cy: 400, rx: 290, ry: 280, color: "#FFF2BD", a: 0.11 },
    ],
  },
  archive: {
    colors: ["#10191B", "#172D2E", "#091113"],
    halos: [
      { cx: 1500, cy: 500, rx: 500, ry: 460, color: "#FFE35F", a: 0.17 },
      { cx: 1480, cy: 580, rx: 430, ry: 380, color: "#37CBE0", a: 0.25 },
      { cx: 1540, cy: 350, rx: 260, ry: 280, color: "#FFF0C7", a: 0.16 },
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
  layout: ThemeLayout,
  edition: Edition,
  custom?: CustomArtwork,
): Promise<Buffer> {
  // Compose on the 1080p design grid for both layouts; rasterisation scales the finished vector.
  const W = 1920,
    H = 1080,
    c = STAGE[edition === "open" ? "open" : "archive"];
  const [bt, bb, kw] = [1162, 960, 18];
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
    '<pattern id="sdots" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="11" cy="11" r="1.35" fill="#A9C8C0" opacity="0.17"/></pattern>',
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
  c.halos.forEach((h, i) => {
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
    '<pattern id="dialLines" width="100%" height="9" patternUnits="userSpaceOnUse"><rect width="100%" height="1.2" fill="#111815" opacity="0.12"/></pattern>',
  );
  const emblemX = 1494,
    emblemY = 505,
    emblemR = 320;
  defs.push(
    '<clipPath id="discClip"><circle cx="' +
      emblemX +
      '" cy="' +
      emblemY +
      '" r="' +
      emblemR +
      '"/></clipPath>',
  );
  const b: string[] = [];
  b.push(R(0, 0, W, H, "url(#paper)"));
  let gl = "",
    gm = "";
  for (let x = 0; x <= 1368; x += 36) gl += `M ${x} 0 V ${H} `;
  for (let y = 0; y <= H; y += 36) gl += `M 0 ${y} H 1368 `;
  for (let x = 0; x <= 1368; x += 180) gm += `M ${x} 0 V ${H} `;
  for (let y = 0; y <= H; y += 180) gm += `M 0 ${y} H 1368 `;
  let ruler = "";
  for (let i = 0; i <= 22; i++) {
    const yy = 320 + i * 24,
      major = i % 4 === 0;
    ruler += LINE(
      50,
      yy,
      major ? 68 : 60,
      yy,
      "#17231D",
      major ? 1.1 : 0.9,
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
      '" fill="none" stroke="#26332C" stroke-opacity="0.10" stroke-width="0.8"/><path d="' +
      gm +
      '" fill="none" stroke="#26332C" stroke-opacity="0.055" stroke-width="1"/>' +
      ruler +
      '<path d="M 70 314 V 862" fill="none" stroke="#17231D" stroke-opacity="0.18" stroke-width="1"/></g>',
  );
  b.push(`<polygon points="${P(bandPoly)}" fill="url(#keyway)"/>`);
  b.push(LINE(bt + 1, 0, bb + 1, H, "#FFFB9C", 1.3, 0.68));
  b.push(
    '<polygon points="' +
      P(stagePoly) +
      '" fill="url(#stage)"/><g clip-path="url(#stageClip)"><rect x="900" y="0" width="1020" height="1080" fill="url(#sdots)"/>',
  );
  c.halos.forEach((h, i) => {
    b.push(
      '<ellipse cx="' +
        h.cx +
        '" cy="' +
        h.cy +
        '" rx="' +
        h.rx +
        '" ry="' +
        h.ry +
        '" fill="url(#halo' +
        i +
        ')"/>',
    );
  });
  for (let i = 0; i < 16; i++) {
    const yy = 62 + i * 62,
      xx = bt + kw - (bt - bb) * (yy / H);
    b.push(
      LINE(
        xx + 8,
        yy,
        xx + (i % 4 === 0 ? 26 : 18),
        yy,
        "#FFE900",
        1,
        i % 4 === 0 ? 0.42 : 0.24,
      ),
    );
  }
  b.push("</g>");
  const [rcx, rcy, rr] =
    edition === "open" ? [emblemX, emblemY, 365] : [1325, 495, 392];
  b.push(
    '<g fill="none">' +
      C(
        rcx,
        rcy,
        rr,
        "none",
        'stroke="#EFF6E9" stroke-opacity="0.12" stroke-width="1.2"',
      ) +
      C(
        rcx,
        rcy,
        rr - 20,
        "none",
        'stroke="#EFF6E9" stroke-opacity="0.16" stroke-width="1.1" stroke-dasharray="1.5 8.5"',
      ) +
      "</g>",
  );
  for (let i = 0; i < 72; i++) {
    const ang = i * 5,
      major = i % 6 === 0;
    const [x1, y1] = polar(rcx, rcy, rr + 2, ang),
      [x2, y2] = polar(rcx, rcy, rr + (major ? 13 : 6), ang);
    b.push(
      LINE(x1, y1, x2, y2, "#EFF6E9", major ? 1.25 : 0.85, major ? 0.34 : 0.18),
    );
  }
  b.push(
    '<path d="' +
      arcPath(rcx, rcy, rr, 155, 274) +
      '" fill="none" stroke="#FFE900" stroke-width="2.1" opacity="0.72" stroke-linecap="round"/><path d="' +
      arcPath(rcx, rcy, rr, 127, 155) +
      '" fill="none" stroke="#FFE900" stroke-width="3.4" opacity="0.9" stroke-linecap="round"/>',
  );
  if (edition === "open") {
    b.push('<g clip-path="url(#stageClip)">');
    b.push(C(emblemX, emblemY, emblemR, "url(#tealDisc)"));
    b.push(openEmblem(emblemX, emblemY, emblemR));
    b.push("</g>");
  } else if (edition === "archive") {
    const file = path.join(
      ROOT,
      process.env.ARKNIGHTS_ARCHIVE_ART_DIR ?? "private/archive-art",
      "perlica-official.png",
    );
    const art = await readFile(file);
    // The archive slot accepts a transparent character illustration. It is clipped by the carbon stage.
    const artH = 1070,
      artW = Math.round((artH * 1680) / 1623),
      ax = 950,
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
      const resized = await sharp(custom.data)
        .rotate()
        .resize({
          width: 900,
          height: 1000,
          fit: "inside",
          withoutEnlargement: false,
          kernel: "lanczos3",
        })
        .png()
        .toBuffer();
      const m = await sharp(resized).metadata();
      const aw = m.width ?? 900,
        ah = m.height ?? 1000;
      const canvas = await sharp({
        create: {
          width: W,
          height: H,
          channels: 4,
          background: { r: 0, g: 0, b: 0, alpha: 0 },
        },
      })
        .composite([
          {
            input: resized,
            left: Math.round(1485 - aw / 2),
            top: Math.round((H - ah) * 0.47),
          },
        ])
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
      const photo = await sharp(custom.data)
        .rotate()
        .resize(1020, H, {
          fit: "cover",
          position: sharp.strategy.attention,
          kernel: "lanczos3",
        })
        .flatten({ background: "#111819" })
        .removeAlpha()
        .png()
        .toBuffer();
      b.push(
        '<image x="900" y="0" width="1020" height="' +
          H +
          '" href="data:image/png;base64,' +
          photo.toString("base64") +
          '" preserveAspectRatio="none" clip-path="url(#stageClip)"/>',
      );
    }
  }
  b.push('<g clip-path="url(#stageClip)">');
  b.push(
    R(900, 0, 1020, 150, "url(#topFade)") +
      R(900, 740, 1020, 340, "url(#botFade)"),
  );
  b.push(
    '<ellipse cx="1760" cy="1016" rx="470" ry="190" fill="url(#capScrim)"/>' +
      R(900, 0, 1020, H, "url(#vignette)") +
      LINE(bt + kw, 0, bb + kw, H, "#FFE900", 1, 0.32) +
      "</g>",
  );
  b.push(R(76, 60, 505, 38, "#FFEA00") + R(94, 74, 10, 10, "#111815"));
  b.push(
    T(116, 87, "ENDFIELD INDUSTRIES   //   FIELD TERMINAL", 16.5, "#0D1311", {
      weight: 700,
      spacing: 2.25,
    }),
  );
  b.push(
    T(73, 232, "ENDFIELD", 154, "#111815", {
      family: "Archivo Black",
      weight: 400,
      spacing: -3,
    }),
  );
  b.push(
    T(82, 305, "协议终端", 58, "#141B18", { weight: 700, spacing: 1.4 }) +
      R(367, 275, 7, 31, "#FFEA00"),
  );
  b.push(
    T(394, 301, "PROTOCOL", 34, "#18211D", {
      family: "Rajdhani",
      weight: 600,
      spacing: 3,
    }) +
      T(394 + 186, 301, "TERMINAL", 34, "#5F6D64", {
        family: "Rajdhani",
        weight: 500,
        spacing: 3,
      }),
  );
  b.push(R(82, 1002, 9, 9, "#FFEA00"));
  const chip = { x: 1206, y: 52, w: 326, h: 30 };
  const chipPath =
    "M " +
    chip.x +
    " " +
    (chip.y + 10) +
    " L " +
    (chip.x + 10) +
    " " +
    chip.y +
    " H " +
    (chip.x + chip.w) +
    " V " +
    (chip.y + chip.h) +
    " H " +
    chip.x +
    " Z";
  b.push(
    '<path d="' +
      chipPath +
      '" fill="#0B1214" opacity="0.62"/><path d="' +
      chipPath +
      '" fill="none" stroke="#DCE7DB" stroke-opacity="0.22" stroke-width="0.9"/>' +
      R(1223, 60, 4, 14, "#FFE900"),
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
    T(1237, 72.2, `SIGNAL FIELD  //  ${plate}`, 13.5, "#E6EEE3", {
      family: "IBM Plex Mono",
      weight: 500,
      spacing: 1.6,
      opacity: 0.9,
    }),
  );
  b.push(
    T(1876, 987, `SIGNAL ARCHIVE  //  ${record}`, 12.5, "#DCE6DB", {
      family: "IBM Plex Mono",
      weight: 500,
      spacing: 1.7,
      anchor: "end",
      opacity: 0.78,
    }),
  );
  b.push(
    LINE(1586, 1004, 1876, 1004, "#E8F0E6", 1, 0.28) +
      R(1578, 1000, 7, 7, "#FFE900"),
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
    T(1876, 1052, plateNo, 46, "#FFEA00", {
      family: "Archivo Black",
      weight: 400,
      anchor: "end",
      spacing: 0,
    }) +
      T(1802, 1050, plateLabel, 20, "#DCE6DB", {
        family: "Rajdhani",
        weight: 600,
        anchor: "end",
        spacing: 1.0,
        opacity: 0.62,
      }),
  );
  return sharp(
    rasterize(svgAt(layout.width, layout.height, defs.join(""), b.join(""))),
  )
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}

function itemMasterSvg(g: SignalFieldGeometry): string {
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
    g.colW +
    '" height="' +
    g.rowH +
    '" viewBox="0 0 766 86"><defs>' +
    defs +
    "</defs>" +
    s +
    "</svg>"
  );
}
function selectMasterSvg(g: SignalFieldGeometry): string {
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
    g.colW +
    '" height="' +
    g.rowH +
    '" viewBox="0 0 766 86"><defs>' +
    defs +
    "</defs>" +
    s +
    "</svg>"
  );
}
function terminalMasterSvg(g: SignalFieldGeometry): string {
  const tw = Math.round(g.terminal.width),
    th = Math.round(g.terminal.height);
  let s =
    '<rect x="2" y="2" width="1342" height="916" rx="25" fill="url(#tfill)"/><rect x="2" y="2" width="1342" height="916" rx="25" fill="none" stroke="#FFE900" stroke-width="2.2"/><rect x="7" y="7" width="1332" height="906" rx="21" fill="none" stroke="#EFF6E9" stroke-width="0.8" opacity="0.10"/><rect x="16" y="12" width="8" height="8" fill="#FFE900"/>';
  s +=
    '<text x="40" y="23" font-family="IBM Plex Mono" font-size="13" font-weight="500" fill="#DCE7DB" letter-spacing="1.7" opacity="0.72">ENDFIELD // FIELD CONSOLE</text><text x="1306" y="23" font-family="IBM Plex Mono" font-size="12" font-weight="500" fill="#DCE7DB" letter-spacing="1.5" opacity="0.42" text-anchor="end">ESC = RETURN</text><path d="M 16 884 H 1330" fill="none" stroke="#FFE900" stroke-opacity="0.24" stroke-width="1"/><rect x="16" y="893" width="34" height="4" fill="#FFE900" opacity="0.7"/><rect x="56" y="893" width="8" height="4" fill="#FFE900" opacity="0.38"/><rect x="70" y="893" width="8" height="4" fill="#FFE900" opacity="0.2"/>';
  const defs =
    '<linearGradient id="tfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B2527"/><stop offset="0.4" stop-color="#121A1C"/><stop offset="1" stop-color="#0A1012"/></linearGradient>';
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    tw +
    '" height="' +
    th +
    '" viewBox="0 0 1346 920"><defs>' +
    defs +
    "</defs>" +
    s +
    "</svg>"
  );
}

async function signalAssets(
  g: SignalFieldGeometry,
): Promise<Map<string, Buffer>> {
  const a = new Map<string, Buffer>();
  const cut = async (
    prefix: string,
    svg: string,
    fullW: number,
    fullH: number,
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
        `${prefix}_${name}.png`,
        await sharp(png)
          .extract({ left, top, width, height })
          .png({ compressionLevel: 9, adaptiveFiltering: true })
          .toBuffer(),
      );
    void fullW;
    void fullH;
  };
  await cut(
    "item",
    itemMasterSvg(g),
    766,
    86,
    g.colW,
    g.rowH,
    g.cardBorder.left,
    g.cardBorder.right,
    g.cardBorder.top,
    g.cardBorder.bottom,
  );
  await cut(
    "select",
    selectMasterSvg(g),
    766,
    86,
    g.colW,
    g.rowH,
    g.cardBorder.left,
    g.cardBorder.right,
    g.cardBorder.top,
    g.cardBorder.bottom,
  );
  const tb = Math.round((30 * g.height) / 1080);
  await cut(
    "terminal_box",
    terminalMasterSvg(g),
    1346,
    920,
    g.terminal.width,
    g.terminal.height,
    tb,
    tb,
    tb,
    tb,
  );
  const sw = g.scrollbarWidth,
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
  for (const name of NINE) a.set(`menu_${name}.png`, pixel);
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
  const g = signalFieldGeometry(layout.width, layout.height);
  return {
    background: await signalBackground(layout, edition, custom),
    assets: await signalAssets(g),
  };
}
