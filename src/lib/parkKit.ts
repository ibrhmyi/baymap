import type { Point } from "./catalog";
import { drape } from "./drape";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";

/** Pieces that the city's parks share: benches, tables, planted beds and low walls on a slope. */
type Height = (x: number, y: number) => number;

const wood: RGB = [0.3, 0.215, 0.135], iron: RGB = [0.11, 0.12, 0.115];

export const within = (ring: Point[], x: number, y: number) => ring.reduce((odd, [ax, ay], i) => {
  const [bx, by] = ring[(i + 1) % ring.length];
  return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !odd : odd;
}, false);

/** The point of any of the lines that lies closest, and how far away it is. */
export function nearest(lines: Point[][], x: number, y: number): [number, number, number] {
  let best: [number, number, number] = [0, 0, Infinity];
  for (const line of lines) for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]], [u, v] = [bx - ax, by - ay];
    const t = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1))), at: Point = [ax + u * t, ay + v * t], far = Math.hypot(x - at[0], y - at[1]);
    if (far < best[2]) best = [...at, far];
  }
  return best;
}

/** A bench whose back is turned to the side away from the nearest path. */
export function bench(g: GeoBuilder, f: LocalFrame, [x, y]: Point, paths: Point[][], z: number) {
  const [px, py] = nearest(paths, x, y), turn = ((Math.atan2(f.sin, f.cos) + Math.atan2(y - py, x - px)) * 180) / Math.PI - 90, b = g.frame(...g.lngLatAt(f, x, y), turn);
  g.box(b, 0, 0, 1.8, 0.5, z + 0.34, z + 0.5, wood, MAT_STONE);
  g.box(b, 0, 0.42, 1.8, 0.24, z + 0.52, z + 0.95, wood, MAT_STONE);
  for (const s of [-0.7, 0.7]) g.box(b, s, 0, 0.24, 0.4, z - 0.5, z + 0.34, iron, MAT_STEEL);
}

export function table(g: GeoBuilder, f: LocalFrame, [x, y]: Point, z: number) {
  g.cylinder(f, x, y, 0.14, 0.14, z - 0.5, 0.14, 0.14, z + 0.7, 5, iron, MAT_STEEL);
  g.cylinder(f, x, y, 0.5, 0.5, z + 0.7, 0.5, 0.5, z + 0.88, 8, [0.36, 0.355, 0.33], MAT_STONE, [0.4, 0.39, 0.365], MAT_STONE);
  for (const s of [-0.95, 0.95]) g.box(f, x + s, y, 0.4, 0.4, z - 0.5, z + 0.45, wood, MAT_STONE);
}

/** Low shrubs over a bed, `apart` metres from each other. */
export function shrubs(g: GeoBuilder, f: LocalFrame, ring: Point[], height: Height, apart: number, seed: number, color: RGB, size = 0.75) {
  const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y);
  for (let i = 0, x = Math.min(...xs); x < Math.max(...xs); x += apart, i++) for (let k = 0, y = Math.min(...ys); y < Math.max(...ys); y += apart, k++) {
    const n = seed * 101 + i * 37 + k, p: Point = [x + apart * 0.85 * noise(n, 1), y + apart * 0.85 * noise(n, 2)];
    if (!within(ring, ...p) || noise(n, 3) < 0.18) continue;
    const r = size * (0.62 + 0.6 * noise(n, 4));
    g.dome(f, ...p, r, r * (0.8 + 0.3 * noise(n, 5)), height(...p) - 0.12, r * (0.8 + 0.7 * noise(n, 6)), 2, 6, shade(color, 0.75 + 0.55 * noise(n, 7)), MAT_FOLIAGE);
  }
}

/** A solid of any outline whose top keeps `high` above sloping ground. */
export function slab(g: GeoBuilder, f: LocalFrame, ring: Point[], height: Height, high: number, color: RGB, fine = 4, deep = 0.6) {
  drape(g, f, ring, (x, y) => height(x, y) + high, color, fine, MAT_STONE);
  const spin = ring.reduce((sum, [ax, ay], i) => sum + ax * ring[(i + 1) % ring.length][1] - ay * ring[(i + 1) % ring.length][0], 0) > 0;
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], [a, b] = spin ? [p, q] : [q, p];
    g.panel(f, [...a, height(...a) - deep], [...b, height(...b) - deep], [...b, height(...b) + high], [...a, height(...a) + high], shade(color, 0.85), MAT_STONE);
  });
}

/** Steps down a path of the given half width: each tread level, half a metre deep. */
export function flight(g: GeoBuilder, f: LocalFrame, line: Point[], half: number, height: Height, color: RGB) {
  for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]], long = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(long / 0.5));
    const b = g.frame(...g.lngLatAt(f, ax, ay), ((Math.atan2(f.sin, f.cos) + Math.atan2(by - ay, bx - ax)) * 180) / Math.PI);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, z = height(ax + (bx - ax) * t, ay + (by - ay) * t);
      g.box(b, long * t, 0, long / n - 0.02, half * 2, z - 0.8, z + 0.2, shade(color, k % 2 ? 0.92 : 1.06), MAT_STONE);
    }
  }
}

/** A bronze figure of a person on a stone base, both in rough outline, facing along `turn`. */
export function statue(g: GeoBuilder, f: LocalFrame, [x, y]: Point, turn: number, z: number, base: number, size = 1) {
  const b = g.frame(...g.lngLatAt(f, x, y), turn), stone: RGB = [0.44, 0.43, 0.405], bronze: RGB = [0.17, 0.2, 0.175], at = z + base;
  g.box(b, 0, 0, 2.2, 2.2, z - 1, z + 0.35, stone, MAT_STONE);
  g.box(b, 0, 0, 1.3, 1.3, z + 0.35, at - 0.2, shade(stone, 0.94), MAT_STONE);
  g.box(b, 0, 0, 1.65, 1.65, at - 0.2, at, shade(stone, 1.1), MAT_STONE);
  const part = (dx: number, dy: number, r0: number, z0: number, r1: number, z1: number) => g.cylinder(b, dx * size, dy * size, r0 * size, r0 * size, at + z0 * size, r1 * size, r1 * size, at + z1 * size, 8, bronze, MAT_STEEL);
  for (const s of [-0.16, 0.16]) part(0, s, 0.14, 0, 0.17, 1);
  part(0, 0, 0.3, 0.55, 0.34, 1.05);
  part(0, 0, 0.29, 1.05, 0.36, 1.66);
  part(0, 0, 0.36, 1.66, 0.12, 1.84);
  part(0.12, 0.42, 0.14, 0.9, 0.14, 1.6);
  part(0.12, -0.42, 0.14, 0.9, 0.14, 1.6);
  part(0.02, 0, 0.14, 1.82, 0.19, 2.02);
  g.dome(b, 0.02 * size, 0, 0.19 * size, 0.19 * size, at + 2.02 * size, 0.18 * size, 3, 8, bronze, MAT_STEEL);
}

/** A level court with its lines and a net, on a base that hides the slope. */
export function court(g: GeoBuilder, f: LocalFrame, ring: Point[], height: Height, color: RGB, net: boolean) {
  const long = (i: number) => Math.hypot(ring[i + 1][0] - ring[i][0], ring[i + 1][1] - ring[i][1]);
  const z = Math.max(...ring.map(([x, y]) => height(x, y))) + 0.05, [a, b, c, d] = long(0) > long(1) ? ring : [ring[1], ring[2], ring[3], ring[0]], line: RGB = [0.5, 0.5, 0.47];
  slab(g, f, ring, () => z, 0, color, 40, 4);
  // From one long side to the other, and from end to end.
  const at = (u: number, v: number): Point => [0, 1].map((k) => (a[k] * (1 - u) + d[k] * u) * (1 - v) + (b[k] * (1 - u) + c[k] * u) * v) as Point;
  const mark = (p: Point, q: Point) => { const long = Math.hypot(q[0] - p[0], q[1] - p[1]), [nx, ny] = [(-(q[1] - p[1]) / long) * 0.05, ((q[0] - p[0]) / long) * 0.05]; g.panel(f, [p[0] - nx, p[1] - ny, z + 0.16], [q[0] - nx, q[1] - ny, z + 0.16], [q[0] + nx, q[1] + ny, z + 0.16], [p[0] + nx, p[1] + ny, z + 0.16], line, MAT_STONE); };
  const lines: [number, number, number, number][] = net ? [[0, 0, 0, 1], [1, 0, 1, 1], [0.13, 0, 0.13, 1], [0.87, 0, 0.87, 1], [0, 0, 1, 0], [0, 1, 1, 1], [0.13, 0.23, 0.87, 0.23], [0.13, 0.77, 0.87, 0.77], [0.5, 0.23, 0.5, 0.77]] : [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1], [0, 0.5, 1, 0.5]];
  for (const [u, v, s, t] of lines) mark(at(u, v), at(s, t));
  const [p, q] = [at(0, 0.5), at(1, 0.5)];
  if (net) g.panel(f, [...p, z + 0.05], [...q, z + 0.05], [...q, z + 0.95], [...p, z + 0.95], [0.3, 0.31, 0.31], MAT_STEEL);
}

/** A fence of posts and rails, `high` metres up, with the ground under it. */
export function fence(g: GeoBuilder, f: LocalFrame, ring: Point[], height: Height, high: number, color: RGB = iron) {
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 3.6)), at = (k: number): Point => [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n];
    for (let k = 0; k < n; k++) {
      const [p, q] = [at(k), at(k + 1)], [z, w] = [height(...p), height(...q)];
      g.box(f, ...p, 0.24, 0.24, z - 1, z + high, color, MAT_STEEL);
      for (const up of high > 2 ? [0.3, high / 2, high - 0.12] : [high / 2, high - 0.12]) g.panel(f, [...p, z + up], [...q, w + up], [...q, w + up + 0.09], [...p, z + up + 0.09], color, MAT_STEEL);
    }
  });
}
