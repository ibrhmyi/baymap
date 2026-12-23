import type { Point } from "./catalog";

export type Triangulate = (coords: number[], holes?: number[]) => number[];

/** Lightweight ear-clipper for simple city-scale roofs (avoids loading earcut on `/`). */
function clipSimple(pts: Point[]): number[] {
  const n = pts.length;
  if (n < 3) return [];
  if (n === 3) return [0, 1, 2];
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n];
    area += ax * by - bx * ay;
  }
  const idx = Array.from({ length: n }, (_, i) => i);
  if (area < 0) idx.reverse();
  const out: number[] = [];
  let guard = n * n;
  while (idx.length > 3 && guard-- > 0) {
    let clipped = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length];
      const b = idx[i];
      const c = idx[(i + 1) % idx.length];
      const [ax, ay] = pts[a], [bx, by] = pts[b], [cx, cy] = pts[c];
      if ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax) <= 0) continue;
      let hit = false;
      for (let j = 0; j < idx.length; j++) {
        const p = idx[j];
        if (p === a || p === b || p === c) continue;
        const [px, py] = pts[p];
        if (
          (bx - ax) * (py - ay) - (by - ay) * (px - ax) >= 0 &&
          (cx - bx) * (py - by) - (cy - by) * (px - bx) >= 0 &&
          (ax - cx) * (py - cy) - (ay - cy) * (px - cx) >= 0
        ) {
          hit = true;
          break;
        }
      }
      if (hit) continue;
      out.push(a, b, c);
      idx.splice(i, 1);
      clipped = true;
      break;
    }
    if (!clipped) break;
  }
  for (let i = 1; i + 1 < idx.length; i++) out.push(idx[0], idx[i], idx[i + 1]);
  return out;
}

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
  return ring.map(([x, y]) => [
    Math.max(w, Math.min(e, x)),
    Math.max(n, Math.min(s, y)),
  ]);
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
    for (const i of clipSimple(outer)) {
      const [x, y] = outer[i];
      vertices.push(x, y, z, x, y, 0, SHELL_ROOF, 1);
    }
    return;
  }
  const holes: number[] = [];
  const points: Point[] = [];
  rings.forEach((ring, i) => {
    if (i) holes.push(points.length);
    points.push(...ring.slice(0, -1));
  });
  for (const i of triangulate(points.flat(), holes)) {
    const [x, y] = points[i];
    vertices.push(x, y, z, x, y, 0, SHELL_ROOF, 1);
  }
}

export function addShell(
  vertices: number[],
  rings: Point[][],
  bottom: number,
  top: number,
  triangulate?: Triangulate,
) {
  for (const ring of rings) {
    // East-south coordinates: a positive area runs clockwise on the map.
    let area = 0;
    for (let i = 1; i < ring.length; i++)
      area += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
    // Courtyard walls face into the hole.
    const out = Math.sign(area) * (ring === rings[0] ? 1 : -1);
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1];
      const [bx, by] = ring[i];
      const length = Math.hypot(bx - ax, by - ay);
      if (length < 0.05) continue;
      const facing = (out * ((by - ay) * SUN[0] - (bx - ax) * SUN[1])) / length;
      const normal = Math.atan2(-out * (bx - ax), out * (by - ay));
      // u is the wall's heading; v counts metres down from the roof.
      const corner = (x: number, y: number, z: number) =>
        [x, y, z, normal, top - z, 0, SHELL_WALL, facing];
      const a = corner(ax, ay, bottom), b = corner(bx, by, bottom);
      const c = corner(bx, by, top), d = corner(ax, ay, top);
      vertices.push(...a, ...b, ...c, ...c, ...d, ...a);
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
  const at = (i: number, j: number) => {
    const x = cx - reach + i * step, y = cy - reach + j * step;
    return [x, y, height(x, y) + 0.12, x, y, 0, SHELL_GROUND, 1];
  };
  let row = Array.from({ length: n + 1 }, (_, i) => at(i, 0));
  for (let j = 1; j <= n; j++) {
    const next = Array.from({ length: n + 1 }, (_, i) => at(i, j));
    for (let i = 1; i <= n; i++)
      vertices.push(
        ...row[i - 1], ...row[i], ...next[i],
        ...next[i], ...next[i - 1], ...row[i - 1],
      );
    row = next;
  }
}
