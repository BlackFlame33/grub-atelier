import sharp from "sharp";
import type { Edition, ThemeLayout, ThemeSpec } from "../core/types";
import { archiveFile } from "./rhodes";
import { namedSlices, sliceMaster } from "./slices";
import {
  circle,
  fmt,
  line,
  polygon,
  rasterize,
  rect,
  rgba,
  svgDoc,
  text,
} from "./svg";
import type { RenderedTheme } from "./types";

function openEmblem(
  cx: number,
  cy: number,
  R: number,
  s: number,
  p: ThemeSpec["palette"],
): string {
  const u = (n: number) => fmt(n * s);
  let b = `<g clip-path="url(#discClip)">`;
  b += `<rect x="${cx - R}" y="${cy - R}" width="${2 * R}" height="${2 * R}" fill="url(#dialLines)"/>`;
  // Orbital tracks.
  b += circle(
    cx + 16 * s,
    cy - 28 * s,
    R * 0.72,
    "none",
    `stroke="${rgba(p.ink, 0.25)}" stroke-width="${u(1.6)}" transform="rotate(-24 ${cx} ${cy})" stroke-dasharray="${u(4)} ${u(13)}"`,
  );
  b += `<ellipse cx="${cx + 16 * s}" cy="${cy - 28 * s}" rx="${u(258)}" ry="${u(102)}" fill="none" stroke="${rgba(p.bone, 0.24)}" stroke-width="${u(1.5)}" transform="rotate(-26 ${cx} ${cy})"/>`;
  b += `<ellipse cx="${cx + 16 * s}" cy="${cy - 28 * s}" rx="${u(290)}" ry="${u(138)}" fill="none" stroke="${rgba(p.ink, 0.19)}" stroke-width="${u(1.3)}" transform="rotate(28 ${cx} ${cy})"/>`;
  // Distant rust moon and its thin ring.
  b += circle(cx + 174 * s, cy - 133 * s, 34 * s, p.accent);
  b += circle(
    cx + 174 * s,
    cy - 133 * s,
    34 * s,
    "none",
    `stroke="${rgba(p.bone, 0.35)}" stroke-width="${u(1.2)}"`,
  );
  b += `<ellipse cx="${cx + 174 * s}" cy="${cy - 133 * s}" rx="${u(61)}" ry="${u(15)}" fill="none" stroke="${rgba(p.primary, 0.85)}" stroke-width="${u(2.2)}" transform="rotate(-24 ${cx + 174 * s} ${cy - 133 * s})"/>`;
  // Scattered survey points.
  const dots: Array<[number, number, number]> = [
    [-252, -130, 2.4],
    [-196, -82, 1.5],
    [-214, 38, 1.8],
    [72, -192, 2.1],
    [236, -52, 2.3],
    [122, -151, 1.5],
    [-110, -166, 1.7],
    [256, 26, 1.4],
  ];
  for (const [x, y, r] of dots) {
    b += circle(cx + x * s, cy + y * s, r * s, rgba(p.primary, 0.78));
  }
  // A four-point survey star: the original emblem of the Open Edition plate.
  const sx = cx + 18 * s;
  const sy = cy - 34 * s;
  const star: Array<[number, number]> = [
    [0, -204],
    [23, -23],
    [180, 0],
    [20, 19],
    [8, 146],
    [-17, 19],
    [-148, 0],
    [-18, -20],
  ].map(([x, y]) => [sx + (x ?? 0) * s, sy + (y ?? 0) * s]);
  b += polygon(
    star as Array<[number, number]>,
    p.primary,
    `stroke="${rgba(p.ink, 0.4)}" stroke-width="${u(1.5)}" stroke-linejoin="round"`,
  );
  b += polygon(
    [
      [sx, sy - 104 * s],
      [sx + 12 * s, sy],
      [sx + 4 * s, sy + 70 * s],
      [sx - 12 * s, sy],
      [sx - 4 * s, sy - 68 * s],
    ],
    rgba(p.bone, 0.38),
  );
  b += circle(sx, sy, 11 * s, p.accent);
  // Three ridges: pale haze, shadowed teal, and near graphite.
  b += `<path d="${ridge(
    cx,
    cy,
    s,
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
  )}" fill="${rgba(p.bone, 0.23)}"/>`;
  b += `<path d="${ridge(
    cx,
    cy,
    s,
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
  )}" fill="${rgba(p.ink, 0.58)}"/>`;
  b += `<path d="${ridge(
    cx,
    cy,
    s,
    [402, 176],
    [
      [-350, 176],
      [-320, 136],
      [-272, 152],
      [-214, 124],
      [-178, 144],
      [-128, 112],
      [-88, 146],
      [-38, 106],
      [8, 150],
      [46, 122],
      [92, 166],
      [136, 132],
      [184, 146],
      [232, 108],
      [280, 146],
      [328, 132],
      [352, 164],
    ],
  )}" fill="${rgba(p.ink, 0.92)}"/>`;
  b += `</g>`;
  return b;
}

function ridge(
  cx: number,
  cy: number,
  s: number,
  base: [number, number],
  pts: number[][],
): string {
  let d = `M ${fmt(cx - base[0] * s)} ${fmt(cy + base[1] * s)} L ${fmt(cx + base[0] * s)} ${fmt(cy + base[1] * s)}`;
  for (let i = pts.length - 1; i >= 0; i--) {
    const pt = pts[i];
    if (!pt) continue;
    d += ` L ${fmt(cx + (pt[0] ?? 0) * s)} ${fmt(cy + (pt[1] ?? 0) * s)}`;
  }
  return `${d} Z`;
}

function graphicBase(
  spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition,
): string {
  const { width: W, height: H } = layout;
  const s = W / 1920;
  const p = spec.palette;
  const u = (n: number) => fmt(n * s);
  const cx = 1494 * s;
  const cy = 472 * s;
  const R = 322 * s;
  const topEdge = 1006 * s;
  const bottomEdge = 968 * s;
  const defs = `<radialGradient id="rfield" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(820 * s)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2C3323"/><stop offset="0.55" stop-color="#20251A"/><stop offset="1" stop-color="${p.ink}"/></radialGradient>
    <radialGradient id="discGlow"><stop offset="0.5" stop-color="${p.cool}" stop-opacity="0"/><stop offset="0.76" stop-color="${p.cool}" stop-opacity="0.20"/><stop offset="1" stop-color="${p.cool}" stop-opacity="0"/></radialGradient>
    <radialGradient id="tealDisc" cx="34%" cy="24%" r="92%"><stop offset="0" stop-color="#52C7AF"/><stop offset="0.43" stop-color="#2B998D"/><stop offset="1" stop-color="#145550"/></radialGradient>
    <pattern id="dialLines" width="100%" height="${u(9)}" patternUnits="userSpaceOnUse"><rect width="100%" height="${u(1.2)}" fill="${rgba(p.ink, 0.12)}"/></pattern>
    <linearGradient id="leftPanel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#11140E"/><stop offset="0.46" stop-color="#1A1E15"/><stop offset="1" stop-color="#1E2319"/></linearGradient>
    <radialGradient id="warmGlow"><stop offset="0" stop-color="${p.primary}" stop-opacity="0.115"/><stop offset="1" stop-color="${p.primary}" stop-opacity="0"/></radialGradient>
    <pattern id="blueprint" width="${u(48)}" height="${u(48)}" patternUnits="userSpaceOnUse"><path d="M ${u(48)} 0 L 0 0 0 ${u(48)}" fill="none" stroke="${p.primary}" stroke-opacity="0.075" stroke-width="${u(1.1)}"/></pattern>
    <pattern id="grain" width="${u(6)}" height="${u(6)}" patternUnits="userSpaceOnUse"><circle cx="${u(1.5)}" cy="${u(1.5)}" r="${u(0.9)}" fill="${p.ink}"/></pattern>
    <clipPath id="discClip"><circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(R)}"/></clipPath>
    <clipPath id="leftClip"><polygon points="0,0 ${fmt(topEdge)},0 ${fmt(bottomEdge)},${H} 0,${H}"/></clipPath>`;
  let b = rect(0, 0, W, H, p.ink);
  b += rect(0, 0, W, H, "url(#rfield)");
  // Right field: survey plate halo, dial and datum marks.
  b += `<ellipse cx="${fmt(cx + 8 * s)}" cy="${fmt(cy + 24 * s)}" rx="${fmt((R + 100 * s) * 1.48)}" ry="${fmt((R + 96 * s) * 1.08)}" fill="${rgba(p.accent, 0.09)}" transform="rotate(-19 ${cx} ${cy})"/>`;
  b += `<ellipse cx="${fmt(cx - 18 * s)}" cy="${fmt(cy + 54 * s)}" rx="${fmt((R + 96 * s) * 1.25)}" ry="${fmt((R + 74 * s) * 0.98)}" fill="${rgba(p.primary, 0.07)}" transform="rotate(22 ${cx} ${cy})"/>`;
  b += circle(cx, cy, R * 1.62, "url(#discGlow)");
  b += circle(cx, cy, R, "url(#tealDisc)");
  b +=
    edition === "open"
      ? openEmblem(cx, cy, R, s, p)
      : `<g clip-path="url(#discClip)"><rect x="${fmt(cx - R)}" y="${fmt(cy - R)}" width="${fmt(2 * R)}" height="${fmt(2 * R)}" fill="url(#grain)" opacity="0.11"/></g>`;
  // Rim, arcs and instrument ticks sit above the hero field.
  b += circle(
    cx,
    cy,
    R,
    "none",
    `stroke="${rgba(p.bone, 0.44)}" stroke-width="${u(1.4)}"`,
  );
  b += circle(
    cx,
    cy,
    R + 18 * s,
    "none",
    `stroke="${rgba(p.primary, 0.72)}" stroke-width="${u(1.7)}"`,
  );
  const orbit = 2 * Math.PI * (R + 18 * s);
  b += circle(
    cx,
    cy,
    R + 18 * s,
    "none",
    `stroke="${p.accent}" stroke-width="${u(5.2)}" stroke-linecap="round" stroke-dasharray="${fmt(orbit * 0.19)} ${fmt(orbit)}" transform="rotate(118 ${fmt(cx)} ${fmt(cy)})"`,
  );
  b += circle(
    cx,
    cy,
    R + 44 * s,
    "none",
    `stroke="${rgba(p.bone, 0.21)}" stroke-width="${u(1.2)}" stroke-dasharray="${u(2)} ${u(10)}"`,
  );
  for (let i = 0; i < 72; i++) {
    const major = i % 6 === 0;
    const a = ((i * 5 - 90) * Math.PI) / 180;
    const r0 = R + (26 + (major ? 0 : 6)) * s;
    const r1 = R + 36 * s;
    b += line(
      cx + Math.cos(a) * r0,
      cy + Math.sin(a) * r0,
      cx + Math.cos(a) * r1,
      cy + Math.sin(a) * r1,
      major ? rgba(p.primary, 0.82) : rgba(p.bone, 0.28),
      major ? 2.1 * s : 1.05 * s,
    );
  }
  // The horizontal datum line extends past the dial on both sides.
  b +=
    line(cx + R + 74 * s, cy, W - 36 * s, cy, rgba(p.bone, 0.14), 1.1 * s) +
    line(W - 68 * s, cy, W - 36 * s, cy, rgba(p.primary, 0.5), 1.1 * s);
  for (let i = 0; i < 7; i++) {
    const x = cx + R + (96 + i * 40) * s;
    if (x > W - 50 * s) break;
    b += line(x, cy - 5 * s, x, cy + 5 * s, rgba(p.bone, 0.28), 1.1 * s);
  }
  // Left instrument housing.
  b += `<g clip-path="url(#leftClip)">`;
  b += polygon(
    [
      [0, 0],
      [topEdge, 0],
      [bottomEdge, H],
      [0, H],
    ],
    "url(#leftPanel)",
  );
  b += `<ellipse cx="${u(470)}" cy="${u(140)}" rx="${u(560)}" ry="${u(300)}" fill="url(#warmGlow)"/>`;
  b += rect(0, 0, topEdge, H, "url(#blueprint)");
  // Left-edge vertical measuring rule.
  b += rect(u(45), u(28), u(1.4), u(1016), rgba(p.primary, 0.26));
  for (let i = 0; i <= 59; i++) {
    const y = 34 + i * 17;
    const major = i % 4 === 0;
    b += rect(
      u(major ? 24 : major ? 24 : 34),
      u(y - (major ? 0 : 9)),
      u(major ? 20 : 12),
      u(major ? 1.5 : 1),
      major ? rgba(p.primary, 0.58) : rgba(p.muted, 0.42),
    );
  }
  b += `</g>`;
  // Housing edge: a chamfered rail with hazard motifs.
  b += line(topEdge, 0, bottomEdge, H, rgba(p.primary, 0.46), 1.8 * s);
  b += line(
    topEdge + 8 * s,
    0,
    bottomEdge + 8 * s,
    H,
    rgba(p.bone, 0.1),
    1 * s,
  );
  b += polygon(
    [
      [topEdge - 17 * s, 0],
      [topEdge - 5 * s, 0],
      [bottomEdge - 5 * s, H],
      [bottomEdge - 17 * s, H],
    ],
    rgba(p.primary, 0.11),
  );
  for (let i = 0; i < 8; i++) {
    const y = 38 + i * 112;
    const t = y / 1080;
    const x = topEdge + (bottomEdge - topEdge) * t - 29 * s;
    b += rect(
      fmt(x),
      u(y),
      u(12),
      u(i % 3 === 1 ? 32 : 56),
      i % 3 === 1 ? rgba(p.accent, 0.94) : rgba(p.primary, 0.84),
    );
  }
  return svgDoc(W, H, b, defs);
}

function foreground(
  spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition,
): string {
  const { width: W, height: H, menu: m } = layout;
  const s = W / 1920;
  const p = spec.palette;
  const u = (n: number) => fmt(n * s);
  const L = m.left;
  const family = spec.fonts.display;
  const mono = spec.fonts.micro;
  const defs = `<linearGradient id="rightFoot" x1="0" y1="${u(940)}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${p.ink}" stop-opacity="0"/><stop offset="0.65" stop-color="${p.ink}" stop-opacity="0.72"/><stop offset="1" stop-color="${p.ink}" stop-opacity="0.94"/></linearGradient>`;
  let b = rect(0, u(920), W, H - 920 * s, "url(#rightFoot)");
  // Field terminal masthead.
  b +=
    rect(L, u(36), u(14), u(14), p.accent) +
    rect(L + 19 * s, u(36), u(5), u(14), p.primary) +
    rect(L + 28 * s, u(36), u(5), u(14), rgba(p.primary, 0.42));
  b += text({
    x: L + 49 * s,
    y: u(51),
    text: "FIELD OPERATIONS GROUP  //  TALOS-II",
    family: mono,
    weight: 500,
    size: 20 * s,
    fill: p.primary,
    spacing: 2.1 * s,
  });
  b += text({
    x: u(948),
    y: u(51),
    text: "LOG // 02",
    family: mono,
    weight: 500,
    size: 18 * s,
    fill: p.muted,
    spacing: 2 * s,
    anchor: "end",
  });
  b += text({
    x: u(L - 4 * s),
    y: u(244),
    text: "TALOS-II",
    family,
    weight: 700,
    size: 194 * s,
    fill: p.primary,
    spacing: 1.2 * s,
  });
  b += text({
    x: L,
    y: u(304),
    text: "//",
    family,
    weight: 700,
    size: 64 * s,
    fill: p.accent,
    spacing: 0.8 * s,
  });
  b += text({
    x: L + 60 * s,
    y: u(304),
    text: "SURVEY TERMINAL",
    family,
    weight: 600,
    size: 63 * s,
    fill: p.bone,
    spacing: 2.6 * s,
  });
  b +=
    rect(L, u(323), u(54), u(3), p.accent) +
    rect(L + 62 * s, u(324.5), u(174), u(1), rgba(p.bone, 0.28));
  b += text({
    x: u(948),
    y: u(323),
    text: "FIELD PLATE  /  02",
    family: mono,
    weight: 500,
    size: 17 * s,
    fill: p.muted,
    spacing: 1.9 * s,
    anchor: "end",
  });
  b += text({
    x: L,
    y: u(343),
    text: spec.tagline.toUpperCase(),
    family: mono,
    weight: 500,
    size: 17 * s,
    fill: p.muted,
    spacing: 1.85 * s,
  });
  // Right survey plate annotations.
  b += text({
    x: u(1878),
    y: u(69),
    text: "[ ORBITAL SURVEY PLATE / 002 ]",
    family: mono,
    weight: 500,
    size: 20 * s,
    fill: rgba(p.bone, 0.86),
    spacing: 2.1 * s,
    anchor: "end",
  });
  b +=
    rect(u(1740), u(85), u(60), u(2.5), p.accent) +
    rect(u(1808), u(85), u(70), u(2.5), rgba(p.primary, 0.8));
  b += text({
    x: u(1878),
    y: u(1031),
    text:
      edition === "archive"
        ? "ARCHIVE PLATE // 002   /   PERLICA   /   FIELD RECORD"
        : "SURVEY FRAME // 002   /   ELEV. +1240 M   /   OPEN PLATE",
    family: mono,
    weight: 500,
    size: 17.5 * s,
    fill: rgba(p.bone, 0.78),
    spacing: 1.45 * s,
    anchor: "end",
  });
  b +=
    rect(u(1360), u(1015), u(36), u(3), p.primary) +
    rect(u(1403), u(1015), u(12), u(3), rgba(p.accent, 0.95));
  return svgDoc(W, H, b, defs);
}

export const TALOS_ART_WIDTH = 900;
export const TALOS_ART_LEFT = 1000;
export const TALOS_ART_TOP = 126;

async function compose(
  spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition,
): Promise<Buffer> {
  const { width: W } = layout;
  const s = W / 1920;
  const base = rasterize(graphicBase(spec, layout, edition), { fonts: false });
  const top = rasterize(foreground(spec, layout, edition), { fonts: true });
  const layers: sharp.OverlayOptions[] = [];
  if (edition === "archive") {
    const artW = Math.round(TALOS_ART_WIDTH * s);
    const artH = Math.round((artW * 1623) / 1680);
    const art = await sharp(await archiveFile(spec))
      .resize(artW, artH, { kernel: "lanczos3" })
      .png({ compressionLevel: 6 })
      .toBuffer();
    layers.push({
      input: art,
      left: Math.round(TALOS_ART_LEFT * s),
      top: Math.round(TALOS_ART_TOP * s),
    });
  }
  layers.push({ input: top, left: 0, top: 0 });
  return sharp(base)
    .composite(layers)
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}
function boxMaster(W: number, H: number, body: string, defs = ""): Buffer {
  return rasterize(svgDoc(W, H, body, defs), { fonts: false });
}

function octagon(W: number, H: number, c: number, inset = 1): string {
  const a = inset;
  const b = W - inset;
  const d = H - inset;
  return `${fmt(c + a)},${fmt(a)} ${fmt(b - c)},${fmt(a)} ${fmt(b)},${fmt(a + c)} ${fmt(b)},${fmt(d - c)} ${fmt(b - c)},${fmt(d)} ${fmt(c + a)},${fmt(d)} ${fmt(a)},${fmt(d - c)} ${fmt(a)},${fmt(a + c)}`;
}

function talosItem(layout: ThemeLayout, kind: "item" | "select"): Buffer {
  const W = layout.menu.width;
  const H = layout.menu.itemHeight;
  const s = layout.width / 1920;
  const c = 9 * s;
  if (kind === "item") {
    const defs = `<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2B3024"/><stop offset="1" stop-color="#20251B"/></linearGradient><linearGradient id="tick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3FB8A5" stop-opacity="0.18"/><stop offset="0.5" stop-color="#3FB8A5" stop-opacity="0.88"/><stop offset="1" stop-color="#3FB8A5" stop-opacity="0.18"/></linearGradient>`;
    const body = `<polygon points="${octagon(W, H, c)}" fill="url(#fill)" stroke="#464B36" stroke-width="1.3"/><rect x="${fmt(8 * s)}" y="${fmt(H * 0.25)}" width="${fmt(3.2 * s)}" height="${fmt(H * 0.5)}" fill="url(#tick)"/>`;
    return boxMaster(W, H, body, defs);
  }
  const defs = `<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F9E472"/><stop offset="0.5" stop-color="#F2D64A"/><stop offset="1" stop-color="#E8C732"/></linearGradient>`;
  const body = `<polygon points="${octagon(W, H, c)}" fill="url(#fill)" stroke="#FFF3AD" stroke-width="1.5"/><rect x="${fmt(8 * s)}" y="${fmt(H * 0.19)}" width="${fmt(5 * s)}" height="${fmt(H * 0.62)}" fill="#E8643B"/><rect x="${fmt(8 * s)}" y="${fmt(H * 0.19)}" width="${fmt(13 * s)}" height="${fmt(3 * s)}" fill="#171912" opacity="0.8"/>`;
  return boxMaster(W, H, body, defs);
}

function talosFrame(layout: ThemeLayout): Buffer {
  const W = layout.menu.width;
  const H = layout.menu.height;
  const s = layout.width / 1920;
  const c = 18 * s;
  const defs = `<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151A11" stop-opacity="0.975"/><stop offset="1" stop-color="#10130D" stop-opacity="0.98"/></linearGradient>`;
  const body = `<polygon points="${octagon(W, H, c, 1.2)}" fill="url(#glass)" stroke="#3A4130" stroke-width="1.5"/><rect x="${fmt(34 * s)}" y="1.8" width="${fmt(94 * s)}" height="${fmt(2.6 * s)}" fill="#F2D64A"/><rect x="${fmt(134 * s)}" y="1.8" width="${fmt(18 * s)}" height="${fmt(2.6 * s)}" fill="#E8643B"/>`;
  return boxMaster(W, H, body, defs);
}

async function talosSlider(): Promise<Array<[string, Buffer]>> {
  const master = boxMaster(
    20,
    40,
    `<defs><linearGradient id="sl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF29A"/><stop offset="0.32" stop-color="#F2D64A"/><stop offset="1" stop-color="#BC9920"/></linearGradient></defs><rect x="3.2" y="0.8" width="13.6" height="38.4" rx="1.5" fill="url(#sl)" stroke="#FFF6BD" stroke-width="0.8"/>`,
  );
  const n = await sharp(master)
    .extract({ left: 0, top: 0, width: 20, height: 8 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const c = await sharp(master)
    .extract({ left: 0, top: 18, width: 20, height: 4 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  const s = await sharp(master)
    .extract({ left: 0, top: 32, width: 20, height: 8 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  return [
    ["slider_n.png", n],
    ["slider_c.png", c],
    ["slider_s.png", s],
  ];
}

function talosTerminal(layout: ThemeLayout): Buffer {
  const { width: W, height: H } = layout.terminal;
  const s = layout.width / 1920;
  const c = 15 * s;
  const defs = `<linearGradient id="tf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#161B12" stop-opacity="0.986"/><stop offset="1" stop-color="#0D100B" stop-opacity="0.99"/></linearGradient>`;
  const body = `<polygon points="${octagon(W, H, c, 2.4)}" fill="url(#tf)" stroke="#F2D64A" stroke-opacity="0.63" stroke-width="1.7"/>`;
  return boxMaster(W, H, body, defs);
}

/** Render the complete Talos theme for one layout. */
export async function renderTalos(
  spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition,
): Promise<RenderedTheme> {
  const s = layout.width / 1920;
  const assets = new Map<string, Buffer>();
  const background = await compose(spec, layout, edition);
  const menu = await sliceMaster(
    talosFrame(layout),
    layout.menu.width,
    layout.menu.height,
    Math.round(30 * s),
  );
  for (const [name, data] of namedSlices("menu", menu)) assets.set(name, data);
  const item = await sliceMaster(
    talosItem(layout, "item"),
    layout.menu.width,
    layout.menu.itemHeight,
    Math.round(24 * s),
  );
  for (const [name, data] of namedSlices("item", item)) assets.set(name, data);
  const select = await sliceMaster(
    talosItem(layout, "select"),
    layout.menu.width,
    layout.menu.itemHeight,
    Math.round(24 * s),
  );
  for (const [name, data] of namedSlices("select", select))
    assets.set(name, data);
  for (const [name, data] of await talosSlider()) assets.set(name, data);
  const term = await sliceMaster(
    talosTerminal(layout),
    layout.terminal.width,
    layout.terminal.height,
    Math.round(30 * s),
  );
  for (const [name, data] of namedSlices("terminal_box", term))
    assets.set(name, data);
  return { background, assets };
}
