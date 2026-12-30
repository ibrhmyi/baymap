import type { Point } from "./catalog";
import { clipRing } from "./landmarks3d";

export type Triangulate = (coords: number[], holes?: number[]) => number[];

/**
 * Light on the plain city. MapLibre extrudes these buildings and the ground
 * flat grey; this mesh lies on the same surfaces and carries only light: the
 * shadows they throw on each other, and the edge a roof catches. It is almost
 * nothing where the sun is clear, so the city stays as quiet as it was.
 *
 * Vertices match blocks.ts: position, uv, then seed, material, sunlit.
 */
export const SHELL_ROOF = -10;
export const SHELL_WALL = -11;
export const SHELL_GROUND = -12;

/** Toward the sun on the plane, in metres east and south. See projectSun. */
const SUN: Point = [-0.8, 0.63];

/** Pull a building's few metres of tile overlap back to the tile edge, so
 * one that spans two tiles is not shaded twice along the seam. */
export function clampRing(ring: Point[], [w, n, e, s]: number[]): Point[] {
  const out = new Array<Point>(ring.length);
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const x = p[0] < w ? w : p[0] > e ? e : p[0];
    const y = p[1] < n ? n : p[1] > s ? s : p[1];
    out[i] = x === p[0] && y === p[1] ? p : [x, y];
  }
  return out;
}

/** Roof triangles of one flat polygon with holes. */
export function addRoof(
  vertices: number[],
  rings: Point[][],
  z: number,
  triangulate?: Triangulate,
) {
  if (!triangulate) {
    const outer = rings[0].slice(0, -1);
    const tris = clipRing(outer);
    for (let t = 0; t < tris.length; t++) {
      const p = outer[tris[t]];
      vertices.push(p[0], p[1], z, p[0], p[1], 0, SHELL_ROOF, 1);
    }
    return;
  }
  const holes: number[] = [];
  const flat: number[] = [];
  let pointCount = 0;
  for (let r = 0; r < rings.length; r++) {
    if (r) holes.push(pointCount);
    const ring = rings[r];
    const end = ring.length - 1;
    for (let i = 0; i < end; i++) {
      flat.push(ring[i][0], ring[i][1]);
    }
    pointCount += Math.max(0, end);
  }
  const tris = triangulate(flat, holes);
  for (let t = 0; t < tris.length; t++) {
    const k = tris[t] * 2;
    const x = flat[k], y = flat[k + 1];
    vertices.push(x, y, z, x, y, 0, SHELL_ROOF, 1);
  }
}

export function addShell(
  vertices: number[],
  rings: Point[][],
  bottom: number,
  top: number,
  triangulate?: Triangulate,
  backVertices?: number[] | null,
) {
  const wallH = top - bottom;
  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    // East-south coordinates: a positive area runs clockwise on the map.
    let area = 0;
    for (let i = 1; i < ring.length; i++)
      area += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
    // Courtyard walls face into the hole.
    const out = Math.sign(area) * (r === 0 ? 1 : -1);
    for (let i = 1; i < ring.length; i++) {
      const ax = ring[i - 1][0], ay = ring[i - 1][1];
      const bx = ring[i][0], by = ring[i][1];
      const dx = bx - ax, dy = by - ay;
      const length = Math.hypot(dx, dy);
      if (length < 0.05) continue;
      const facing = (out * (dy * SUN[0] - dx * SUN[1])) / length;
      if (backVertices === null && facing <= 0) continue;
      const normal = Math.atan2(-out * dx, out * dy);
      const dst = backVertices && facing <= 0 ? backVertices : vertices;
      const push = (x: number, y: number, z: number, v: number) =>
        dst.push(x, y, z, normal, v, 0, SHELL_WALL, facing);
      // u is the wall's heading; v counts metres down from the roof.
      push(ax, ay, bottom, wallH);
      push(bx, by, bottom, wallH);
      push(bx, by, top, 0);
      push(bx, by, top, 0);
      push(ax, ay, top, 0);
      push(ax, ay, bottom, wallH);
    }
  }
  addRoof(vertices, rings, top, triangulate);
}

/** A grid draped on the terrain, to catch what the buildings throw. */
export function addGround(
  vertices: number[],
  cx: number,
  cy: number,
  reach: number,
  step: number,
  height: (x: number, y: number) => number,
) {
  const n = Math.ceil((2 * reach) / step);
  const xs = Array.from({ length: n + 1 }, (_, i) => cx - reach + i * step);
  let y0 = cy - reach;
  let prev = xs.map((x) => height(x, y0) + 0.12);
  const push = (x: number, y: number, z: number) =>
    vertices.push(x, y, z, x, y, 0, SHELL_GROUND, 1);
  for (let j = 1; j <= n; j++) {
    const y1 = cy - reach + j * step;
    const next = xs.map((x) => height(x, y1) + 0.12);
    for (let i = 1; i <= n; i++) {
      push(xs[i - 1], y0, prev[i - 1]);
      push(xs[i], y0, prev[i]);
      push(xs[i], y1, next[i]);
      push(xs[i], y1, next[i]);
      push(xs[i - 1], y1, next[i - 1]);
      push(xs[i - 1], y0, prev[i - 1]);
    }
    prev = next;
    y0 = y1;
  }
}
