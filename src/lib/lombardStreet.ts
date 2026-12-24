import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { grow, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE, MAT_TERRACOTTA } from "./materials";

/**
 * The crooked block of Lombard Street on Russian Hill, 1922. Known: its line,
 * width and brick paving, the eight turns, the gardens and hedges between them
 * and the long steps on both sides (OpenStreetMap). Guessed: the flowers'
 * places and colors, the hedges' height and the cars on their way down.
 */
export const lombardStreet: typeof LANDMARK_BUILDERS = [["Lombard Street", crooked]];

const road: Point[] = [[-69.9, -3], [-62, -4], [-60.6, -4], [-59.2, -3.7], [-57.2, -2.7], [-50.6, 3], [-49.2, 3.9], [-47.6, 4.5], [-45.8, 4.5], [-44.1, 4], [-43.3, 3.6], [-41.4, 1.9], [-37, -5.5], [-36, -6.7], [-34.8, -7.7], [-33.4, -8.4], [-31.1, -8.5], [-29, -7.6], [-27.7, -6.6], [-27.3, -6], [-23.3, 1.5], [-22.2, 2.8], [-20.8, 3.7], [-19.3, 4.4], [-17.6, 4.6], [-16.7, 4.6], [-15, 4.1], [-12.8, 2.5], [-11.9, 1.6], [-7.8, -5.4], [-6.8, -6.7], [-4.9, -8], [-3.7, -8.3], [-2.8, -8.3], [-0.9, -7.9], [0.5, -7], [1.7, -5.5], [6.2, 2.6], [7.4, 4.1], [9.1, 4.9], [10.9, 5.1], [11.8, 5], [13.9, 4.4], [15.8, 3.3], [17.8, 0.8], [21.4, -5.4], [22.4, -6.6], [24.4, -8], [26, -8.6], [26.8, -8.5], [29, -7.9], [31.3, -5.9], [35.8, 2.4], [36.8, 3.6], [37.4, 4], [38.9, 4.7], [40.9, 4.8], [43.4, 4.2], [45.6, 2.8], [46.6, 1.4], [50.6, -5.3], [51.5, -6.5], [53.5, -8], [55.9, -8.6], [57.5, -8.4], [59, -7.7], [63.7, -2], [65.4, -0.7], [67.4, -0.2], [74.9, -0.8]];
const gardens: Point[][] = [
  [[15.9, -8.4], [16.5, -3.1], [17.4, -3.2], [16.1, -0.8], [15.2, 0.6], [12.6, 2.6], [10.2, 2.1], [9.3, 1.2], [5.5, -5.7], [2.5, -9.4], [8.7, -8.5]],
  [[46.1, 6.4], [48.7, 3.4], [53.4, -4.5], [54.6, -5.4], [56.3, -5.5], [57.4, -5.2], [58.6, -4.2], [65.9, 5.5], [51.8, 5.5]],
  [[16.9, 6.5], [18.9, 3.7], [23.7, -4.1], [25.2, -5.1], [27, -5.3], [28.1, -4.3], [28.5, -2.9], [25.2, 5.8], [21.6, 5.8]],
  [[-43.7, 7.2], [-41.2, 5.6], [-39.8, 4.3], [-34.7, -4.4], [-33.1, -5.5], [-31.6, -5.8], [-30.6, -5.6], [-29.5, -5.1], [-24.1, 3.7], [-20.4, 7.3]],
  [[-9.8, 3.6], [-5, -4.5], [-3.9, -5.4], [-2.4, -5.8], [-0.5, -5], [0.7, -3.9], [4.3, 2.7], [5.7, 4.6], [8.1, 6.7], [1.2, 5.2], [-3.6, 5.9], [-6.1, 4]],
  [[65.6, -4], [62.1, -8], [57.9, -10.9], [65.9, -10.8]],
  [[-58.2, 7.1], [-58.3, 1.9], [-57.3, 2.3], [-49.9, 6.8], [-49.8, 7.2]],
  [[-41.3, -9.4], [-40.9, -7.9], [-44.2, -3.7], [-46.3, 1.8], [-46.8, 2.4], [-47.6, 2.4], [-48.3, 2], [-57.3, -7.3], [-57.5, -8.4], [-56.9, -9]],
  [[29.1, 5.9], [29.8, 2.9], [31.7, 0.1], [35.6, 6.6]],
  [[-20.6, -8.4], [-18.4, -1.9], [-18.2, 1.6], [-18.3, 2.2], [-19.4, 1.5], [-25.8, -9.2]],
  [[46.4, -2.3], [46.1, -1.8], [45.5, -1.6], [43.7, -2.4], [43.3, -3.2], [41.9, -9], [46.7, -9.2], [52.1, -10.8], [53.7, -10.8], [51.1, -9.5], [49.7, -8.5], [48.3, -6.7]],
  [[38.4, -9.2], [41.3, 1], [41, 2], [40, 2.3], [39.1, 1.9], [38.3, 1], [35, -5.4], [33.3, -7.7], [30.3, -10.5]],
];
// Heights of the hill above the sea, every five metres down from Hyde Street.
const BASE = 69.6;
const hill = rolling(-65, -14, 5, [
  [86, 85.9, 84.9, 83.5, 82.5, 80.7, 79.7, 78.3, 76.6, 75.3, 74.5, 73, 71.3, 69.8, 68.4, 66.9, 65.5, 64.7, 63.2, 62.4, 61.1, 59.3, 58.2, 56.7, 55.7, 54.8, 53.7, 53.1],
  [85.9, 85.5, 84.6, 83.4, 81.9, 80.5, 79.1, 78, 77.1, 75.2, 74, 72.6, 71.1, 70.3, 69.1, 67.5, 66.1, 64.5, 63.5, 62.5, 61.2, 60.3, 58.4, 57.1, 55.9, 54.6, 53.8, 53],
  [85.7, 85.2, 84.4, 83.1, 81.9, 80.4, 79.2, 78, 76.8, 75.4, 73.8, 72.5, 71.6, 70, 68.7, 67.7, 65.8, 64.8, 63.5, 62.1, 61.1, 59.8, 58.6, 57.1, 55.8, 54.6, 53.5, 53],
  [85.8, 85.2, 84, 83, 81.6, 80.7, 79.7, 77.8, 76.7, 75.3, 74, 73.1, 71.8, 70, 68.6, 67.2, 66.1, 64.9, 63.4, 62.3, 60.6, 59.7, 58.5, 57.2, 56.2, 54.6, 53.3, 53],
  [85.7, 85.3, 84.6, 83.4, 82.3, 81, 79.5, 78.3, 76.8, 75.3, 74.4, 73.6, 72.3, 70.7, 68.8, 67.8, 66.6, 65.4, 64.2, 62.7, 61.2, 59.6, 58.6, 57.9, 56.2, 55.3, 54.2, 53],
  [85, 85.2, 84.5, 83.8, 82.8, 80.8, 79.7, 78.8, 77.5, 76, 74.3, 73.5, 72.7, 70.9, 70.1, 68.3, 66.9, 65.9, 64.8, 64.4, 62.7, 61, 60.1, 58.7, 57.3, 56.3, 55.3, 53.5],
]);
const ground = (x: number, y: number) => hill(x, y) - BASE;

const brick: RGB = [0.24, 0.115, 0.09];
const curb: RGB = [0.44, 0.42, 0.38];
const hedge: RGB = [0.068, 0.12, 0.054];
const blooms: RGB[] = [[0.37, 0.165, 0.25], [0.22, 0.23, 0.39], [0.4, 0.38, 0.37], [0.31, 0.19, 0.34]];

function crooked(g: GeoBuilder) {
  const f = g.frame(-122.41885, 37.80212, 9);
  drape(g, f, [[-61, -13.1], [66.4, -13.1], [66.4, 9.7], [-61, 9.7]], (x, y) => ground(x, y) + 0.12, [0.1, 0.115, 0.085], 4);
  paving(g, f);
  gardens.forEach((ring, i) => bed(g, f, ring, i));
  steps(g, f, [[-59, 8.8], [66, 8.8]]);
  steps(g, f, [[-58.7, -12.2], [66, -12.2]]);
  [13, 32.5, 41.5, 71, 92, 128, 150].forEach((at, i) => car(g, f, at, i));
}

/** A point at a distance along the middle of the road, with its heading. */
function along(distance: number) {
  let left = distance;
  for (let i = 0; i + 1 < road.length; i++) {
    const [a, b] = [road[i], road[i + 1]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= long || i + 2 === road.length) {
      const [c, s] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      return { x: a[0] + c * left, y: a[1] + s * left, c, s };
    }
    left -= long;
  }
  return { x: 0, y: 0, c: 1, s: 0 };
}

/** Red brick between two pale curbs, laid on the slope a metre or so at a time. */
function paving(g: GeoBuilder, f: LocalFrame) {
  const rows: { x: number; y: number; nx: number; ny: number }[] = [];
  for (let d = 8; d < 187; d += 1.1) {
    // The heading is taken over a car's length, so that the turns stay round.
    const [a, b, m] = [along(d - 1), along(d + 1), along(d)], long = Math.hypot(b.x - a.x, b.y - a.y);
    if (m.x > 66) break;
    rows.push({ x: m.x, y: m.y, nx: -(b.y - a.y) / long, ny: (b.x - a.x) / long });
  }
  const at = (i: number, off: number, up: number): Vec3 => {
    const { x, y, nx, ny } = rows[i], p: Point = [x + nx * off, y + ny * off];
    return [p[0], p[1], ground(...p) + up];
  };
  const half = 2.5;
  for (let i = 0; i + 1 < rows.length; i++) {
    const tone = shade(brick, 0.9 + 0.2 * noise(i, 3));
    for (const [l, r] of [[-half, 0], [0, half]]) g.panel(f, at(i, l, 0.36), at(i + 1, l, 0.36), at(i + 1, r, 0.36), at(i, r, 0.36), tone, MAT_TERRACOTTA);
    for (const s of [-1, 1]) {
      const [p, q] = [s * half, s * (half + 0.22)];
      g.panel(f, at(i, p, 0.56), at(i + 1, p, 0.56), at(i + 1, q, 0.56), at(i, q, 0.56), curb, MAT_STONE);
      g.panel(f, at(i, p, 0.3), at(i + 1, p, 0.3), at(i + 1, p, 0.56), at(i, p, 0.56), shade(curb, 0.75), MAT_STONE);
      g.panel(f, at(i, q, 0), at(i + 1, q, 0), at(i + 1, q, 0.56), at(i, q, 0.56), shade(curb, 0.75), MAT_STONE);
    }
  }
}

/** A garden: earth, a clipped hedge round it and hydrangeas inside. */
function bed(g: GeoBuilder, f: LocalFrame, ring: Point[], index: number) {
  drape(g, f, grow(ring, -0.5), (x, y) => ground(x, y) + 0.3, [0.09, 0.14, 0.065], 3);
  const [outer, inner] = [grow(ring, -0.32), grow(ring, -0.85)];
  const lift = (p: Point, up: number): Vec3 => [...p, ground(...p) + up];
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length, parts = Math.max(1, Math.round(Math.hypot(ring[j][0] - ring[i][0], ring[j][1] - ring[i][1]) / 2.5));
    for (let k = 0; k < parts; k++) {
      const mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const [a, b, c, d] = [mix(outer[i], outer[j], k / parts), mix(outer[i], outer[j], (k + 1) / parts), mix(inner[i], inner[j], (k + 1) / parts), mix(inner[i], inner[j], k / parts)];
      const tone = shade(hedge, 0.85 + 0.35 * noise(i + k * 5, index)), top = 1.2;
      g.panel(f, lift(a, 0.1), lift(b, 0.1), lift(b, top), lift(a, top), tone, MAT_FOLIAGE);
      g.panel(f, lift(c, 0.3), lift(d, 0.3), lift(d, top), lift(c, top), shade(tone, 0.8), MAT_FOLIAGE);
      g.panel(f, lift(a, top), lift(b, top), lift(c, top), lift(d, top), shade(tone, 1.25), MAT_FOLIAGE);
    }
  }
  // Bushes on a loose grid wherever there is room behind the hedge.
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  for (let x = Math.min(...xs), i = 0; x < Math.max(...xs); x += 1.55, i++) for (let y = Math.min(...ys), k = 0; y < Math.max(...ys); y += 1.55, k++) {
    const p: Point = [x + noise(i, k + index) * 0.9, y + noise(k, i + index) * 0.9];
    if (room(ring, p) < 1.25) continue;
    const n = noise(i * 3 + index, k * 7), size = 0.55 + 0.4 * n, z = ground(...p) + 0.35;
    g.dome(f, ...p, size, size, z, size * 1.25, 3, 7, n < 0.3 ? shade(hedge, 1.35) : shade(blooms[Math.floor(noise(Math.floor(x / 5), index) * 4) % 4], 0.8 + 0.45 * n), MAT_FOLIAGE);
  }
}

/** Metres from a point inside a ring to its edge; less than nothing outside. */
function room(ring: Point[], [x, y]: Point) {
  let near = Infinity, inside = false;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    near = Math.min(near, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
    if (a[1] > y !== b[1] > y && x < a[0] + (dx * (y - a[1])) / dy) inside = !inside;
  });
  return inside ? near : -near;
}

/** A long flight of steps down the hill beside the gardens. */
function steps(g: GeoBuilder, f: LocalFrame, line: Point[]) {
  const half = 0.74;
  let last = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], count = Math.round((b[0] - a[0]) / 0.6);
    for (let k = 0; k < count; k++) {
      const [x0, x1] = [k, k + 1].map((v) => a[0] + ((b[0] - a[0]) * v) / count), y = a[1] + ((b[1] - a[1]) * (k + 0.5)) / count;
      const z = Math.min(last, ground((x0 + x1) / 2, y) + 0.5), tone = shade([0.36, 0.27, 0.22], 0.9 + 0.2 * noise(k, i));
      g.panel(f, [x0, y - half, z], [x1, y - half, z], [x1, y + half, z], [x0, y + half, z], tone, MAT_STONE);
      if (last - z > 0.005 && last < Infinity) g.panel(f, [x0, y - half, z], [x0, y + half, z], [x0, y + half, last], [x0, y - half, last], shade(tone, 0.6), MAT_STONE);
      for (const s of [-half, half]) g.panel(f, [x0, y + s, z - 0.7], [x1, y + s, z - 0.7], [x1, y + s, z], [x0, y + s, z], shade(tone, 0.7), MAT_STONE);
      last = z;
    }
  }
}

/** A car easing down at five miles an hour, its lights on. */
function car(g: GeoBuilder, f: LocalFrame, distance: number, i: number) {
  const { x, y, c, s } = along(distance), paint = shade([[0.3, 0.31, 0.33], [0.42, 0.42, 0.4], [0.08, 0.09, 0.11], [0.3, 0.07, 0.06], [0.1, 0.16, 0.26]][i % 5] as RGB, 1);
  const tilt = (ground(x + c * 2, y + s * 2) - ground(x - c * 2, y - s * 2)) / 4, foot = ground(x, y) + 0.36;
  const at = (a: number, b: number, z: number): Vec3 => [x + a * c - b * s, y + a * s + b * c, foot + z + a * tilt];
  const hull = (x0: number, x1: number, w: number, z0: number, z1: number, lean: number, color: RGB, mat: number, cap: RGB) => {
    const low = [at(x0, -w, z0), at(x1, -w, z0), at(x1, w, z0), at(x0, w, z0)];
    const v = w - lean * 0.35, top = [at(x0 + lean, -v, z1), at(x1 - lean * 1.5, -v, z1), at(x1 - lean * 1.5, v, z1), at(x0 + lean, v, z1)];
    for (let k = 0; k < 4; k++) g.panel(f, low[k], low[(k + 1) % 4], top[(k + 1) % 4], top[k], color, mat);
    g.panel(f, top[0], top[1], top[2], top[3], cap, MAT_STEEL);
  };
  hull(-2.15, 2.15, 0.9, 0.25, 0.85, 0.12, paint, MAT_STEEL, paint);
  hull(-1.75, 1.15, 0.8, 0.84, 1.42, 0.5, [0.05, 0.06, 0.07], MAT_STONE, shade(paint, 0.9));
  for (const b of [-0.62, 0.62]) {
    g.panel(f, at(2.3, b - 0.17, 0.5), at(2.3, b + 0.17, 0.5), at(2.27, b + 0.17, 0.68), at(2.27, b - 0.17, 0.68), [0.95, 0.87, 0.68], MAT_EMISSIVE);
    g.panel(f, at(-2.3, b - 0.17, 0.55), at(-2.3, b + 0.17, 0.55), at(-2.27, b + 0.17, 0.72), at(-2.27, b - 0.17, 0.72), [0.7, 0.08, 0.05], MAT_EMISSIVE);
  }
  for (const a of [-1.35, 1.35]) hull(a - 0.32, a + 0.32, 0.93, 0.02, 0.5, 0.06, [0.03, 0.03, 0.03], MAT_STONE, [0.03, 0.03, 0.03]);
}
