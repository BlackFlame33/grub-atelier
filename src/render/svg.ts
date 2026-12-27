import path from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const FONT_DIR = path.join(ROOT, "assets/fonts");
/** Latin display families used only for pre-rasterised vector typography. */
export const DISPLAY_FONT_FILES = [
  "Rajdhani-SemiBold.ttf",
  "Rajdhani-Medium.ttf",
  "Rajdhani-Regular.ttf",
  "BarlowCondensed-Bold.ttf",
  "BarlowCondensed-SemiBold.ttf",
  "BarlowCondensed-Medium.ttf",
  "IBMPlexMono-Medium.ttf",
  "IBMPlexMono-Regular.ttf",
  "ArchivoBlack-Regular.ttf",
  "Saira-ExtraBold.ttf",
  "Saira-SemiBold.ttf",
  "NotoSansSC-Bold.otf",
  "NotoSansSC-Regular.otf",
].map((name) => path.join(FONT_DIR, name).replaceAll("\\", "/"));

export interface RasterOptions {
  fonts?: boolean;
}

/** Rasterise an SVG at its native authored size. Shapes only when fonts is false. */
export function rasterize(svg: string, options: RasterOptions = {}): Buffer {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "original" },
    font:
      options.fonts === false
        ? { loadSystemFonts: false }
        : {
            fontFiles: DISPLAY_FONT_FILES,
            loadSystemFonts: false,
            defaultFontFamily: "Rajdhani",
          },
  });
  return Buffer.from(resvg.render().asPng());
}

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}
/** Linear interpolation of two #RRGGBB colours. */
export function mix(a: string, b: string, t: number): string {
  const pa = parseHex(a);
  const pb = parseHex(b);
  const k = Math.max(0, Math.min(1, t));
  const h = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  return (
    "#" +
    h(pa[0] + (pb[0] - pa[0]) * k) +
    h(pa[1] + (pb[1] - pa[1]) * k) +
    h(pa[2] + (pb[2] - pa[2]) * k)
  );
}
export function parseHex(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m?.[1]) throw new Error(`Bad colour: ${hex}`);
  return [
    parseInt(m[1].slice(0, 2), 16),
    parseInt(m[1].slice(2, 4), 16),
    parseInt(m[1].slice(4, 6), 16),
  ];
}
/** #RRGGBB + opacity as an rgba() string for SVG. */
export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}
export const fmt = (n: number | string): string =>
  typeof n === "string" ? n : Number(n.toFixed(3)).toString();

export type Num = number | string;

export interface TextSpec {
  x: Num;
  y: Num;
  text: string;
  family: string;
  weight?: number;
  size: Num;
  fill: string;
  spacing?: Num;
  anchor?: "start" | "middle" | "end";
  opacity?: number;
  textLength?: Num;
  lengthAdjust?: "spacing" | "spacingAndGlyphs";
}
export function text(spec: TextSpec): string {
  const a = [
    `x="${fmt(spec.x)}"`,
    `y="${fmt(spec.y)}"`,
    `font-family="${escapeXml(spec.family)}"`,
    `font-size="${fmt(spec.size)}"`,
    `font-weight="${spec.weight ?? 400}"`,
    `fill="${spec.fill}"`,
    spec.spacing !== undefined ? `letter-spacing="${fmt(spec.spacing)}"` : "",
    spec.anchor ? `text-anchor="${spec.anchor}"` : "",
    spec.opacity !== undefined ? `opacity="${spec.opacity}"` : "",
    spec.textLength !== undefined
      ? `textLength="${fmt(spec.textLength)}" lengthAdjust="${spec.lengthAdjust ?? "spacing"}"`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  return `<text ${a}>${escapeXml(spec.text)}</text>`;
}
export function svgDoc(
  width: number,
  height: number,
  body: string,
  defs = "",
): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${defs ? `<defs>${defs}</defs>` : ""}${body}</svg>`;
}
export function rect(
  x: Num,
  y: Num,
  w: Num,
  h: Num,
  fill: string,
  extra = "",
): string {
  return `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(w)}" height="${fmt(h)}" fill="${fill}" ${extra}/>`;
}
export function line(
  x1: Num,
  y1: Num,
  x2: Num,
  y2: Num,
  stroke: string,
  width: Num = 1,
  extra = "",
): string {
  return `<line x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${stroke}" stroke-width="${fmt(width)}" ${extra}/>`;
}
export function circle(
  cx: Num,
  cy: Num,
  r: Num,
  fill: string,
  extra = "",
): string {
  return `<circle cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(r)}" fill="${fill}" ${extra}/>`;
}
export function svgPath(d: string, fill: string, extra = ""): string {
  return `<path d="${d}" fill="${fill}" ${extra}/>`;
}
export function polygon(
  points: Array<[Num, Num]>,
  fill: string,
  extra = "",
): string {
  return `<polygon points="${points.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(" ")}" fill="${fill}" ${extra}/>`;
}
