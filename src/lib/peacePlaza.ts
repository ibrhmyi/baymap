import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { grow, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { row, tree } from "./planting";

/**
 * Peace Plaza round the pagoda. OpenStreetMap still draws it as it was before
 * the rebuilding that began in 2024: the outline, the beds, a grove of 25
 * cherry trees, planters, round benches, lamps, stones, the platform and the
 * three flagpoles stand where that drawing has them. Known from the city's
 * papers on the new design: new paving, seats and planting, a larger stage,
 * and a wall that keeps out the noise of Geary Boulevard. Guessed, for want of
 * a drawing: how much larger the stage is, the wall's height, the pattern of
 * the paving, the look of each bench and lamp, and the trees in flower.
 */
const terrain = rolling(-15, -18, 5, [
  [44.8, 45.7, 46.3, 46, 45.3, 44.7, 45, 45.2, 45.3, 45.4, 45.3],
  [46.2, 47, 47.1, 47, 46.5, 46.4, 46.3, 46.3, 45.9, 46.2, 46.2],
  [46.8, 48.2, 47.8, 47.6, 47.4, 47, 46.8, 46.6, 46.6, 46.6, 46.6],
  [47.3, 47.8, 47.7, 47.7, 47.6, 47.3, 47, 46.7, 46.7, 46.8, 46.7],
  [47.4, 47.7, 47.5, 47.5, 47.3, 47, 46.8, 46.7, 46.6, 46.7, 46.9],
  [47.3, 47.3, 47.3, 47.6, 47.3, 46.9, 46.6, 46.5, 46.5, 46.4, 46.9],
  [47.2, 47.2, 47.2, 47, 46.7, 46.5, 46.2, 46.5, 46.6, 46.6, 47.2],
  [47.2, 47.1, 47.2, 47, 46.7, 46.7, 46.6, 46.5, 46.6, 46.6, 47],
  [47.2, 47.1, 47.2, 47, 47, 47, 46.9, 46.8, 46.8, 47.1, 47.2],
  [47.1, 47.1, 47.1, 47.1, 47.1, 47.1, 47.1, 47.2, 47.2, 47.3, 47.4],
  [47.2, 47.1, 47.2, 47.2, 47.2, 47.3, 47.3, 47.1, 47.2, 47.5, 47.5],
  [47.3, 47.2, 47.3, 47.3, 47.2, 47.2, 47.2, 47.3, 47.6, 47.6, 47.9],
  [46.7, 47.1, 47.2, 47.2, 47.2, 47.2, 47.2, 47.3, 47.4, 47.6, 48],
]);
const BASE = 46.2;
// Under the pagoda the paving keeps below its floor.
const floor = (x: number, y: number) => Math.min(terrain(x, y), 47.45 + Math.max(0, Math.hypot(x - 0.35, y) - 7.5) * 0.3);
const over = (metres: number) => (x: number, y: number) => floor(x, y) - BASE + metres;

const PLAZA: Point[] = [
  [-12.4, 43.1], [4.7, 43.2], [34.4, 43], [34.4, 27.8], [34.4, -13], [16.6, -13], [16.5, -10], [6.8, -10.8], [4, -12.1], [1.5, -12.6], [-1.2, -12.7], [-3.7, -12.4], [-5.8, -11.6], [-7.1, -10.8], [-12.4, -11.4],
];
const GROVE: Point[] = [[-9.5, 19.9], [-7.9, 20.2], [-7.4, 15], [-8.8, 7], [-9, 3.6], [-9.3, -0.6], [-8.6, -4], [-7, -6.8], [-6.3, -8], [-11.4, -8.6], [-11.4, 19.9]];
const BEDS: Point[][] = [
  [[30.9, 23.8], [31.1, 9.1], [28.9, 9.1], [27.9, 11.6], [28.7, 14.8], [27.9, 17.9], [28.5, 21.4], [28.7, 23.7]],
  [[31, 6.4], [31.2, -7.9], [28.6, -8], [28.4, 6.3]],
  [[-10.4, 42.6], [-9.8, 42.6], [-8.2, 31], [-10.5, 31.1]],
];
const BAMBOO: Point[] = [[29.4, 42.3], [31.2, 42.3], [31.5, 30], [29.7, 30]];
const STAGE: Point[] = [[1.6, 10.4], [0.2, 22.2], [-6.9, 21.4], [-5.4, 9.4]];
const TUBS: Point[] = [[23, -5.4], [26.5, -2.3], [23, 1], [26.4, 4.2], [26.4, 12], [23.3, 15.4], [26.4, 18.6], [23.3, 22.1]];
const SEATS: Point[] = [[26.5, -5.6], [22.9, -2.2], [26.4, 1.2], [23.2, 4.5], [23, 11.9], [26.5, 15.2], [23, 18.6], [26.5, 21.9]];
const BOXES: Point[] = [[6.6, 40.6], [6.6, 37.9], [6.6, 35.1], [6.6, 32.3], [19.3, 32.4], [19.3, 35.2], [19.3, 38], [19.3, 40.7]];
const LAMPS: Point[] = [[-8.4, 41.6], [-4, 41.6], [0.7, 41.6], [24.9, 41.6], [17.3, 33.8], [8.8, 33.8], [17.3, 36.7], [8.8, 36.6], [17.3, 39.4], [8.8, 39.3]];

const paving: RGB = [0.36, 0.342, 0.312], granite: RGB = [0.4, 0.385, 0.35], soil: RGB = [0.1, 0.09, 0.065], timber: RGB = [0.27, 0.185, 0.11], steel: RGB = [0.42, 0.42, 0.41];

export function peacePlaza(g: GeoBuilder) {
  const f = g.frame(-122.42986, 37.78507, 9.2);
  drape(g, f, PLAZA, over(0), (x, y) => [shade(paving, 0.93 + 0.14 * noise(Math.round(x / 3), Math.round(y / 3))), MAT_STONE], 3);
  // Rings of paler stone spread from the pagoda.
  for (const [near, far] of [[8.9, 9.7], [11.4, 12]]) for (let k = 0; k < 40; k++) {
    const at = (r: number, i: number): Vec3 => { const [x, y] = [0.35 + r * Math.cos((i / 40) * 2 * Math.PI), r * Math.sin((i / 40) * 2 * Math.PI)]; return [x, y, over(0.17)(x, y)]; };
    if (near > 9 && [at(far, k), at(far, k + 1)].some(([x, y]) => x < -5 || y < -9.4 || y > 9.4)) continue;
    g.panel(f, at(near, k), at(far, k), at(far, k + 1), at(near, k + 1), granite, MAT_STONE);
  }
  for (const bed of [GROVE, ...BEDS, BAMBOO]) {
    curb(g, f, bed);
    drape(g, f, grow(bed, -0.2), over(0.32), soil, 4);
  }
  cherries(g, f);
  BEDS.forEach(([a, b, c, d], i) => {
    if (i < 2) { const [x, low, high] = [30, Math.min(a[1], b[1]) + 0.8, Math.max(a[1], b[1]) - 0.8]; hedge(g, f, x, low, high, i); }
    else hedge(g, f, -9.7, d[1] + 1, c[1] + 10, i);
  });
  for (let i = 0; i < 30; i++) {
    const [x, y] = [30.1 + (i % 2) * 0.85, 30.6 + i * 0.39], z = over(0.3)(x, y), high = 4 + 2.2 * noise(i, 3), leaf: RGB = [0.13 + 0.07 * noise(i, 4), 0.23 + 0.06 * noise(i, 5), 0.08];
    const own = g.frame(...g.lngLatAt(f, x, y), i * 37);
    g.cylinder(own, 0, 0, 0.13, 0.13, z - 0.3, 0.13, 0.13, z + high * 0.6, 4, [0.27, 0.3, 0.13], MAT_FOLIAGE);
    g.dome(own, 0, 0, 0.55, 0.5, z + high * 0.35, high * 0.65, 3, 5, leaf, MAT_FOLIAGE);
  }
  // The stage, a step up all round.
  const deck = Math.max(...STAGE.map(([x, y]) => over(0)(x, y))) + 0.7;
  g.prism(f, grow(STAGE, 0.45), deck - 2, deck - 0.35, shade(granite, 0.8), MAT_STONE, shade(granite, 0.9), MAT_STONE);
  g.prism(f, STAGE, deck - 0.6, deck, shade(granite, 0.9), MAT_STONE, shade(granite, 1.12), MAT_STONE);
  TUBS.forEach(([x, y], i) => {
    const z = over(0)(x, y);
    g.cylinder(f, x, y, 0.85, 0.85, z - 0.4, 0.95, 0.95, z + 0.75, 10, granite, MAT_STONE, soil, MAT_FOLIAGE);
    tree(g, f, [x, y], i + 5, 0.62, z + 0.6, 0.3);
  });
  for (const [x, y] of [...SEATS, [-1.7, 37.3] as Point]) {
    const z = over(0)(x, y), r = x < 0 ? 1.4 : 0.85;
    g.cylinder(f, x, y, r - 0.2, r - 0.2, z - 0.4, r, r, z + 0.46, 12, shade(granite, 0.8), MAT_STONE, timber, MAT_STONE);
  }
  tree(g, f, [-1.7, 37.4], 3, 0.8, over(0.3)(-1.7, 37.4), 0.3);
  BOXES.forEach(([x, y], i) => {
    const z = over(0)(x, y);
    g.box(f, x, y, 1.3, 1.3, z - 0.4, z + 0.6, granite, MAT_STONE, soil, MAT_FOLIAGE);
    tree(g, f, [x, y], i + 20, 0.6, z + 0.5, 0.3);
  });
  for (const [x, y] of LAMPS) {
    const z = over(0)(x, y);
    g.cylinder(f, x, y, 0.14, 0.14, z - 0.4, 0.13, 0.13, z + 3.4, 6, steel, MAT_STEEL);
    g.box(f, x, y, 0.42, 0.42, z + 3.4, z + 4, [0.72, 0.52, 0.31], MAT_EMISSIVE, steel, MAT_STEEL);
  }
  // The stele, the carved figure and the garden stones.
  for (const [x, y, r, high] of [[11.6, 24.8, 0.5, 1.7], [10.2, 41.8, 0.7, 0.8], [12.9, 25.3, 0.6, 0.6]]) {
    const z = over(0)(x, y);
    g.dome(f, x, y, r, r * 0.7, z - 0.2, high + 0.2, 3, 7, [0.25, 0.25, 0.24], MAT_STONE);
  }
  wall(g, f);
  flag(g, f, 26.7, (u, v) => (Math.hypot(u - 0.5, v - 0.5) < 0.2 ? [0.42, 0.3, 0.1] : v < 0.13 || v > 0.87 ? [0.45, 0.33, 0.12] : [0.6, 0.59, 0.55]));
  flag(g, f, 29.4, (u, v) => (Math.hypot((u - 0.5) * 1.5, v - 0.5) < 0.3 ? [0.55, 0.05, 0.07] : [0.6, 0.59, 0.56]));
  flag(g, f, 32.6, (u, v) => (u < 0.42 && v < 0.55 ? [0.07, 0.1, 0.24] : Math.floor(v * 13) % 2 ? [0.6, 0.59, 0.56] : [0.5, 0.06, 0.08]));
}

function curb(g: GeoBuilder, f: LocalFrame, ring: Point[]) {
  const back = grow(ring, -0.3);
  ring.forEach((a, i) => {
    const k = (i + 1) % ring.length, up = (p: Point, z: number): Vec3 => [...p, over(z)(...p)];
    g.panel(f, up(a, -0.3), up(ring[k], -0.3), up(ring[k], 0.5), up(a, 0.5), shade(granite, 0.85), MAT_STONE);
    g.panel(f, up(a, 0.5), up(ring[k], 0.5), up(back[k], 0.5), up(back[i], 0.5), granite, MAT_STONE);
  });
}

/** A line of low shrubs from south to north. */
function hedge(g: GeoBuilder, f: LocalFrame, x: number, low: number, high: number, seed: number) {
  const turned = g.frame(...g.lngLatAt(f, x, (low + high) / 2), 99.2), half = (high - low) / 2;
  row(g, turned, -half, half, 0, over(0.3)(x, (low + high) / 2), seed + 4, 0.75);
}

/** The grove in flower: thin trunks under clouds of pale pink. */
function cherries(g: GeoBuilder, f: LocalFrame) {
  for (let i = 0; i < 25; i++) {
    const y = -7.4 + i * 1.1, x = -10.3 + (i % 2 ? 0.75 : -0.35), z = over(0.3)(x, y), high = 2.9 + 1.3 * noise(i, 11);
    g.cylinder(f, x, y, 0.14, 0.14, z - 0.3, 0.13, 0.13, z + high * 0.6, 5, [0.14, 0.1, 0.09], MAT_STONE);
    for (let k = 0; k < 3; k++) {
      const r = 0.75 + 0.35 * noise(i, k), t = k * 2.1 + i, tone = 0.85 + 0.3 * noise(i, k + 5);
      g.dome(g.frame(...g.lngLatAt(f, x + 0.5 * Math.cos(t), y + 0.55 * Math.sin(t)), i * 23 + k * 11), 0, 0, r, r, z + high * (0.42 + 0.12 * k), r * 1.25, 3, 7, shade([0.57, 0.3, 0.39], tone), MAT_FOLIAGE);
    }
  }
}

/** The wall towards Geary Boulevard bends round the pagoda, and stops short of the steps in the east. */
function wall(g: GeoBuilder, f: LocalFrame) {
  const line: Point[] = [[-12.4, -12.1], [-6.3, -12.1], [-5, -12.5], [-3.7, -12.9], [-1.2, -13.2], [1.6, -13.1], [4.1, -12.4], [6.1, -11.8], [16.6, -11.2]], top = 2.7;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], side = (p: Point, q: number): Point => [p[0], p[1] + q];
    for (const q of [-0.2, 0.2]) g.panel(f, [...side(a, q), -4.5], [...side(b, q), -4.5], [...side(b, q), top], [...side(a, q), top], granite, MAT_STONE);
    g.panel(f, [...side(a, -0.2), top], [...side(b, -0.2), top], [...side(b, 0.2), top], [...side(a, 0.2), top], shade(granite, 1.2), MAT_STONE);
  }
  for (const [x, y] of [line[0], line[line.length - 1]]) g.panel(f, [x, y - 0.2, -4.5], [x, y + 0.2, -4.5], [x, y + 0.2, top], [x, y - 0.2, top], granite, MAT_STONE);
}

function flag(g: GeoBuilder, f: LocalFrame, x: number, color: (u: number, v: number) => RGB) {
  const y = -12.4, z = over(0)(x, y), [across, down] = [12, 13], high = 9;
  g.cylinder(f, x, y, 0.15, 0.15, z - 1, 0.13, 0.13, z + high, 6, steel, MAT_STEEL);
  const at = (u: number, v: number): Vec3 => [x + 0.14 + u * 1.9, y + 0.12 + 0.16 * Math.sin(u * 6) + u * 0.5, z + high - 0.2 - v * 1.25 - u * u * 0.3];
  for (let i = 0; i < across; i++) for (let k = 0; k < down; k++)
    g.panel(f, at(i / across, (k + 1) / down), at((i + 1) / across, (k + 1) / down), at((i + 1) / across, k / down), at(i / across, k / down), color((i + 0.5) / across, (k + 0.5) / down), MAT_STONE);
}
