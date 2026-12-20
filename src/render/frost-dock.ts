import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { Edition, ThemeLayout, ThemeSpec } from "../core/types";
import type { CustomArtwork } from "./custom-art";
import {
  type FrostDockResponsiveGeometry,
  frostDockResponsiveGeometry,
} from "./frost-dock-geometry";
import { rasterize, svgDoc } from "./svg";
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
interface ShapeOpts {
  rx?: number;
  stroke?: string;
  sw?: number;
  opacity?: number;
  extra?: string;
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
  o: ShapeOpts = {},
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
  (o.rx ? ` rx="${n(o.rx)}"` : "") +
  (o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : "") +
  (o.opacity !== undefined ? ` opacity="${n(o.opacity)}"` : "") +
  (o.extra ? ` ${o.extra}` : "") +
  "/>";
const L = (
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  stroke: string,
  sw = 1,
  opacity = 1,
  dash = "",
): string =>
  '<path d="M ' +
  n(x1) +
  " " +
  n(y1) +
  " L " +
  n(x2) +
  " " +
  n(y2) +
  '" fill="none" stroke="' +
  stroke +
  '" stroke-width="' +
  n(sw) +
  '" opacity="' +
  n(opacity) +
  '"' +
  (dash ? ` stroke-dasharray="${dash}"` : "") +
  "/>";
const C = (
  cx: number,
  cy: number,
  r: number,
  fill: string,
  o: ShapeOpts = {},
): string =>
  '<circle cx="' +
  n(cx) +
  '" cy="' +
  n(cy) +
  '" r="' +
  n(r) +
  '" fill="' +
  fill +
  '"' +
  (o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.sw ?? 1}"` : "") +
  (o.opacity !== undefined ? ` opacity="${n(o.opacity)}"` : "") +
  (o.extra ? ` ${o.extra}` : "") +
  "/>";
const poly = (pts: Array<[number, number]>): string =>
  pts.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");
const hex = (cx: number, cy: number, r: number): string =>
  poly([
    [cx, cy - r],
    [cx + r * 0.866, cy - r * 0.5],
    [cx + r * 0.866, cy + r * 0.5],
    [cx, cy + r],
    [cx - r * 0.866, cy + r * 0.5],
    [cx - r * 0.866, cy - r * 0.5],
  ]);

const PALETTE = {
  item: "#102A33",
  selected: "#F8FEFF",
  state: "#9CC5CA",
  hotkey: "#C8E4E1",
  progressText: "#FFD2B8",
  progressFill: "#0A7F98",
  progressTrack: "#0B2230",
  progressBorder: "#2F7284",
};

/** Original Open Edition artwork for the left illustration slot. No game artwork or logo is embedded. */
function openIllustration(width: number, height: number): string {
  const w = 1280;
  const defs =
    '<linearGradient id="oaBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#071B29"/><stop offset="0.55" stop-color="#0C2D3C"/><stop offset="1" stop-color="#103B49"/></linearGradient>' +
    '<radialGradient id="oaGlow"><stop offset="0" stop-color="#6BEAE3" stop-opacity="0.36"/><stop offset="0.48" stop-color="#28A4B6" stop-opacity="0.14"/><stop offset="1" stop-color="#0A2332" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="oaPulse" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#56E8E0" stop-opacity="0"/><stop offset="0.18" stop-color="#56E8E0" stop-opacity="0.62"/><stop offset="0.82" stop-color="#75F1EA" stop-opacity="0.82"/><stop offset="1" stop-color="#56E8E0" stop-opacity="0"/></linearGradient>';
  let b = "";
  b += R(0, 0, w, 1080, "url(#oaBg)");
  // Quiet pharmaceutical orbit chart: rings, radial scale, a single luminous trace.
  b += '<ellipse cx="590" cy="520" rx="560" ry="490" fill="url(#oaGlow)"/>';
  let seed = 20261221;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 86; i++) {
    const x = rnd() * w,
      y = rnd() * 1080;
    b += C(x, y, 0.7 + rnd() * 1.5, i % 9 === 0 ? "#FF9A67" : "#A0E7E3", {
      opacity: 0.18 + rnd() * 0.36,
    });
  }
  b += C(590, 522, 346, "none", { stroke: "#8CE7E1", sw: 1.3, opacity: 0.22 });
  b += C(590, 522, 328, "none", {
    stroke: "#64D8DB",
    sw: 1.2,
    opacity: 0.42,
    extra: 'stroke-dasharray="2 13"',
  });
  b += C(590, 522, 258, "none", { stroke: "#7CE4E4", sw: 1.1, opacity: 0.23 });
  b += C(590, 522, 157, "none", { stroke: "#A8F4EB", sw: 1.5, opacity: 0.32 });
  b += C(590, 522, 88, "none", { stroke: "#D7FFF8", sw: 1, opacity: 0.29 });
  for (let i = 0; i < 72; i++) {
    const a = (i * 5 * Math.PI) / 180,
      major = i % 6 === 0;
    const r0 = 359 + (major ? 0 : 6),
      r1 = 374;
    b += L(
      590 + Math.cos(a) * r0,
      522 + Math.sin(a) * r0,
      590 + Math.cos(a) * r1,
      522 + Math.sin(a) * r1,
      major ? "#9FF3EB" : "#9ADFDC",
      major ? 2 : 1.2,
      major ? 0.54 : 0.28,
    );
  }
  b +=
    '<ellipse cx="590" cy="522" rx="420" ry="142" fill="none" stroke="#63D8DF" stroke-width="1.4" opacity="0.2" transform="rotate(-16 590 522)"/>';
  b +=
    '<ellipse cx="590" cy="522" rx="420" ry="142" fill="none" stroke="#9BF1E7" stroke-width="1.3" opacity="0.18" transform="rotate(23 590 522)"/>';
  b +=
    '<ellipse cx="590" cy="522" rx="420" ry="142" fill="none" stroke="#63D8DF" stroke-width="1.1" opacity="0.15" transform="rotate(75 590 522)"/>';
  // Six-node lattice: the motif echoes the PRTS tiles without using the game logo.
  const nodes: Array<[number, number]> = [
    [438, 420],
    [520, 371],
    [602, 420],
    [684, 371],
    [766, 420],
    [602, 518],
    [520, 567],
    [438, 518],
  ];
  for (const [x, y] of nodes) {
    b += C(x, y, 8, "#88EEE9", { opacity: 0.24 });
    b += C(x, y, 3.2, "#DBFFFA", { opacity: 0.8 });
  }
  for (const [a, c] of [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [1, 6],
    [2, 5],
    [5, 6],
    [6, 7],
    [5, 2],
  ] as Array<[number, number]>) {
    const p = nodes[a],
      q = nodes[c];
    if (p && q) b += L(p[0], p[1], q[0], q[1], "#8DE9E3", 1.25, 0.19);
  }
  // The pulse line crosses the orbit chart edge-to-edge.
  b +=
    '<path d="M 78 548 H 284 L 320 522 L 350 578 L 390 488 L 438 589 L 485 367 L 521 618 L 555 510 L 598 548 H 1020" fill="none" stroke="#57E9E2" stroke-width="15" opacity="0.12" stroke-linejoin="round" stroke-linecap="round"/>';
  b +=
    '<path d="M 78 548 H 284 L 320 522 L 350 578 L 390 488 L 438 589 L 485 367 L 521 618 L 555 510 L 598 548 H 1020" fill="none" stroke="url(#oaPulse)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>';
  b += C(485, 367, 6, "#E6FFFC", { opacity: 0.96 });
  b += C(485, 367, 18, "none", { stroke: "#C4FFF8", sw: 1.1, opacity: 0.34 });
  const crosses: Array<[number, number]> = [
    [108, 246],
    [241, 203],
    [946, 251],
    [1062, 772],
    [262, 846],
    [700, 862],
  ];
  for (const [x, y] of crosses) {
    b +=
      L(x - 9, y, x + 9, y, "#9EEBE6", 1.3, 0.42) +
      L(x, y - 9, x, y + 9, "#9EEBE6", 1.3, 0.42);
  }
  b += L(42, 968, 223, 968, "#7BDDDD", 1, 0.25);
  b += L(42, 976, 150, 976, "#7BDDDD", 1, 0.17);
  b += L(1158, 96, 1238, 96, "#7BDDDD", 1, 0.25);
  b += L(1158, 104, 1215, 104, "#7BDDDD", 1, 0.17);
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '" viewBox="0 0 1280 1080"><defs>' +
    defs +
    "</defs>" +
    b +
    "</svg>"
  );
}

function titleTile(g: FrostDockResponsiveGeometry): string {
  const k = g.titleK;
  const mx = g.mx,
    colW = g.colW,
    top = g.tileTop,
    th = g.tileH;
  let out = R(mx, top, colW, th, "url(#rhTitle)", {
    rx: 5 * k,
    stroke: "#F8FFFF",
    sw: n(1.4 * k),
    opacity: 0.97,
  });
  out += '<g clip-path="url(#rhTitleClip)">';
  out +=
    '<polygon points="' +
    poly([
      [mx + colW - 246 * k, top],
      [mx + colW - 110 * k, top],
      [mx + colW - 300 * k, top + th],
      [mx + colW - 436 * k, top + th],
    ]) +
    '" fill="#1DB4CE" opacity="0.065"/>';
  out +=
    '<polygon points="' +
    poly([
      [mx + colW - 104 * k, top],
      [mx + colW - 42 * k, top],
      [mx + colW - 232 * k, top + th],
      [mx + colW - 294 * k, top + th],
    ]) +
    '" fill="#147D99" opacity="0.055"/>';
  const wx = mx + colW - 104 * k,
    wy = top + th / 2 + k;
  out +=
    '<polygon points="' +
    hex(wx, wy, 47 * k) +
    '" fill="none" stroke="#087F96" stroke-width="' +
    n(3.3 * k) +
    '" opacity="0.25"/>';
  out +=
    '<polygon points="' +
    hex(wx, wy, 28 * k) +
    '" fill="#087F96" opacity="0.085"/>';
  out +=
    '<polygon points="' +
    hex(wx - 43 * k, wy + 25 * k, 22 * k) +
    '" fill="none" stroke="#087F96" stroke-width="' +
    n(2.4 * k) +
    '" opacity="0.18"/>';
  out +=
    '<polygon points="' +
    hex(wx + 43 * k, wy + 25 * k, 22 * k) +
    '" fill="none" stroke="#087F96" stroke-width="' +
    n(2.4 * k) +
    '" opacity="0.18"/>';
  out +=
    L(wx - 17 * k, wy, wx + 17 * k, wy, "#087F96", 2.6 * k, 0.28) +
    L(wx, wy - 17 * k, wx, wy + 17 * k, "#087F96", 2.6 * k, 0.28) +
    "</g>";
  out += T(
    mx + 32 * k,
    top + 43 * k,
    "RHODES ISLAND   /   PRTS",
    Math.max(10, 17.5 * k),
    "#0A788D",
    { weight: 700, spacing: 2.7 * k },
  );
  out += T(mx + 31 * k, top + 132 * k, "终端", 86 * k, "#0B222B", {
    weight: 700,
    spacing: -1.5 * k,
  });
  out += T(mx + 229 * k, top + 103 * k, "BOOT MENU", 42 * k, "#183843", {
    family: "Rajdhani",
    weight: 600,
    spacing: 1.5 * k,
  });
  out += R(mx + 32 * k, top + 143 * k, 72 * k, 5 * k, "#FF6A2D", {
    rx: 1.2 * k,
  });
  out += T(
    mx + 230 * k,
    top + 135 * k,
    "CHOOSE A MEDIUM TO BEGIN",
    Math.max(10, 17.5 * k),
    "#426872",
    { family: "Rajdhani Medium", weight: 500, spacing: 2.5 * k },
  );
  return out;
}

async function frostArtwork(
  g: FrostDockResponsiveGeometry,
  edition: Edition,
  custom?: CustomArtwork,
): Promise<Buffer> {
  const aw = g.art.w,
    ah = g.art.h;
  if (edition === "open") {
    return rasterize(openIllustration(aw, ah));
  }
  if (edition === "custom") {
    if (!custom) throw new Error("Custom edition needs an artwork image.");
    if (!custom.transparent) {
      // Opaque upload: crop to the illustration bay with attention to the main subject.
      return sharp(custom.data)
        .rotate()
        .resize(aw, ah, {
          fit: "cover",
          position: sharp.strategy.attention,
          kernel: "lanczos3",
        })
        .flatten({ background: "#0A2231" })
        .removeAlpha()
        .png()
        .toBuffer();
    }
    // Transparent cut-out: keep the alpha, frame it like a character dossier, then let the frost melt into the dock.
    const resized = await sharp(custom.data)
      .rotate()
      .resize({
        width: Math.round(aw * 0.94),
        height: Math.round(ah * 0.94),
        fit: "inside",
        withoutEnlargement: false,
        kernel: "lanczos3",
      })
      .png()
      .toBuffer();
    const meta = await sharp(resized).metadata();
    const dw = meta.width ?? aw,
      dh = meta.height ?? ah;
    return sharp({
      create: {
        width: aw,
        height: ah,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([
        {
          input: resized,
          left: Math.round((aw - dw) / 2),
          top: Math.round((ah - dh) * 0.46),
        },
      ])
      .png()
      .toBuffer();
  }
  const file = path.join(
    ROOT,
    process.env.ARKNIGHTS_ARCHIVE_ART_DIR ?? "private/archive-art",
    "amiya-archive-a.png",
  );
  const source = await readFile(file);
  return sharp(source)
    .extract({ left: 640, top: 0, width: 1280, height: 1080 })
    .resize(aw, ah, { kernel: "lanczos3" })
    .png()
    .toBuffer();
}

async function frostBackground(
  _spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition,
  custom?: CustomArtwork,
): Promise<Buffer> {
  const g = frostDockResponsiveGeometry(layout.width, layout.height),
    s = g.s,
    k = g.titleK;
  const fade0 = g.fade0,
    fade1 = g.fade1;
  const defs =
    '<linearGradient id="rhBg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0A2231"/><stop offset="0.58" stop-color="#102F40"/><stop offset="1" stop-color="#123749"/></linearGradient>' +
    '<radialGradient id="rhHalo"><stop offset="0" stop-color="#6AE6E5" stop-opacity="0.34"/><stop offset="0.6" stop-color="#2B8BA3" stop-opacity="0.13"/><stop offset="1" stop-color="#0C2635" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="rhFade" x1="' +
    fade0 +
    '" y1="0" x2="' +
    fade1 +
    '" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#0D2A3A" stop-opacity="0"/><stop offset="0.5" stop-color="#0D2B3B" stop-opacity="0.6"/><stop offset="1" stop-color="#102F40" stop-opacity="1"/></linearGradient>' +
    '<linearGradient id="rhTitle" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.97"/><stop offset="0.6" stop-color="#ECF7F3" stop-opacity="0.94"/><stop offset="1" stop-color="#CDE7E4" stop-opacity="0.9"/></linearGradient>' +
    '<pattern id="rhDots" width="' +
    n(24 * k) +
    '" height="' +
    n(24 * k) +
    '" patternUnits="userSpaceOnUse"><circle cx="' +
    n(1.3 * k) +
    '" cy="' +
    n(1.3 * k) +
    '" r="' +
    n(1.25 * k) +
    '" fill="#A1E4E3" opacity="0.16"/></pattern>' +
    '<clipPath id="rhTitleClip"><rect x="' +
    g.mx +
    '" y="' +
    g.tileTop +
    '" width="' +
    g.colW +
    '" height="' +
    g.tileH +
    '" rx="' +
    n(5 * k) +
    '"/></clipPath>' +
    '<linearGradient id="rhShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06131D" stop-opacity="0"/><stop offset="1" stop-color="#06131D" stop-opacity="0.54"/></linearGradient>';
  // The ultrawide composition insets the original vector art from the left edge.
  // Feather that edge so the illustration's own gradient never shows a hard seam.
  const artMask =
    edition === "open" && g.art.x > 0
      ? '<linearGradient id="rhArtIn" x1="' +
        g.art.x +
        '" y1="0" x2="' +
        (g.art.x + Math.round(150 * s)) +
        '" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000000"/><stop offset="1" stop-color="#ffffff"/></linearGradient>' +
        '<mask id="rhArtMask" maskUnits="userSpaceOnUse" x="' +
        n(g.art.x) +
        '" y="' +
        n(g.art.y) +
        '" width="' +
        n(g.art.w) +
        '" height="' +
        n(g.art.h) +
        '"><rect x="' +
        n(g.art.x) +
        '" y="' +
        n(g.art.y) +
        '" width="' +
        n(g.art.w) +
        '" height="' +
        n(g.art.h) +
        '" fill="url(#rhArtIn)"/></mask>'
      : "";
  let b = R(0, 0, layout.width, layout.height, "url(#rhBg)");
  b +=
    '<ellipse cx="' +
    n(g.mx + g.colW * 0.56) +
    '" cy="' +
    n(layout.height * 0.37) +
    '" rx="' +
    n(600 * k) +
    '" ry="' +
    n(500 * k) +
    '" fill="url(#rhHalo)"/>';
  b += R(
    g.mx - 50 * k,
    0,
    layout.width - g.mx + 50 * k,
    layout.height,
    "url(#rhDots)",
    { opacity: 0.7 },
  );
  if (g.markY !== null) {
    const markX = g.mx + g.colW * 0.63,
      markY = n(g.markY);
    b += C(markX, markY, 126 * k, "none", {
      stroke: "#9FE8E4",
      sw: n(1.3 * k),
      opacity: 0.11,
    });
    b += C(markX, markY, 94 * k, "none", {
      stroke: "#9FE8E4",
      sw: n(1.3 * k),
      opacity: 0.09,
      extra: `stroke-dasharray="${n(5 * k)} ${n(13 * k)}"`,
    });
    b +=
      '<polygon points="' +
      hex(markX, markY, 96 * k) +
      '" fill="none" stroke="#9FE8E4" stroke-width="' +
      n(1.6 * k) +
      '" opacity="0.11"/>';
  }
  const art = await frostArtwork(g, edition, custom);
  b +=
    '<image x="' +
    g.art.x +
    '" y="' +
    g.art.y +
    '" width="' +
    g.art.w +
    '" height="' +
    g.art.h +
    '"' +
    (artMask ? ' mask="url(#rhArtMask)"' : "") +
    ' href="data:image/png;base64,' +
    art.toString("base64") +
    '"/>';
  b += R(
    fade0 - 100 * k,
    0,
    layout.width - (fade0 - 100 * k),
    layout.height,
    "url(#rhFade)",
  );
  b += R(fade1, 0, layout.width - fade1, layout.height, "url(#rhBg)");
  b += R(fade0, 0, layout.width - fade0, layout.height, "url(#rhFade)");
  b += R(0, layout.height - 155 * s, layout.width, 155 * s, "url(#rhShade)");
  b += titleTile(g);
  b += R(g.strip.x, g.strip.y, g.strip.w, g.strip.h, "#061924", {
    rx: 4 * k,
    opacity: 0.78,
    stroke: "#386172",
    sw: k,
  });
  b += R(g.hotkey.x, g.strip.y + 5 * k, 46 * k, 3 * k, "#45D3E6", {
    rx: 1.5 * k,
    opacity: 0.95,
  });
  return sharp(
    rasterize(svgDoc(layout.width, layout.height, b, defs + artMask)),
  )
    .flatten({ background: "#0A2231" })
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toBuffer();
}

function itemMasterSvg(opaque = false): string {
  const w = 664,
    h = 86;
  // At 640x480 GRUB drops semi-transparent normal item pixmaps; keep the
  // rounded silhouette but make the ice-tile fill opaque for that tier.
  const stopOpacity = opaque ? "1" : "0.95";
  const defs = `<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity="${stopOpacity}"/><stop offset="0.5" stop-color="#F0F8F5" stop-opacity="${opaque ? "1" : "0.91"}"/><stop offset="1" stop-color="#D5EBE8" stop-opacity="${opaque ? "1" : "0.86"}"/></linearGradient><clipPath id="clip"><rect x="0.7" y="0.7" width="662.6" height="84.6" rx="5"/></clipPath>`;
  let b = R(0.7, 0.7, w - 1.4, h - 1.4, "url(#g)", {
    rx: 5,
    stroke: "#F5FFFF",
    sw: 1.2,
  });
  b += '<g clip-path="url(#clip)">';
  b +=
    '<polygon points="493,0 546,0 426,86 373,86" fill="#0D7D96" opacity="0.045"/>';
  b +=
    '<polygon points="' +
    hex(573, 43, 34) +
    '" fill="none" stroke="#0B6F86" stroke-width="2.6" opacity="0.095"/>';
  b +=
    '<polygon points="' +
    hex(573, 43, 18) +
    '" fill="#0B6F86" opacity="0.04"/></g>';
  b += R(1.8, 1.6, w - 3.6, 2.2, "#FFFFFF", { opacity: 0.52, rx: 1.1 });
  b += R(17, 22, 4, 42, "#159CB5", { rx: 2, opacity: 0.8 });
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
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
    b +
    "</svg>"
  );
}
function selectMasterSvg(): string {
  const w = 664,
    h = 86;
  const defs =
    '<linearGradient id="g" x1="0" y1="0" x2="1" y2="0.55"><stop offset="0" stop-color="#1FC9E4"/><stop offset="0.48" stop-color="#0BAED1"/><stop offset="1" stop-color="#0788B2"/></linearGradient><clipPath id="clip"><rect x="0.7" y="0.7" width="662.6" height="84.6" rx="5"/></clipPath>';
  let b = R(0.7, 0.7, w - 1.4, h - 1.4, "url(#g)", {
    rx: 5,
    stroke: "#A6F1FC",
    sw: 1.2,
  });
  b += '<g clip-path="url(#clip)">';
  b +=
    '<polygon points="502,0 604,0 486,86 384,86" fill="#00364A" opacity="0.19"/><polygon points="608,0 684,0 568,86 492,86" fill="#E7FCFF" opacity="0.09"/><polygon points="380,0 395,0 277,86 262,86" fill="#E7FCFF" opacity="0.1"/>';
  b +=
    '<polygon points="' +
    hex(575, 43, 35) +
    '" fill="none" stroke="#E8FDFF" stroke-width="3" opacity="0.12"/></g>';
  b += R(14, 12, 7, 62, "#FF6A2D", { rx: 1.5 });
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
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
    b +
    "</svg>"
  );
}
function terminalMasterSvg(): string {
  const w = 260,
    h = 220;
  const defs =
    '<linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E2E3E" stop-opacity="0.95"/><stop offset="0.45" stop-color="#08202D" stop-opacity="0.95"/><stop offset="1" stop-color="#05151F" stop-opacity="0.96"/></linearGradient>';
  let b = R(1, 1, w - 2, h - 2, "url(#tg)", {
    rx: 16,
    stroke: "#3CB6CC",
    sw: 1.4,
  });
  b += R(5, 5, w - 10, h - 10, "none", {
    rx: 12.5,
    stroke: "#5AD7E8",
    sw: 1,
    opacity: 0.16,
  });
  b += R(22, 3.2, w - 44, 2.6, "#BFF7FF", { opacity: 0.16, rx: 1.3 });
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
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
    b +
    "</svg>"
  );
}
function sliderMasterSvg(): string {
  const w = 10,
    h = 28;
  const defs =
    '<linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9F7FF"/><stop offset="0.35" stop-color="#35D7EC"/><stop offset="0.75" stop-color="#14B1D2"/><stop offset="1" stop-color="#0C8DB0"/></linearGradient>';
  let b = R(0.6, 0.6, w - 1.2, h - 1.2, "url(#sg)", {
    rx: 4.4,
    stroke: "#D6FCFF",
    sw: 1,
    opacity: 0.95,
  });
  b += R(2.6, 2.2, w - 5.2, 1.6, "#FFFFFF", { opacity: 0.5, rx: 0.8 });
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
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
    b +
    "</svg>"
  );
}

async function scaledMaster(
  svg: string,
  aw: number,
  ah: number,
  w: number,
  h: number,
): Promise<Buffer> {
  return Buffer.from(
    rasterize(
      svg.replace(
        'width="' +
          aw +
          '" height="' +
          ah +
          '" viewBox="0 0 ' +
          aw +
          " " +
          ah +
          '"',
        'width="' +
          w +
          '" height="' +
          h +
          '" viewBox="0 0 ' +
          aw +
          " " +
          ah +
          '"',
      ),
    ),
  );
}
const NINE = ["nw", "n", "ne", "w", "c", "e", "sw", "s", "se"] as const;
async function cutNine(
  assets: Map<string, Buffer>,
  prefix: string,
  master: Buffer,
  w: number,
  h: number,
  cuts: { l: number; r: number; t: number; b: number },
): Promise<void> {
  const { l, r, t, b } = cuts,
    cw = w - l - r,
    ch = h - t - b;
  const boxes: Record<(typeof NINE)[number], [number, number, number, number]> =
    {
      nw: [0, 0, l, t],
      n: [l, 0, cw, t],
      ne: [w - r, 0, r, t],
      w: [0, t, l, ch],
      c: [l, t, cw, ch],
      e: [w - r, t, r, ch],
      sw: [0, h - b, l, b],
      s: [l, h - b, cw, b],
      se: [w - r, h - b, r, b],
    };
  for (const name of NINE) {
    const [left, top, width, height] = boxes[name];
    assets.set(
      `${prefix}_${name}.png`,
      await sharp(master)
        .extract({ left, top, width, height })
        .png({ compressionLevel: 9 })
        .toBuffer(),
    );
  }
}

async function frostAssets(layout: ThemeLayout): Promise<Map<string, Buffer>> {
  const g = frostDockResponsiveGeometry(layout.width, layout.height),
    s = layout.height / 1080,
    a = new Map<string, Buffer>();
  let itemMaster = await scaledMaster(
    itemMasterSvg(layout.height <= 480),
    664,
    86,
    g.colW,
    g.cardH,
  );
  if (layout.height <= 480) {
    // Resampling leaves interior alpha at 248; GRUB 2.12 only paints these
    // tiny normal-item slices reliably at full opacity. Restore alpha=255
    // inside the tile while retaining the anti-aliased rounded corners.
    const raw = await sharp(itemMaster)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (let i = 3; i < raw.data.length; i += 4)
      if (raw.data[i]! >= 200) raw.data[i] = 255;
    itemMaster = await sharp(raw.data, { raw: raw.info }).png().toBuffer();
  }
  await cutNine(a, "item", itemMaster, g.colW, g.cardH, {
    l: g.border,
    r: g.border,
    t: g.border,
    b: g.border,
  });
  await cutNine(
    a,
    "select",
    await scaledMaster(selectMasterSvg(), 664, 86, g.colW, g.cardH),
    g.colW,
    g.cardH,
    { l: g.border, r: g.border, t: g.border, b: g.border },
  );
  const tw = Math.round(260 * s),
    th = Math.round(220 * s),
    b = g.terminalBorder;
  await cutNine(
    a,
    "terminal_box",
    await scaledMaster(terminalMasterSvg(), 260, 220, tw, th),
    tw,
    th,
    { l: b, r: b, t: b, b },
  );
  const sw = g.scrollbarWidth,
    sh = g.sliderHeight,
    nH = Math.max(3, Math.round(8 * s));
  const slider = await scaledMaster(sliderMasterSvg(), 10, 28, sw, sh);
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
      .extract({ left: 0, top: nH, width: sw, height: sh - 2 * nH })
      .png()
      .toBuffer(),
  );
  a.set(
    "slider_s.png",
    await sharp(slider)
      .extract({ left: 0, top: sh - nH, width: sw, height: nH })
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

/** FROST DOCK: translucent cool-white tiles beside a full-height illustration. */
export async function renderFrostDock(
  spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition = "open",
  custom?: CustomArtwork,
): Promise<RenderedTheme> {
  return {
    background: await frostBackground(spec, layout, edition, custom),
    assets: await frostAssets(layout),
  };
}
export { PALETTE as frostColors };
