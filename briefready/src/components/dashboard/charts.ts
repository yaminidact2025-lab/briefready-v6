// Pure SVG geometry helpers. No chart library needed.
export const ARC_LENGTH = Math.PI * 90;
const clamp = (v: number) => Math.max(0, Math.min(100, v));

/** stroke-dasharray for a semicircle gauge (path length = π·r, r = 90). */
export function arcDash(score: number): string {
  return `${(ARC_LENGTH * clamp(score)) / 100} ${ARC_LENGTH * 2}`;
}

const angle = (i: number, n: number) => -Math.PI / 2 + (2 * Math.PI * i) / n;

/** Points of a radar polygon. values are 0–100; one value per axis, first axis at the top. */
export function radarPoints(values: number[], cx = 100, cy = 100, maxR = 90): string {
  const n = values.length;
  return values
    .map((v, i) => {
      const r = (maxR * clamp(v)) / 100;
      return `${(cx + r * Math.cos(angle(i, n))).toFixed(1)},${(cy + r * Math.sin(angle(i, n))).toFixed(1)}`;
    })
    .join(" ");
}

export function ringPoints(level: number, n: number, cx = 100, cy = 100, maxR = 90): string {
  return radarPoints(Array(n).fill(level), cx, cy, maxR);
}

/** End of the axis line for axis i (on the outer ring). */
export function axisEnd(i: number, n: number, cx = 100, cy = 100, maxR = 90): { x: number; y: number } {
  return { x: cx + maxR * Math.cos(angle(i, n)), y: cy + maxR * Math.sin(angle(i, n)) };
}

/** Y coordinate for a 0–100 level inside a chart of height h. */
export function yFor(level: number, h: number, pad: number): number {
  return h - pad - (clamp(level) / 100) * (h - 2 * pad);
}

/** Line and filled area for a sparkline. One value gives a single point. */
export function sparkline(values: number[], w = 260, h = 100, pad = 8) {
  const xs = values.length === 1 ? [w / 2] : values.map((_, i) => pad + (i * (w - 2 * pad)) / (values.length - 1));
  const points = values.map((v, i) => ({ x: xs[i], y: yFor(v, h, pad) }));
  const line = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const last = points.at(-1);
  const area = last ? `${line} L${last.x.toFixed(1)},${h} L${points[0].x.toFixed(1)},${h} Z` : "";
  return { line, area, points };
}
