/**
 * Deterministic terrain contours for the SIGNAL FIELD visual system.
 *
 * The height field is a fixed composition of rotated peaks and low-frequency
 * undulation, so every build gets the same survey drawing. Contours are traced
 * with marching squares instead of decorative sine waves: nested lines close
 * around real summits and never depend on a random seed.
 */

export type TerrainHeight = (u: number, v: number) => number;

export interface TerrainContourOptions {
  /** Output rectangle; u/v are normalised over this box. */
  x: number;
  y: number;
  width: number;
  height: number;
  cols: number;
  rows: number;
  levels: number;
  field: TerrainHeight;
  /** Every Nth contour receives index-line emphasis. Defaults to 4. */
  indexEvery?: number;
}

export interface TerrainContour {
  d: string;
  index: boolean;
  level: number;
}

interface Peak {
  x: number;
  y: number;
  sx: number;
  sy: number;
  amplitude: number;
  rotation: number;
}

const PEAKS: Peak[] = [
  { x: -0.38, y: -0.22, sx: 0.46, sy: 0.58, amplitude: 1.0, rotation: -0.42 },
  { x: 0.36, y: 0.28, sx: 0.36, sy: 0.47, amplitude: 0.76, rotation: 0.54 },
  { x: 0.08, y: -0.56, sx: 0.27, sy: 0.33, amplitude: 0.46, rotation: 0.12 },
  { x: -0.58, y: 0.52, sx: 0.31, sy: 0.25, amplitude: 0.38, rotation: 0.26 },
];

/** Fixed height field over the unit square. */
export const signalTerrain: TerrainHeight = (u, v): number => {
  const x = u * 2 - 1;
  const y = v * 2 - 1;
  let height = 0;
  for (const peak of PEAKS) {
    const dx = x - peak.x;
    const dy = y - peak.y;
    const cos = Math.cos(peak.rotation);
    const sin = Math.sin(peak.rotation);
    const rx = dx * cos + dy * sin;
    const ry = -dx * sin + dy * cos;
    height +=
      peak.amplitude *
      Math.exp(
        -((rx * rx) / (peak.sx * peak.sx) + (ry * ry) / (peak.sy * peak.sy)),
      );
  }
  return (
    height +
    0.12 * Math.sin(3.1 * x + 1.2 * y) +
    0.06 * Math.cos(4.4 * y - 0.8 * x + 0.4)
  );
};

interface Point {
  x: number;
  y: number;
}

/**
 * Extract contour paths from a fixed height field. Each path is a sequence of
 * short line segments joined at cell edges; all coordinates are rounded to two
 * decimals for compact, stable SVG output.
 */
export function terrainContours(
  options: TerrainContourOptions,
): TerrainContour[] {
  const { x, y, width, height, cols, rows, levels, field } = options;
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    cols < 2 ||
    rows < 2 ||
    levels < 1
  ) {
    throw new Error(
      `Invalid terrain contour request: ${width}x${height}, ${cols}x${rows}, ${levels} levels`,
    );
  }
  const indexEvery = Math.max(1, Math.round(options.indexEvery ?? 4));
  const values: number[][] = [];
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [];
    for (let i = 0; i <= cols; i++) {
      const value = field(i / cols, j / rows);
      row.push(value);
      if (value < min) min = value;
      if (value > max) max = value;
    }
    values.push(row);
  }
  const span = max - min;
  if (!(span > 0)) return [];

  const dx = width / cols;
  const dy = height / rows;
  const contours: TerrainContour[] = [];
  for (let levelIndex = 0; levelIndex < levels; levelIndex++) {
    const position =
      levels === 1 ? 0.5 : 0.14 + (levelIndex / (levels - 1)) * 0.74;
    const threshold = min + span * position;
    const commands: string[] = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const top = values[j]?.[i] ?? 0;
        const rightTop = values[j]?.[i + 1] ?? 0;
        const bottomRight = values[j + 1]?.[i + 1] ?? 0;
        const bottomLeft = values[j + 1]?.[i] ?? 0;
        const code =
          (top > threshold ? 8 : 0) +
          (rightTop > threshold ? 4 : 0) +
          (bottomRight > threshold ? 2 : 0) +
          (bottomLeft > threshold ? 1 : 0);
        if (code === 0 || code === 15) continue;

        const left = x + i * dx;
        const topY = y + j * dy;
        const right = left + dx;
        const bottomY = topY + dy;
        const edge = (id: 0 | 1 | 2 | 3): Point => {
          if (id === 0) {
            const t = (threshold - top) / (rightTop - top);
            return { x: left + t * dx, y: topY };
          }
          if (id === 1) {
            const t = (threshold - rightTop) / (bottomRight - rightTop);
            return { x: right, y: topY + t * dy };
          }
          if (id === 2) {
            const t = (threshold - bottomLeft) / (bottomRight - bottomLeft);
            return { x: left + t * dx, y: bottomY };
          }
          const t = (threshold - top) / (bottomLeft - top);
          return { x: left, y: topY + t * dy };
        };
        const center = (top + rightTop + bottomRight + bottomLeft) / 4;
        const pairs: Array<[0 | 1 | 2 | 3, 0 | 1 | 2 | 3]> = [];
        switch (code) {
          case 1:
          case 14:
            pairs.push([2, 3]);
            break;
          case 2:
          case 13:
            pairs.push([1, 2]);
            break;
          case 3:
          case 12:
            pairs.push([3, 1]);
            break;
          case 4:
          case 11:
            pairs.push([0, 1]);
            break;
          case 5:
            if (center > threshold) pairs.push([0, 3], [1, 2]);
            else pairs.push([0, 1], [2, 3]);
            break;
          case 6:
          case 9:
            pairs.push([0, 2]);
            break;
          case 7:
          case 8:
            pairs.push([0, 3]);
            break;
          case 10:
            if (center > threshold) pairs.push([0, 1], [2, 3]);
            else pairs.push([0, 3], [1, 2]);
            break;
        }
        for (const [from, to] of pairs) {
          const a = edge(from);
          const b = edge(to);
          commands.push(
            `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} L ${b.x.toFixed(2)} ${b.y.toFixed(2)}`,
          );
        }
      }
    }
    if (commands.length)
      contours.push({
        d: commands.join(" "),
        index: (levelIndex + 1) % indexEvery === 0,
        level: threshold,
      });
  }
  return contours;
}
