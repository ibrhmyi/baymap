import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { along, openings, type Openings } from "./masonry";
import { MAT_STONE } from "./materials";

/** One wall of an outline: its frame, its length, and how far a face `out` metres in front of it runs on at each end to meet its neighbours. */
export function edge(g: GeoBuilder, f: LocalFrame, ring: Point[], i: number) {
  const n = ring.length, [o, a, b, c] = [ring[(i + n - 1) % n], ring[i], ring[(i + 1) % n], ring[(i + 2) % n]];
  const turn = (p: Point, q: Point, r: Point) => {
    const [u, v] = [[q[0] - p[0], q[1] - p[1]], [r[0] - q[0], r[1] - q[1]]];
    return Math.tan(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) / 2);
  };
  const [from, to] = [turn(o, a, b), turn(a, b, c)], { wall, span } = along(g, f, a, b);
  return { wall, span, ends: (out: number): Point => [-from * out, span + to * out] };
}

/** One storey or more on one wall of an outline, meeting the next wall at the corner. */
export function storeys(g: GeoBuilder, f: LocalFrame, ring: Point[], i: number, z: Point, bay: number, rows: number, o: Omit<Openings, "columns" | "rows">) {
  const { wall, span, ends } = edge(g, f, ring, i);
  openings(g, wall, ends(o.deep ?? 0.35), z, { ...o, columns: Math.max(1, Math.round(span / bay)), rows });
}

/** The same without windows. */
export function blank(g: GeoBuilder, f: LocalFrame, ring: Point[], i: number, [z0, z1]: Point, color: RGB, out = 0.35, mat = MAT_STONE) {
  const { wall, ends } = edge(g, f, ring, i), [l, r] = ends(out);
  g.panel(wall, [l, -out, z0], [r, -out, z0], [r, -out, z1], [l, -out, z1], color, mat);
}
