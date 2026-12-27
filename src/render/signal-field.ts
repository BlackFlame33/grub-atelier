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
import { signalTerrain, terrainContours } from "./topography";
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

const STAGE_COLORS: [string, string, string] = [
  "#191919",
  "#141414",
  "#101010",
];

/**
 * Open Edition field plate: a survey cut of a fixed terrain model. The disc
 * carries nested isolines instead of a logo or a fictional emblem; the yellow
 * ring around it is the single signal accent. Contours are original procedural
 * vector artwork and never depend on official game illustrations.
 */
function openSignalField(plan: SignalFieldPlan): string {
  const { cx, cy, radius } = plan.emblem;
  const s = plan.s;
  const span = radius * 2.56;
  const grid = Math.max(24, Math.min(72, Math.round(radius / 9)));
  const contours = terrainContours({
    x: cx - span / 2,
    y: cy - span / 2,
    width: span,
    height: span,
    cols: grid,
    rows: grid,
    levels: 16,
    field: signalTerrain,
    indexEvery: 4,
  });
  const lineWidth = Math.max(0.75, 1.05 * s);
  let out = '<g clip-path="url(#openFieldClip)">';
  out += R(cx - radius, cy - radius, radius * 2, radius * 2, "#171717");
  out +=
    LINE(cx - radius, cy, cx + radius, cy, "#CFCFCF", lineWidth, 0.16) +
    LINE(cx, cy - radius, cx, cy + radius, "#CFCFCF", lineWidth, 0.16);
  for (const contour of contours) {
    out +=
      '<path d="' +
      contour.d +
      '" fill="none" stroke="' +
      (contour.index ? "#D9D9D9" : "#FFFFFF") +
      '" stroke-width="' +
      n(contour.index ? lineWidth * 1.8 : lineWidth) +
      '" stroke-linecap="round" opacity="' +
      (contour.index ? 0.46 : 0.24) +
      '"/>';
  }
  out += "</g>";
  out += C(
    cx,
    cy,
    radius,
    "none",
    `stroke="#CFCFCF" stroke-opacity="0.62" stroke-width="${n(Math.max(0.9, 1.5 * s))}"`,
  );
  return out;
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
  const E = plan.emblem;
  const defs: string[] = [];
  defs.push(
    '<linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FAFAFA"/><stop offset="0.55" stop-color="#F2F2F2"/><stop offset="1" stop-color="#D9D9D9"/></linearGradient>',
  );
  defs.push(
    '<radialGradient id="paperGlow" cx="0.22" cy="0.1" r="0.85"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0.55"/><stop offset="0.55" stop-color="#FFFFFF" stop-opacity="0.12"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>',
  );
  defs.push(
    '<linearGradient id="keyway" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFA00"/><stop offset="0.58" stop-color="#F2E200"/><stop offset="1" stop-color="#D9C700"/></linearGradient>',
  );
  defs.push(
    '<linearGradient id="stage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' +
      STAGE_COLORS[0] +
      '"/><stop offset="0.46" stop-color="' +
      STAGE_COLORS[1] +
      '"/><stop offset="1" stop-color="' +
      STAGE_COLORS[2] +
      '"/></linearGradient>',
  );
  defs.push(
    '<clipPath id="paperClip"><polygon points="' +
      P(paperPoly) +
      '"/></clipPath><clipPath id="stageClip"><polygon points="' +
      P(stagePoly) +
      '"/></clipPath><clipPath id="openFieldClip"><circle cx="' +
      n(E.cx) +
      '" cy="' +
      n(E.cy) +
      '" r="' +
      n(E.radius) +
      '"/></clipPath>',
  );
  defs.push(
    '<linearGradient id="topFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101010" stop-opacity="0.72"/><stop offset="0.55" stop-color="#101010" stop-opacity="0.28"/><stop offset="1" stop-color="#101010" stop-opacity="0"/></linearGradient>',
  );
  defs.push(
    '<linearGradient id="botFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101010" stop-opacity="0"/><stop offset="0.55" stop-color="#101010" stop-opacity="0.26"/><stop offset="1" stop-color="#101010" stop-opacity="0.88"/></linearGradient>',
  );
  defs.push(
    '<radialGradient id="capScrim"><stop offset="0" stop-color="#101010" stop-opacity="0.84"/><stop offset="0.55" stop-color="#101010" stop-opacity="0.55"/><stop offset="1" stop-color="#101010" stop-opacity="0"/></radialGradient>',
  );
  defs.push(
    '<radialGradient id="vignette"><stop offset="0" stop-color="#101010" stop-opacity="0"/><stop offset="0.62" stop-color="#101010" stop-opacity="0"/><stop offset="1" stop-color="#101010" stop-opacity="0.52"/></radialGradient>',
  );
  const b: string[] = [];
  b.push(R(0, 0, W, H, "url(#paper)"));
  let ruler = "";
  for (let i = 0; i <= 22; i++) {
    const yy = s * (320 + i * 24),
      major = i % 4 === 0;
    ruler += LINE(
      50 * s,
      yy,
      (major ? 68 : 60) * s,
      yy,
      "#191919",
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
    ruler +
      '<path d="M ' +
      n(70 * s) +
      " " +
      n(314 * s) +
      " V " +
      n(862 * s) +
      '" fill="none" stroke="#191919" stroke-opacity="0.18" stroke-width="' +
      n(Math.max(0.5, s)) +
      '"/></g>',
  );
  b.push('<polygon points="' + P(bandPoly) + '" fill="url(#keyway)"/>');
  b.push(LINE(bt + s, 0, bb + s, H, "#FFFFFF", Math.max(0.7, 1.3 * s), 0.22));
  b.push(
    '<polygon points="' +
      P(stagePoly) +
      '" fill="url(#stage)"/><g clip-path="url(#stageClip)">',
  );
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
    '<g clip-path="url(#stageClip)"><g fill="none">' +
      C(
        ring.cx,
        ring.cy,
        ring.r,
        "none",
        'stroke="#CFCFCF" stroke-opacity="0.22" stroke-width="' +
          n(Math.max(0.6, 1.2 * q)) +
          '"',
      ) +
      C(
        ring.cx,
        ring.cy,
        ring.r - 20 * q,
        "none",
        'stroke="#CFCFCF" stroke-opacity="0.24" stroke-width="' +
          n(Math.max(0.5, 1.1 * q)) +
          '" stroke-dasharray="' +
          n(1.5 * q) +
          " " +
          n(8.5 * q) +
          '"',
      ) +
      "</g>",
  );
  for (let i = 0; i < 24; i++) {
    const ang = i * 15,
      major = i % 3 === 0;
    const [x1, y1] = polar(ring.cx, ring.cy, ring.r + 2 * q, ang),
      [x2, y2] = polar(ring.cx, ring.cy, ring.r + (major ? 13 : 6) * q, ang);
    b.push(
      LINE(
        x1,
        y1,
        x2,
        y2,
        "#CFCFCF",
        Math.max(0.5, (major ? 1.25 : 0.85) * q),
        major ? 0.34 : 0.18,
      ),
    );
  }
  b.push(
    '<path d="' +
      arcPath(ring.cx, ring.cy, ring.r, -74, -18) +
      '" fill="none" stroke="#FFFA00" stroke-width="' +
      n(Math.max(1.2, 2.4 * q)) +
      '" stroke-linecap="round"/><path d="' +
      arcPath(ring.cx, ring.cy, ring.r, -8, 4) +
      '" fill="none" stroke="#FFFA00" stroke-width="' +
      n(Math.max(1.8, 5 * q)) +
      '" stroke-linecap="round"/>',
  );
  b.push("</g>");
  if (edition === "open") {
    b.push(openSignalField(plan));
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
      LINE(bt + kw, 0, bb + kw, H, "#F2E200", 1, 0.32) +
      "</g>",
  );
  const tg = plan.tag,
    ti = plan.title,
    sb = plan.sub,
    hs = plan.hotkeySquare,
    ch = plan.chip,
    pl = plan.plate;
  b.push(
    R(tg.x, tg.y, tg.w, tg.h, "#171717", { rx: 2 }) +
      R(tg.markX, tg.markY, tg.markSize, tg.markSize, "#F2E200"),
  );
  b.push(
    T(
      tg.textX,
      tg.textY,
      "ENDFIELD INDUSTRIES   //   FIELD TERMINAL",
      tg.fontPx,
      "#F2F2F2",
      { family: "Saira", weight: 600, spacing: tg.spacing },
    ),
  );
  b.push(
    T(ti.x, ti.y, "ENDFIELD", ti.fontPx, "#191919", {
      family: "Saira",
      weight: 800,
      spacing: ti.spacing,
    }),
  );
  b.push(
    T(sb.x, sb.y, "协议终端", sb.fontPx, "#191919", {
      weight: 700,
      spacing: sb.spacing,
    }) + R(sb.barX, sb.barY, sb.barW, sb.barH, "#F2E200"),
  );
  b.push(
    T(sb.protoX, sb.protoY, "PROTOCOL", sb.protoFontPx, "#191919", {
      family: "Saira",
      weight: 600,
      spacing: sb.protoSpacing,
    }) +
      T(sb.terminalX, sb.protoY, "TERMINAL", sb.protoFontPx, "#5E5E5E", {
        family: "Saira",
        weight: 600,
        spacing: sb.protoSpacing,
      }),
  );
  b.push(R(hs.x, hs.y, hs.size, hs.size, "#F2E200"));
  b.push(
    R(ch.x, ch.y, ch.w, ch.h, "#171717", {
      rx: 2,
      opacity: 0.84,
      stroke: "#CFCFCF",
      sw: Math.max(0.6, 0.9 * s),
    }) + R(ch.markX, ch.markY, ch.markW, ch.markH, "#F2E200"),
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
    T(ch.textX, ch.textY, "SIGNAL FIELD  //  " + plate, ch.fontPx, "#F2F2F2", {
      family: "Saira",
      weight: 600,
      spacing: ch.spacing,
      opacity: 0.84,
    }),
  );
  const rec = plan.record;
  b.push(
    T(
      rec.rightX,
      rec.y,
      "SIGNAL ARCHIVE  //  " + record,
      rec.fontPx,
      "#F2F2F2",
      {
        family: "Saira",
        weight: 600,
        spacing: rec.spacing,
        anchor: "end",
        opacity: 0.72,
      },
    ),
  );
  b.push(
    LINE(
      rec.lineX1,
      rec.lineY,
      rec.lineX2,
      rec.lineY,
      "#D9D9D9",
      Math.max(0.6, s),
      0.28,
    ) + R(rec.squareX, rec.squareY, rec.squareSize, rec.squareSize, "#F2E200"),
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
    T(pl.noX, pl.noY, plateNo, pl.noFontPx, "#F2F2F2", {
      family: "Saira",
      weight: 800,
      anchor: "end",
      spacing: 0,
    }) +
      T(pl.labelX, pl.labelY, plateLabel, pl.labelFontPx, "#D9D9D9", {
        family: "Saira",
        weight: 600,
        anchor: "end",
        spacing: pl.labelSpacing,
        opacity: 0.65,
      }),
  );
  return sharp(rasterize(svgAt(W, H, defs.join(""), b.join(""))))
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}
function itemMasterSvg(plan: SignalFieldPlan): string {
  const defs =
    '<linearGradient id="ifill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F2F2F2"/></linearGradient>';
  let s =
    '<rect x="1.25" y="1.25" width="763.5" height="83.5" rx="6" fill="url(#ifill)" stroke="#CFCFCF" stroke-width="1.5"/>';
  s +=
    '<rect x="29" y="25" width="4" height="36" rx="2" fill="#D9D9D9"/><rect x="30.1" y="27" width="1.8" height="32" rx="0.9" fill="#5E5E5E"/>';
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
  const defs =
    '<linearGradient id="sfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFA00"/><stop offset="1" stop-color="#F2E200"/></linearGradient>';
  let s =
    '<rect x="1.25" y="1.25" width="763.5" height="83.5" rx="6" fill="url(#sfill)" stroke="#B8A800" stroke-width="1.5"/>';
  // The unselected slate bar becomes a forward-pointing triangle in the same
  // slot, keeping the active row legible as a command rather than a back arrow.
  s += '<path d="M 22 25 L 34 43 L 22 61 Z" fill="#191919"/>';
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
    '<rect x="2" y="2" width="1342" height="916" rx="6" fill="url(#tfill)"/><rect x="2" y="2" width="1342" height="916" rx="6" fill="none" stroke="#CFCFCF" stroke-width="1.4"/><rect x="16" y="12" width="8" height="8" rx="1" fill="#F2E200"/>';
  s +=
    '<text x="40" y="23" font-family="IBM Plex Mono" font-size="' +
    n(tf) +
    '" font-weight="500" fill="#D9D9D9" letter-spacing="' +
    n(ts) +
    '" opacity="0.82">ENDFIELD // FIELD CONSOLE</text><text x="1306" y="23" font-family="IBM Plex Mono" font-size="' +
    n(ef) +
    '" font-weight="500" fill="#D9D9D9" letter-spacing="' +
    n(ts) +
    '" opacity="0.56" text-anchor="end">ESC = RETURN</text><path d="M 16 884 H 1330" fill="none" stroke="#CFCFCF" stroke-opacity="0.24" stroke-width="1"/><rect x="16" y="893" width="34" height="4" rx="2" fill="#F2E200" opacity="0.78"/><rect x="56" y="893" width="8" height="4" rx="2" fill="#F2E200" opacity="0.42"/><rect x="70" y="893" width="8" height="4" rx="2" fill="#F2E200" opacity="0.22"/>';
  const defs =
    '<linearGradient id="tfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#212121"/><stop offset="0.4" stop-color="#171717"/><stop offset="1" stop-color="#101010"/></linearGradient>';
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
    '<linearGradient id="sgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFA00"/><stop offset="0.065" stop-color="#F2E200"/><stop offset="0.93" stop-color="#F2E200"/><stop offset="1" stop-color="#D9C700"/></linearGradient>';
  const body =
    '<rect x="0" y="0" width="10" height="80" rx="5" fill="url(#sgrad)"/><rect x="1.4" y="8" width="1.2" height="64" rx="0.6" fill="#FFFFFF" opacity="0.34"/><path d="M 8.2 8 V 72" fill="none" stroke="#918800" stroke-width="0.9" opacity="0.45"/>';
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

/** SIGNAL FIELD: concrete paper, a neutral charcoal field, and one signal-yellow action. */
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
