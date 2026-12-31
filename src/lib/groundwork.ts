import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { grow, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/** What stands about on the ground and on flat roofs, for the landmarks' close views. */
type Height = (x: number, y: number) => number;

const iron: RGB = [0.16, 0.16, 0.155];
export const rect = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** A low wall that follows the ground under it, from `deep` below to `high` above. */
export function kerbs(g: GeoBuilder, f: LocalFrame, line: Point[], ground: Height, high: number, color: RGB, deep = 1, half = 0.2) {
  const closed = Math.hypot(line[0][0] - line[line.length - 1][0], line[0][1] - line[line.length - 1][1]) < 0.01, last = line.length - 1;
  const aside = (a: Point, b: Point): Point => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[1] - b[1]) / long, (b[0] - a[0]) / long]; };
  // At a corner both sides meet on the line that halves it, so no two pieces overlap.
  const corner = line.map((_, i): Point => {
    const [from, to] = [i ? i - 1 : closed ? last - 1 : 0, i < last ? i + 1 : closed ? 1 : last], here = i || !closed ? i : last;
    const [m, n] = [i || closed ? aside(line[from], line[here]) : aside(line[0], line[1]), i < last || closed ? aside(line[i < last ? i : 0], line[to]) : aside(line[last - 1], line[last])];
    const k = half / Math.max(0.3, 1 + m[0] * n[0] + m[1] * n[1]);
    return [(m[0] + n[0]) * k, (m[1] + n[1]) * k];
  });
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], [m, w] = [corner[i - 1], corner[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8);
    for (let k = 0; k < n; k++) {
      const at = (t: number, side: number, up: number): Vec3 => {
        const [x, y] = [0, 1].map((axis) => a[axis] + (b[axis] - a[axis]) * t + side * (m[axis] + (w[axis] - m[axis]) * t));
        return [x, y, ground(x, y) + up];
      };
      const [p, q] = [k / n, (k + 1) / n];
      for (const side of [-1, 1]) g.panel(f, at(p, side, -deep), at(q, side, -deep), at(q, side, high), at(p, side, high), color, MAT_STONE);
      g.panel(f, at(p, -1, high), at(q, -1, high), at(q, 1, high), at(p, 1, high), shade(color, 1.15), MAT_STONE);
    }
  }
}

export function lamp(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, high = 3.4) {
  g.cylinder(f, x, y, 0.14, 0.14, z - 0.6, 0.13, 0.13, z + high, 6, iron, MAT_STEEL);
  g.dome(f, x, y, 0.28, 0.28, z + high - 0.1, 0.56, 2, 6, [0.95, 0.75, 0.45], MAT_EMISSIVE);
}

/** The upstand round a flat roof, so that its edge is not a bare cut. */
export function parapet(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number, high: number, color: RGB) {
  const inner = grow(ring, -0.35);
  ring.forEach((a, i) => {
    const k = (i + 1) % ring.length, [b, c, d] = [ring[k], inner[i], inner[k]];
    g.panel(f, [...a, z], [...b, z], [...b, z + high], [...a, z + high], color, MAT_STONE);
    g.panel(f, [...d, z], [...c, z], [...c, z + high], [...d, z + high], shade(color, 0.8), MAT_STONE);
    g.panel(f, [...a, z + high], [...b, z + high], [...d, z + high], [...c, z + high], shade(color, 1.2), MAT_STONE);
  });
}

/** A long skylight with two slopes of glass, its ridge along x. */
export function skylight(g: GeoBuilder, f: LocalFrame, x: number, y: number, long: number, wide: number, z: number, lit = false) {
  const [a, b] = [x - long / 2, x + long / 2], n = Math.max(1, Math.round(long / 1.6)), kerb: RGB = [0.33, 0.33, 0.33], top = z + 0.5 + wide * 0.3;
  g.box(f, x, y, long, wide, z - 0.1, z + 0.5, kerb, MAT_STONE);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const [p, q] = [a + ((b - a) * i) / n + 0.09, a + ((b - a) * (i + 1)) / n - 0.09];
    g.panel(f, [p, y + (s * wide) / 2, z + 0.5], [q, y + (s * wide) / 2, z + 0.5], [q, y, top], [p, y, top], lit ? [0.55, 0.42, 0.26] : [0.19, 0.24, 0.28], lit ? MAT_EMISSIVE : MAT_STONE);
  }
  for (const end of [a, b]) g.tri(f, [end, y - wide / 2, z + 0.5], [end, y + wide / 2, z + 0.5], [end, y, top], kerb, MAT_STONE);
}

/** A hut on a roof for a lift or a stair. */
export function hut(g: GeoBuilder, f: LocalFrame, x: number, y: number, wide: number, deep: number, z: number, high: number, color: RGB) {
  g.box(f, x, y, wide, deep, z - 0.1, z + high, color, MAT_STONE);
  g.box(f, x, y, wide + 0.4, deep + 0.4, z + high, z + high + 0.25, shade(color, 1.15), MAT_STONE);
}

/** A parked car, nose along the given turn from the frame's x axis. */
export function car(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, turn: number, i: number) {
  const b = g.frame(...g.lngLatAt(f, x, y), (Math.atan2(f.sin, f.cos) * 180) / Math.PI + turn);
  const paint = [[0.3, 0.31, 0.33], [0.44, 0.44, 0.42], [0.09, 0.1, 0.12], [0.3, 0.08, 0.07], [0.11, 0.17, 0.27]][Math.floor(noise(i, 9) * 5)] as RGB;
  g.box(b, 0, 0, 4.2, 1.7, z + 0.3, z + 0.85, paint, MAT_STEEL);
  g.frustum(b, -0.15, 0, 2.7, 1.6, z + 0.85, 1.7, 1.4, z + 1.45, [0.06, 0.07, 0.08], MAT_STEEL, 0, paint);
  for (const at of [-1.3, 1.3]) g.box(b, at, 0, 0.62, 2.04, z - 0.1, z + 0.6, [0.03, 0.03, 0.03]);
}
