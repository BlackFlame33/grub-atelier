import path from "node:path";
import sharp from "sharp";
import type { Edition, ThemeLayout, ThemeSpec } from "../core/types";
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

export const RHODES_ART_CROP_X = 640;
const root = path.resolve(import.meta.dirname, "../..");
export async function archiveFile(
  spec: ThemeSpec,
  envDir = process.env.ARKNIGHTS_ARCHIVE_ART_DIR ?? "private/archive-art",
): Promise<string> {
  return path.resolve(root, envDir, spec.archiveArt.filename);
}

function openBase(spec: ThemeSpec, layout: ThemeLayout): string {
  const { width: W, height: H } = layout;
  const s = W / 1920;
  const p = spec.palette;
  const cx = 474 * s;
  const cy = 492 * s;
  const u = (n: number) => fmt(n * s);
  const defs = `<radialGradient id="air" cx="48%" cy="47%" r="68%"><stop offset="0" stop-color="#134855"/><stop offset="0.48" stop-color="#0B2531"/><stop offset="1" stop-color="${p.ink}"/></radialGradient>
    <radialGradient id="core"><stop offset="0" stop-color="${p.primary}" stop-opacity="0.30"/><stop offset="0.55" stop-color="${p.cool}" stop-opacity="0.14"/><stop offset="1" stop-color="${p.ink}" stop-opacity="0"/></radialGradient>
    <radialGradient id="aperture"><stop offset="0" stop-color="#F4FFFC" stop-opacity="0.96"/><stop offset="0.16" stop-color="${p.primary}" stop-opacity="0.88"/><stop offset="0.55" stop-color="${p.cool}" stop-opacity="0.36"/><stop offset="1" stop-color="${p.ink}" stop-opacity="0"/></radialGradient>
    <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.primary}" stop-opacity="0"/><stop offset="0.48" stop-color="${p.primary}" stop-opacity="0.16"/><stop offset="1" stop-color="${p.primary}" stop-opacity="0"/></linearGradient>
    <pattern id="weave" width="${u(26)}" height="${u(26)}" patternUnits="userSpaceOnUse"><circle cx="${u(1)}" cy="${u(1)}" r="${u(1.15)}" fill="${p.muted}" opacity="0.38"/></pattern>
    <pattern id="hatch" width="${u(10)}" height="${u(10)}" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="${u(1.4)}" height="${u(10)}" fill="${p.primary}" opacity="0.16"/></pattern>`;
  let b = rect(0, 0, W, H, "url(#air)");
  b += rect(0, 0, u(1140), H, "url(#weave)", `mask="url(#weaveMask)"`);
  b += `<ellipse cx="${u(470)}" cy="${u(504)}" rx="${u(520)}" ry="${u(430)}" fill="url(#core)"/>`;
  b += rect(u(462), 0, u(22), H, "url(#shaft)");
  b += rect(u(472.5), 0, u(1), H, rgba(p.primary, 0.34));
  b += circle(
    cx,
    cy,
    376 * s,
    "none",
    `stroke="${rgba(p.cool, 0.32)}" stroke-width="${u(1.2)}"`,
  );
  b += circle(
    cx,
    cy,
    331 * s,
    "none",
    `stroke="${rgba(p.primary, 0.46)}" stroke-width="${u(1.5)}" stroke-dasharray="${u(4)} ${u(10)}" transform="rotate(-18 ${cx} ${cy})"`,
  );
  b += circle(
    cx,
    cy,
    297 * s,
    "none",
    `stroke="${rgba(p.bone, 0.13)}" stroke-width="${u(1)}"`,
  );
  b += circle(
    cx,
    cy,
    246 * s,
    "none",
    `stroke="${rgba(p.primary, 0.28)}" stroke-width="${u(1.2)}" stroke-dasharray="${u(128)} ${u(17)} ${u(9)} ${u(31)}" transform="rotate(-72 ${cx} ${cy})"`,
  );
  b += `<ellipse cx="${cx}" cy="${cy}" rx="${u(222)}" ry="${u(81)}" fill="none" stroke="${rgba(p.primary, 0.22)}" stroke-width="${u(1.2)}" transform="rotate(-34 ${cx} ${cy})"/>`;
  b += `<ellipse cx="${cx}" cy="${cy}" rx="${u(222)}" ry="${u(81)}" fill="none" stroke="${rgba(p.bone, 0.1)}" stroke-width="${u(0.8)}" transform="rotate(34 ${cx} ${cy})"/>`;
  b += circle(cx, cy, 84 * s, "url(#aperture)");
  b += circle(
    cx,
    cy,
    84 * s,
    "none",
    `stroke="${rgba(p.bone, 0.6)}" stroke-width="${u(1)}"`,
  );
  for (let i = 0; i < 72; i++) {
    const major = i % 6 === 0;
    const a = ((i * 5 - 90) * Math.PI) / 180;
    const r0 = (major ? 350 : 356) * s;
    const r1 = 370 * s;
    b += line(
      cx + Math.cos(a) * r0,
      cy + Math.sin(a) * r0,
      cx + Math.cos(a) * r1,
      cy + Math.sin(a) * r1,
      major ? rgba(p.primary, 0.64) : rgba(p.muted, 0.38),
      major ? 2 * s : 1 * s,
    );
  }
  let seed = 0x5eedc0de;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  for (let i = 0; i < 86; i++) {
    const x = (50 + rnd() * 960) * s;
    const y = (38 + rnd() * 920) * s;
    const r = (0.65 + rnd() * 1.9) * s;
    const pick = rnd();
    b += circle(
      x,
      y,
      r,
      pick > 0.82 ? rgba(p.accent, 0.82) : rgba(p.bone, 0.22 + rnd() * 0.52),
    );
  }
  const points: Array<[number, number]> = [
    [-360, 0],
    [-224, 0],
    [-198, -10],
    [-174, 8],
    [-146, -17],
    [-124, 0],
    [-74, 0],
    [-48, -42],
    [-24, 110],
    [8, -170],
    [36, 58],
    [54, 0],
    [94, 0],
    [114, -20],
    [136, 5],
    [158, 0],
    [360, 0],
  ];
  const d = points
    .map(
      ([x, y], i) =>
        `${i === 0 ? "M" : "L"} ${fmt(cx + x * s)} ${fmt(cy + y * s)}`,
    )
    .join(" ");
  b += `<path d="${d}" fill="none" stroke="${rgba(p.primary, 0.12)}" stroke-width="${u(22)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  b += `<path d="${d}" fill="none" stroke="${rgba(p.primary, 0.28)}" stroke-width="${u(11)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  b += `<path d="${d}" fill="none" stroke="${p.primary}" stroke-width="${u(3.6)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  b += `<path d="${d}" fill="none" stroke="#F4FFFC" stroke-width="${u(1.2)}" stroke-linejoin="round" stroke-linecap="round" opacity="0.92"/>`;
  const marks: Array<[number, number]> = [
    [116, 179],
    [909, 149],
    [908, 824],
    [106, 770],
  ];
  for (const [x, y] of marks) {
    b +=
      line(
        x * s - 10 * s,
        y * s,
        x * s + 10 * s,
        y * s,
        rgba(p.primary, 0.56),
        1.3 * s,
      ) +
      line(
        x * s,
        y * s - 10 * s,
        x * s,
        y * s + 10 * s,
        rgba(p.primary, 0.56),
        1.3 * s,
      );
  }
  b +=
    polygon(
      [
        [790, 140],
        [904, 140],
        [904, 172],
      ],
      rgba(p.primary, 0.14),
    ) +
    polygon(
      [
        [50, 898],
        [104, 898],
        [50, 950],
      ],
      "url(#hatch)",
    );
  const mask = `<mask id="weaveMask"><rect x="0" y="0" width="${u(1130)}" height="${H}" fill="url(#weaveFade)"/></mask><linearGradient id="weaveFade" x1="0" y1="0" x2="${u(1130)}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="white" stop-opacity="0.08"/><stop offset="0.55" stop-color="white" stop-opacity="0.75"/><stop offset="1" stop-color="white" stop-opacity="0.12"/></linearGradient>`;
  return svgDoc(W, H, b, defs + mask);
}
function overlay(
  spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition,
): string {
  const { width: W, height: H, menu: m } = layout;
  const s = W / 1920;
  const p = spec.palette;
  const u = (n: number) => fmt(n * s);
  const L = m.left;
  const R = m.left + m.width;
  const family = spec.fonts.display;
  const mono = spec.fonts.micro;
  const defs = `<linearGradient id="panel" x1="${u(790)}" y1="0" x2="${u(1140)}" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#081921" stop-opacity="0"/><stop offset="0.40" stop-color="#081921" stop-opacity="0.60"/><stop offset="0.76" stop-color="#081921" stop-opacity="0.955"/><stop offset="1" stop-color="#081921" stop-opacity="1"/></linearGradient>
    <radialGradient id="hdrGlow"><stop offset="0" stop-color="${p.primary}" stop-opacity="0.12"/><stop offset="1" stop-color="${p.primary}" stop-opacity="0"/></radialGradient>
    <pattern id="matrix" width="${u(22)}" height="${u(22)}" patternUnits="userSpaceOnUse"><circle cx="${u(1.2)}" cy="${u(1.2)}" r="${u(1.1)}" fill="${p.primary}" opacity="0.28"/></pattern>
    <linearGradient id="sideLine" x1="0" y1="${u(42)}" x2="0" y2="${u(1044)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${p.primary}" stop-opacity="0.85"/><stop offset="0.36" stop-color="${p.primary}" stop-opacity="0.3"/><stop offset="1" stop-color="${p.primary}" stop-opacity="0.05"/></linearGradient>
    <linearGradient id="foot" x1="0" y1="${u(860)}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${p.ink}" stop-opacity="0"/><stop offset="0.55" stop-color="${p.ink}" stop-opacity="0.78"/><stop offset="1" stop-color="${p.ink}" stop-opacity="0.985"/></linearGradient>
    <mask id="dotsMask"><rect x="${fmt(L)}" y="${u(306)}" width="${R - L}" height="${u(558)}" fill="url(#dotsFade)"/></mask>
    <linearGradient id="dotsFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="white" stop-opacity="0.08"/><stop offset="0.4" stop-color="white" stop-opacity="0.55"/><stop offset="1" stop-color="white" stop-opacity="0.08"/></linearGradient>`;
  let b = rect(0, 0, W, H, "url(#panel)");
  b += `<ellipse cx="${fmt(L + m.width * 0.42)}" cy="${u(132)}" rx="${u(490)}" ry="${u(238)}" fill="url(#hdrGlow)"/>`;
  b += rect(L, u(306), R - L, u(558), "url(#matrix)", `mask="url(#dotsMask)"`);
  b += rect(fmt(L - 24 * s), u(42), u(1.5), u(1002), "url(#sideLine)");
  b +=
    rect(fmt(L - 24 * s), u(42), u(15), u(2), rgba(p.primary, 0.88)) +
    rect(fmt(L - 24 * s), u(1044), u(15), u(2), rgba(p.primary, 0.55));
  b += text({
    x: L,
    y: u(76),
    text: "PRTS // MEDICAL TELEMETRY",
    family: mono,
    weight: 500,
    size: 20 * s,
    fill: p.primary,
    spacing: 2.2 * s,
  });
  b += text({
    x: R,
    y: u(76),
    text: "[ NODE 01 / ONLINE ]",
    family: mono,
    weight: 500,
    size: 19 * s,
    fill: p.muted,
    spacing: 1.7 * s,
    anchor: "end",
  });
  b +=
    rect(L, u(38), u(46), u(4), p.primary) +
    rect(L + 52 * s, u(38), u(12), u(4), p.accent);
  b += text({
    x: L - 2 * s,
    y: u(177),
    text: "RHODES ISLAND",
    family,
    weight: 600,
    size: 101 * s,
    fill: p.bone,
    spacing: 0.4 * s,
    textLength: R - L,
    lengthAdjust: "spacingAndGlyphs",
  });
  b += text({
    x: L,
    y: u(231),
    text: "// PRTS",
    family,
    weight: 500,
    size: 45 * s,
    fill: p.primary,
    spacing: 1.3 * s,
  });
  b += text({
    x: L + 164 * s,
    y: u(225),
    text: "PRIMARY RETRIEVAL & TERMINAL SUPERVISION",
    family: mono,
    weight: 500,
    size: 18 * s,
    fill: p.muted,
    spacing: 1.25 * s,
  });
  b +=
    rect(L, u(254), R - L, u(1), rgba(p.bone, 0.17)) +
    rect(L, u(253), u(72), u(2.5), p.primary) +
    rect(L + 78 * s, u(253), u(14), u(2.5), rgba(p.accent, 0.9));
  b += text({
    x: L,
    y: u(286),
    text: spec.tagline.toUpperCase(),
    family: mono,
    weight: 500,
    size: 18.5 * s,
    fill: p.muted,
    spacing: 2 * s,
  });
  b +=
    rect(R - 70 * s, u(276), u(27), u(4), rgba(p.primary, 0.9)) +
    rect(R - 35 * s, u(276), u(7), u(4), rgba(p.muted, 0.55)) +
    rect(R - 22 * s, u(276), u(22), u(4), rgba(p.muted, 0.28));
  b += rect(0, u(860), W, H - 860 * s, "url(#foot)");
  b +=
    rect(u(72), u(981), u(36), u(3), p.primary) +
    rect(u(114), u(981), u(10), u(3), p.accent);
  b += text({
    x: u(72),
    y: u(1010),
    text:
      edition === "archive" ? "FIELD ARCHIVE // 001" : "SIGNAL STUDY // 001",
    family: mono,
    weight: 500,
    size: 20 * s,
    fill: p.primary,
    spacing: 2.7 * s,
  });
  b += text({
    x: u(71),
    y: u(1051),
    text:
      edition === "archive"
        ? "AMIYA / A MYRIAD OF UNIVERSES"
        : "PRTS / SIGNAL ARCHITECTURE",
    family,
    weight: 600,
    size: 47 * s,
    fill: p.bone,
    spacing: 1.35 * s,
  });
  return svgDoc(W, H, b, defs);
}

async function artCanvas(
  spec: ThemeSpec,
  layout: ThemeLayout,
): Promise<Buffer> {
  const { width: W, height: H } = layout;
  const src = await archiveFile(spec);
  const p = spec.palette;
  const crop = sharp(src).extract({
    left: RHODES_ART_CROP_X,
    top: 0,
    width: 1920 - RHODES_ART_CROP_X,
    height: 1080,
  });
  const region = await (W === 1920
    ? crop
    : crop.resize(Math.round(((1920 - RHODES_ART_CROP_X) * W) / 1920), H, {
        kernel: "lanczos3",
      })
  )
    .png({ compressionLevel: 6 })
    .toBuffer();
  return sharp({
    create: { width: W, height: H, channels: 4, background: p.ink },
  })
    .composite([{ input: region, left: 0, top: 0 }])
    .png({ compressionLevel: 6 })
    .toBuffer();
}

async function backgrounds(
  spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition,
): Promise<Buffer> {
  const base =
    edition === "archive"
      ? await artCanvas(spec, layout)
      : rasterize(openBase(spec, layout), { fonts: false });
  const top = rasterize(overlay(spec, layout, edition), { fonts: true });
  return sharp(base)
    .composite([{ input: top, left: 0, top: 0 }])
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}

function boxMaster(W: number, H: number, body: string, defs = ""): Buffer {
  return rasterize(svgDoc(W, H, body, defs), { fonts: false });
}

function itemRounded(layout: ThemeLayout, kind: "item" | "select"): Buffer {
  const p = { ink: "#071116", primary: "#63E6D6", accent: "#FF6B35" };
  const W = layout.menu.width;
  const H = layout.menu.itemHeight;
  const s = layout.width / 1920;
  const r = kind === "item" ? 11 * s : 11 * s;
  if (kind === "item") {
    const defs = `<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#102B35"/><stop offset="1" stop-color="#0B1D26"/></linearGradient><linearGradient id="tick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.primary}" stop-opacity="0.25"/><stop offset="0.5" stop-color="${p.primary}" stop-opacity="0.9"/><stop offset="1" stop-color="${p.primary}" stop-opacity="0.25"/></linearGradient>`;
    const body = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${r}" fill="url(#fill)" stroke="#21434D" stroke-width="1.25"/><rect x="${fmt(6 * s)}" y="${fmt(H * 0.24)}" width="${fmt(3 * s)}" height="${fmt(H * 0.52)}" rx="${fmt(1.5 * s)}" fill="url(#tick)"/>`;
    return boxMaster(W, H, body, defs);
  }
  const defs = `<linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#80EFE3"/><stop offset="0.48" stop-color="#62E6D7"/><stop offset="1" stop-color="#43D6CA"/></linearGradient>`;
  const barX = 8 * s;
  const barW = 5 * s;
  const barY = 11 * s;
  const barH = H - 22 * s;
  const body = `<rect x="0.8" y="0.8" width="${W - 1.6}" height="${H - 1.6}" rx="${r}" fill="url(#fill)" stroke="#C7FFF7" stroke-width="1.4"/><rect x="${fmt(barX)}" y="${fmt(barY)}" width="${fmt(barW)}" height="${fmt(barH)}" rx="${fmt(2.5 * s)}" fill="${p.accent}"/>`;
  return boxMaster(W, H, body, defs);
}

function menuFrameMaster(layout: ThemeLayout): Buffer {
  const W = layout.menu.width;
  const H = layout.menu.height;
  const s = layout.width / 1920;
  const r = 17 * s;
  const defs = `<linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A1D26" stop-opacity="0.97"/><stop offset="1" stop-color="#07151C" stop-opacity="0.975"/></linearGradient>`;
  const body = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="${r}" fill="url(#glass)" stroke="#14343E" stroke-width="1.4"/><rect x="${fmt(22 * s)}" y="1.5" width="${fmt(76 * s)}" height="1.8" rx="0.9" fill="#63E6D6" opacity="0.8"/>`;
  return boxMaster(W, H, body, defs);
}

async function sliderAssets(): Promise<Array<[string, Buffer]>> {
  const master = boxMaster(
    20,
    40,
    `<defs><linearGradient id="sl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A5FFF4"/><stop offset="0.3" stop-color="#63E6D6"/><stop offset="1" stop-color="#26B5AE"/></linearGradient></defs><rect x="3" y="0.8" width="14" height="38.4" rx="7" fill="url(#sl)" stroke="#C7FFF7" stroke-width="0.8"/>`,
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

function terminalMaster(layout: ThemeLayout): Buffer {
  const { width: W, height: H } = layout.terminal;
  const s = layout.width / 1920;
  const r = 16 * s;
  const defs = `<linearGradient id="tf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#081B24" stop-opacity="0.98"/><stop offset="1" stop-color="#050F15" stop-opacity="0.985"/></linearGradient>`;
  const body = `<rect x="2.2" y="2.2" width="${W - 4.4}" height="${H - 4.4}" rx="${r}" fill="url(#tf)" stroke="#63E6D6" stroke-opacity="0.58" stroke-width="1.6"/>`;
  return boxMaster(W, H, body, defs);
}

/** Render the complete Rhodes theme for one layout. */
export async function renderRhodes(
  spec: ThemeSpec,
  layout: ThemeLayout,
  edition: Edition,
): Promise<RenderedTheme> {
  const s = layout.width / 1920;
  const assets = new Map<string, Buffer>();
  const background = await backgrounds(spec, layout, edition);
  const menu = await sliceMaster(
    menuFrameMaster(layout),
    layout.menu.width,
    layout.menu.height,
    Math.round(30 * s),
  );
  for (const [name, data] of namedSlices("menu", menu)) assets.set(name, data);
  const item = await sliceMaster(
    itemRounded(layout, "item"),
    layout.menu.width,
    layout.menu.itemHeight,
    Math.round(24 * s),
  );
  for (const [name, data] of namedSlices("item", item)) assets.set(name, data);
  const select = await sliceMaster(
    itemRounded(layout, "select"),
    layout.menu.width,
    layout.menu.itemHeight,
    Math.round(24 * s),
  );
  for (const [name, data] of namedSlices("select", select))
    assets.set(name, data);
  for (const [name, data] of await sliderAssets()) assets.set(name, data);
  const term = await sliceMaster(
    terminalMaster(layout),
    layout.terminal.width,
    layout.terminal.height,
    Math.round(30 * s),
  );
  for (const [name, data] of namedSlices("terminal_box", term))
    assets.set(name, data);
  return { background, assets };
}
