import earcut from "earcut";
import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_FOLIAGE } from "./materials";

/** Lays a lawn of any outline over rolling ground of the given height. */
export function drape(g: GeoBuilder, f: LocalFrame, ring: Point[], height: (x: number, y: number) => number, color: RGB, fine = 6.5, mat = MAT_FOLIAGE) {
  const at = ([x, y]: Point): Vec3 => [x, y, height(x, y)];
  const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  // Halve the longest side until every piece is small enough to bend.
  const bend = (a: Point, b: Point, c: Point): void => {
    const sides = [[a, b, c], [b, c, a], [c, a, b]].map(([p, q, o]) => ({ p, q, o, long: Math.hypot(p[0] - q[0], p[1] - q[1]) }));
    const { p, q, o, long } = sides.reduce((most, side) => (side.long > most.long ? side : most));
    if (long < fine) return g.tri(f, at(a), at(b), at(c), color, mat);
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
