import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STONE } from "./materials";

/**
 * Walls for the city's landmarks: real openings in real thickness, one pane
 * per window, so a facade reads the same from the street and from the air.
 */
export const shade = (color: RGB, by: number) => color.map((c) => c * by) as RGB;
export const noise = (i: number, k = 0) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;

/** An outline (counterclockwise) pushed out by some metres, or in. */
export function grow(ring: Point[], by: number): Point[] {
  return ring.map((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length];
    const turn = (u: Point, v: Point): Point => {
      const long = Math.hypot(v[0] - u[0], v[1] - u[1]);
      return [(v[1] - u[1]) / long, (u[0] - v[0]) / long];
    };
    const [m, n] = [turn(a, p), turn(p, b)];
    const k = by / Math.max(0.3, 1 + m[0] * n[0] + m[1] * n[1]);
    return [p[0] + (m[0] + n[0]) * k, p[1] + (m[1] + n[1]) * k];
  });
}

/** A frame on the wall from a to b: x runs along it, the street is at -y. */
export function along(g: GeoBuilder, f: LocalFrame, a: Point, b: Point) {
  const turn = (Math.atan2(f.sin, f.cos) + Math.atan2(b[1] - a[1], b[0] - a[0])) * (180 / Math.PI);
  return { wall: g.frame(...g.lngLatAt(f, ...a), turn), span: Math.hypot(b[0] - a[0], b[1] - a[1]) };
}

export interface Openings {
  columns: number;
  rows: number;
  /** Share of each bay and storey that is open. */
  wide?: number;
  tall?: number;
  /** Metres from the glass to the face of the wall. */
  deep?: number;
  color: RGB;
  mat?: number;
  /** Share of panes with the lights on. */
  lit?: number;
  glass?: RGB;
  lamp?: RGB;
  arch?: boolean;
  /** Straight pieces in each arch: more for a very wide one. */
  steps?: number;
}

/** A wall from x to x and z to z with its windows; the glass is at y = 0. */
export function openings(g: GeoBuilder, wall: LocalFrame, [left, right]: Point, [low, high]: Point, o: Openings) {
  const { columns, rows, wide = 0.5, tall = 0.6, deep = 0.35, color, mat = MAT_STONE, lit = 0.3 } = o;
  const { glass = [0.13, 0.15, 0.18], lamp = [0.86, 0.66, 0.42] } = o;
  const [bay, storey] = [(right - left) / columns, (high - low) / rows];
  const pier = (bay * (1 - wide)) / 2, y = -deep;
  const side = shade(color, 0.72);
  for (let i = 0; i <= columns; i++) {
    const [l, r] = [Math.max(left, left + i * bay - pier), Math.min(right, left + i * bay + pier)];
    g.panel(wall, [l, y, low], [r, y, low], [r, y, high], [l, y, high], color, mat);
    if (i) g.panel(wall, [l, 0, low], [l, y, low], [l, y, high], [l, 0, high], side, mat);
    if (i < columns) g.panel(wall, [r, y, low], [r, 0, low], [r, 0, high], [r, y, high], side, mat);
  }
  for (let k = 0; k < rows; k++) {
    const z = low + k * storey, sill = z + (storey * (1 - tall)) * 0.55, head = sill + storey * tall;
    for (let i = 0; i < columns; i++) {
      const l = left + i * bay + pier, r = l + bay * wide, mid = (l + r) / 2, half = (r - l) / 2;
      g.panel(wall, [l, y, z], [r, y, z], [r, y, sill], [l, y, sill], color, mat);
      g.panel(wall, [l, y, sill], [r, y, sill], [r, 0, sill], [l, 0, sill], color, mat);
      const spring = o.arch ? Math.max(sill, head - half) : head;
      if (o.arch) {
        const { steps = 6 } = o;
        for (let s = 0; s < steps; s++) {
          const [a, b] = [s, s + 1].map((n) => {
            const t = Math.PI * (1 - n / steps);
            return [mid + Math.cos(t) * half, spring + Math.sin(t) * (head - spring)];
          });
          g.panel(wall, [a[0], y, a[1]], [b[0], y, b[1]], [b[0], y, z + storey], [a[0], y, z + storey], color, mat);
        }
      } else g.panel(wall, [l, y, head], [r, y, head], [r, y, z + storey], [l, y, z + storey], color, mat);
      const n = noise(i + left * 3.1 + wall.cos * 17, k + low + wall.sin * 9);
      const on = n < lit;
      g.panel(wall, [l, 0, sill], [r, 0, sill], [r, 0, head], [l, 0, head],
        on ? shade(lamp, 0.55 + (0.45 * n) / lit) : shade(glass, 0.8 + 0.4 * n), on ? MAT_EMISSIVE : MAT_STONE);
    }
  }
}

/** Openings on every wall of an outline; bays are shared out by length. */
export function facade(
  g: GeoBuilder, f: LocalFrame, ring: Point[], z: Point, bay: number, rows: number, o: Omit<Openings, "columns" | "rows">,
) {
  const inner = grow(ring, -(o.deep ?? 0.35));
  inner.forEach((a, i) => {
    const { wall, span } = along(g, f, a, inner[(i + 1) % inner.length]);
    const reach = o.deep ?? 0.35;
    if (span < bay * 0.7) {
      g.panel(wall, [-reach, -reach, z[0]], [span + reach, -reach, z[0]], [span + reach, -reach, z[1]], [-reach, -reach, z[1]], o.color, o.mat ?? MAT_STONE);
      return;
    }
    // The end piers run on to the corner, where the next wall begins.
    openings(g, wall, [0, span], z, { ...o, columns: Math.max(1, Math.round(span / bay)), rows });
    const [p, q, r] = [ring[i], ring[(i + 1) % ring.length], a];
    const into = (at: Point) => {
      const d: Point = [(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])];
      return (at[0] - r[0]) * d[0] + (at[1] - r[1]) * d[1];
    };
    for (const [from, to] of [[into(p), 0], [span, into(q)]])
      if (to - from > 0.02) g.panel(wall, [from, -reach, z[0]], [to, -reach, z[0]], [to, -reach, z[1]], [from, -reach, z[1]], o.color, o.mat ?? MAT_STONE);
  });
}

/** A moulding round the whole outline, with a flat top. */
export function band(g: GeoBuilder, f: LocalFrame, ring: Point[], out: number, z0: number, z1: number, color: RGB, mat = MAT_STONE) {
  g.prism(f, grow(ring, out), z0, z1, color, mat, color, mat);
}

/** A flight of steps in one piece, rising along the frame's y axis. */
export function stairs(g: GeoBuilder, f: LocalFrame, [x0, x1]: Point, [y0, y1]: Point, [z0, z1]: Point, steps: number, color: RGB, foot = z0 - 2) {
  const [run, rise] = [(y1 - y0) / steps, (z1 - z0) / steps];
  for (let i = 0; i < steps; i++) {
    const [y, z] = [y0 + i * run, z0 + i * rise];
    g.panel(f, [x0, y, z], [x1, y, z], [x1, y, z + rise], [x0, y, z + rise], shade(color, 0.8), MAT_STONE);
    g.panel(f, [x0, y, z + rise], [x1, y, z + rise], [x1, y + run, z + rise], [x0, y + run, z + rise], color, MAT_STONE);
    for (const x of [x0, x1]) g.panel(f, [x, y, foot], [x, y + run, foot], [x, y + run, z + rise], [x, y, z + rise], shade(color, 0.9), MAT_STONE);
  }
}

/** A bar on a wall: its front and four sides, open to the wall behind. */
export function bar(g: GeoBuilder, wall: LocalFrame, [l, r]: Point, [z0, z1]: Point, out: number, color: RGB, mat = MAT_STONE, y = 0) {
  g.panel(wall, [l, y - out, z0], [r, y - out, z0], [r, y - out, z1], [l, y - out, z1], color, mat);
  for (const x of [l, r]) g.panel(wall, [x, y, z0], [x, y - out, z0], [x, y - out, z1], [x, y, z1], color, mat);
  for (const z of [z0, z1]) g.panel(wall, [l, y - out, z], [r, y - out, z], [r, y, z], [l, y, z], color, mat);
}

/** Long bands of wall and glass: cheap storeys for a big plain front. The glass is at y = 0. */
export function ribbons(
  g: GeoBuilder, wall: LocalFrame, [left, right]: Point, [low, high]: Point, rows: number, bay: number,
  o: Omit<Openings, "columns" | "rows" | "wide" | "arch">,
) {
  const { tall = 0.5, deep = 0.35, color, mat = MAT_STONE, lit = 0.15, glass = [0.13, 0.15, 0.18], lamp = [0.86, 0.66, 0.42] } = o;
  const storey = (high - low) / rows, columns = Math.max(1, Math.round((right - left) / bay)), step = (right - left) / columns;
  for (let k = 0; k < rows; k++) {
    const z = low + k * storey, sill = z + storey * (1 - tall), y = -deep;
    g.panel(wall, [left, y, z], [right, y, z], [right, y, sill], [left, y, sill], color, mat);
    g.panel(wall, [left, y, sill], [right, y, sill], [right, 0, sill], [left, 0, sill], shade(color, 1.05), mat);
    g.panel(wall, [left, 0, z], [right, 0, z], [right, y, z], [left, y, z], shade(color, 0.6), mat);
    for (let i = 0; i < columns; i++) {
      const [a, b] = [left + i * step, left + (i + 1) * step], n = noise(i + left * 1.7 + wall.cos * 23, k + low + wall.sin * 5);
      g.panel(wall, [a, 0, sill], [b, 0, sill], [b, 0, z + storey], [a, 0, z + storey],
        n < lit ? shade(lamp, 0.5 + (0.45 * n) / lit) : shade(glass, 0.75 + 0.5 * n), n < lit ? MAT_EMISSIVE : MAT_STONE);
    }
    for (let i = 0; i <= columns; i++) {
      const [a, b] = [Math.max(left, left + i * step - 0.22), Math.min(right, left + i * step + 0.22)];
      g.panel(wall, [a, y + 0.02, sill], [b, y + 0.02, sill], [b, y + 0.02, z + storey], [a, y + 0.02, z + storey], shade(color, 0.92), mat);
    }
  }
}

/** A hipped roof with overhanging eaves; its ridge runs along the longer side. */
export function hipped(
  g: GeoBuilder, f: LocalFrame, [x0, x1]: Point, [y0, y1]: Point, z: number, rise: number, color: RGB, out = 0.6, run = Math.min(x1 - x0, y1 - y0) / 2 + out,
) {
  const [l, r, s, n] = [x0 - out, x1 + out, y0 - out, y1 + out], mid: Point = [(l + r) / 2, (s + n) / 2];
  const wide = r - l > n - s, [hx, hy] = wide ? [(r - l) / 2 - run, 0] : [0, (n - s) / 2 - run], top = z + rise;
  const a: Point[] = [[l, s], [r, s], [r, n], [l, n]];
  const b: Point[] = [[mid[0] - hx, mid[1] - hy], [mid[0] + hx, mid[1] - hy], [mid[0] + hx, mid[1] + hy], [mid[0] - hx, mid[1] + hy]];
  a.forEach((p, i) => {
    const k = (i + 1) % 4, q = a[k], tone = shade(color, 0.94 + 0.05 * ((i * 2) % 3));
    g.panel(f, [...p, z - 0.28], [...q, z - 0.28], [...q, z], [...p, z], shade(color, 0.7), MAT_STONE);
    if (Math.hypot(b[k][0] - b[i][0], b[k][1] - b[i][1]) < 0.01) g.tri(f, [...p, z], [...q, z], [...b[i], top], tone, MAT_STONE);
    else g.panel(f, [...p, z], [...q, z], [...b[k], top], [...b[i], top], tone, MAT_STONE);
  });
  g.deck(f, a, z - 0.28, shade(color, 0.45), MAT_STONE);
}
