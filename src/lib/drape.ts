import earcut from "earcut";
import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_FOLIAGE, MAT_STONE } from "./materials";

/** Lays a lawn of any outline over rolling ground of the given height, in one colour or in what each place calls for. */
export function drape(g: GeoBuilder, f: LocalFrame, ring: Point[], height: (x: number, y: number) => number, color: RGB | ((x: number, y: number) => [RGB, number]), fine = 6.5, mat = MAT_FOLIAGE) {
  const at = ([x, y]: Point): Vec3 => [x, y, height(x, y)];
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // Halve the longest side until every piece is small enough to bend.
  const bend = (a: Point, b: Point, c: Point): void => {
    const sides = [[a, b, c], [b, c, a], [c, a, b]].map(([p, q, o]) => ({ p, q, o, long: Math.hypot(p[0] - q[0], p[1] - q[1]) }));
    const { p, q, o, long } = sides.reduce((most, side) => (side.long > most.long ? side : most));
    if (long < fine) {
      const [tone, kind] = typeof color === "function" ? color((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3) : [color, mat];
      return g.tri(f, at(a), at(b), at(c), tone, kind);
    }
    bend(p, mid(p, q), o);
    bend(mid(p, q), q, o);
  };
  const corners = earcut(ring.flat());
  for (let i = 0; i < corners.length; i += 3) bend(ring[corners[i]], ring[corners[i + 1]], ring[corners[i + 2]]);
}

/** Rolling ground from heights on a square grid, read between its points. */
export function rolling(x0: number, y0: number, step: number, rows: number[][]) {
  return (x: number, y: number) => {
    const [u, v] = [(x - x0) / step, (y - y0) / step].map((t, axis) =>
      Math.min((axis ? rows.length : rows[0].length) - 1.01, Math.max(0, t)));
    const [i, k] = [Math.floor(u), Math.floor(v)];
    const at = (row: number) => rows[row][i] * (i + 1 - u) + rows[row][i + 1] * (u - i);
    return at(k) * (k + 1 - v) + at(k + 1) * (v - k);
  };
}

/**
 * Paths of one width that melt into each other where they meet, so nothing
 * overlaps: a fine grid is cut along the line that lies `half` from a path.
 */
export function trails(
  g: GeoBuilder, f: LocalFrame, lines: Point[][], half: number, height: (x: number, y: number) => number, color: RGB,
  skip: (x: number, y: number) => boolean = () => false, step = 0.75,
) {
  const field = new Map<string, number>(), reach = half + step * 1.5;
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]], [u, v] = [bx - ax, by - ay];
    for (let m = Math.floor((Math.min(ax, bx) - reach) / step); m <= (Math.max(ax, bx) + reach) / step; m++)
      for (let n = Math.floor((Math.min(ay, by) - reach) / step); n <= (Math.max(ay, by) + reach) / step; n++) {
        const [x, y] = [m * step, n * step], t = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v)));
        const d = half - Math.hypot(x - ax - u * t, y - ay - v * t), key = `${m},${n}`;
        if (d > (field.get(key) ?? -reach)) field.set(key, d);
      }
  }
  type Spot = [number, number, number];
  const put = (a: Spot, b: Spot, c: Spot) => {
    const cut: Point[] = [];
    [a, b, c].forEach((p, i, all) => {
      const q = all[(i + 1) % 3];
      if (p[2] >= 0) cut.push([p[0], p[1]]);
      if (p[2] >= 0 !== q[2] >= 0) { const t = p[2] / (p[2] - q[2]); cut.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    for (let i = 2; i < cut.length; i++) g.tri(f, ...([cut[0], cut[i - 1], cut[i]].map(([x, y]) => [x, y, height(x, y)]) as [Vec3, Vec3, Vec3]), color, MAT_STONE);
  };
  for (const key of field.keys()) {
    const [m, n] = key.split(",").map(Number), at = (i: number, k: number): Spot => [(m + i) * step, (n + k) * step, field.get(`${m + i},${n + k}`) ?? -reach];
    if (skip((m + 0.5) * step, (n + 0.5) * step)) continue;
    put(at(0, 0), at(1, 0), at(1, 1));
    put(at(0, 0), at(1, 1), at(0, 1));
  }
}
