import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { noise, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { palm, tree } from "./planting";

/**
 * Conservatory Valley: the lawns, walks and carpets of flowers before the
 * Conservatory of Flowers, and the nursery behind it. From OpenStreetMap: the
 * lawn's outline, every walk, the two rings of flower beds, the crescent, the
 * floral clock and the hedged panel across from it, the steps, the kiosks,
 * the greenhouses' outlines and the trees in front. Guessed: what grows in
 * each bed, the greenhouses' form, the palms and the trees on the hill behind.
 */
const BASE = 75.45;
const ground = rolling(-100, -112, 12, [
  [74.4, 74.4, 74.6, 74.6, 74.7, 75.5, 75.4, 74.5, 73.1, 73.7, 74.1, 73.7, 73.5, 73.7, 73.4, 73.8, 74.8, 76],
  [74.4, 74.9, 75.2, 75.1, 74.7, 74.2, 73.5, 72.9, 72, 72.5, 73, 73, 72.8, 72.9, 73.1, 73.4, 75.1, 76.4],
  [75.2, 75.3, 74.6, 73.7, 73.2, 72.9, 72.7, 72, 72.1, 72.1, 72, 72, 71.9, 72.8, 73.3, 73.4, 74.7, 75.4],
  [73.5, 72.8, 72.3, 72.1, 71.9, 71.9, 71.9, 71.9, 72, 72, 72.1, 72, 72, 72.8, 73.5, 73.4, 74.4, 74.9],
  [72.6, 72.3, 72.2, 72, 71.9, 72.1, 72.3, 72.5, 72.6, 72.5, 72.1, 72, 72.5, 72.8, 73.1, 73, 73.3, 73.5],
  [73.9, 73.2, 72.5, 72.6, 72.4, 72.5, 72.8, 72.6, 72.7, 72.6, 73.5, 73, 72.5, 73.5, 73.2, 72.9, 73, 73.1],
  [74.6, 74.6, 73.5, 73.2, 73.4, 73.9, 74.1, 74.6, 74.6, 74.6, 74.6, 74, 73.7, 72.8, 72.8, 72.7, 72.8, 72.9],
  [76.3, 75.5, 74.8, 74.4, 74.7, 75.4, 75.3, 75.4, 75.3, 75.5, 75.3, 76.2, 74.7, 73.1, 72.8, 72.9, 72.7, 72.6],
  [77.3, 77.1, 76, 75.5, 75.5, 75.5, 75.3, 75.3, 75.3, 75.3, 75.3, 76, 75.2, 73.1, 72.7, 73.1, 73.2, 73],
  [78.2, 77.9, 77.3, 76.9, 76.5, 75.9, 75.5, 75.4, 75.5, 75.5, 75.4, 75.5, 75.3, 75.1, 74.6, 74, 74.9, 74.7],
  [79.4, 78.1, 78, 77.9, 78.3, 76.8, 75.9, 75.7, 76.9, 76.8, 77, 78.3, 77.5, 77.5, 77.3, 77.4, 79.8, 78.4],
  [79.4, 78.1, 78.4, 78.8, 80, 78.4, 79.3, 78.4, 78.9, 79.2, 78.3, 79.6, 79.3, 79.1, 80.6, 80.6, 82.5, 81.8],
  [78.9, 78.5, 79.1, 79.6, 79.5, 79.7, 80.8, 82.5, 82, 81.7, 82.4, 82.7, 82.3, 82.4, 82.7, 83.6, 84.8, 84.7],
  [79, 79, 78.7, 79.9, 80.4, 80.2, 81, 82.2, 83.2, 83, 84.5, 84.2, 83.9, 84.1, 84.1, 84.8, 86, 85.1],
  [78.9, 78.2, 76.4, 77.7, 80, 80.4, 81.5, 82.6, 82.4, 83.5, 84.6, 84.7, 84.3, 85.8, 85.8, 86.1, 86.2, 85.8],
  [77.6, 77.1, 76.2, 76.3, 77.4, 78.5, 79.9, 80.8, 79.6, 81.4, 81.9, 82.2, 83.1, 84.5, 85.4, 85.4, 85.6, 85.4],
  [77.3, 76.6, 76.1, 76.1, 77.3, 77.1, 77, 75, 73.5, 72.7, 72.4, 73.7, 77.6, 80.9, 83.7, 85.5, 84.5, 84.3],
  [77.1, 76.9, 75.8, 75, 74.8, 75.5, 74.6, 71.6, 68.1, 66.4, 67.2, 68.5, 71.9, 76.5, 80.2, 82.2, 82.5, 81.9],
  [77.7, 77.1, 76.2, 74.7, 73, 70.5, 69.5, 66.4, 64.3, 64.4, 65.2, 66.1, 68.7, 72.4, 75.3, 76.6, 77.7, 79.1],
]);
const lie = (x: number, y: number) => ground(x, y) - BASE;
const over = (metres: number) => (x: number, y: number) => lie(x, y) + metres;

const LAWN: Point[] = [
  [-66.9, -48.7], [-56.8, -57.2], [-59.9, -60.8], [-62.3, -66.6], [-62.5, -71], [-61.2, -75.2], [-57.2, -80.6], [-53.4, -82.7], [-9.5, -82.3],
  [-9.4, -94.5], [3.4, -94.4], [3.3, -82.1], [46.2, -81.8], [50, -79.8], [53.1, -76.5], [55.7, -70.4], [55.8, -68.2], [55.1, -64], [53.4, -60.2],
  [50.5, -46.5], [60.7, -36.8], [54.3, -27.5], [52.8, -19.4], [54, -11.8], [56.9, -8.2], [36, -4], [-42, 2], [-48.4, -5.5], [-57.4, -12.4], [-69, -25.7],
  [-81.5, -37.4], [-88, -42.8],
];
const WALKS: Point[][] = [
  [[-8.7, -50.6], [-7.6, -102.6], [-5, -107.7], [-1.3, -108], [0.7, -106.8], [2, -103.1], [1.4, -50.5]],
  [[68.3, -31.9], [60.7, -36.8], [50.5, -46.5], [47.2, -48.3], [39.5, -50.2], [-52.8, -50.8], [-66.9, -48.7], [-88.4, -42.9]],
  [[-88.4, -42.9], [-81.5, -37.4], [-69, -25.7], [-57.4, -12.4], [-48.4, -5.5], [-41.1, 7]],
  [[-57.4, -12.4], [-49.8, -17.2], [-39.8, -20.6], [37.3, -19.9]],
  [[63.5, -3.6], [56.9, -8.2], [54, -11.8], [53.1, -15], [52.8, -19.4], [54.3, -27.5], [60.7, -36.8]],
  [[-3.8, -38.4], [-4.2, -20.3], [-4.1, -15.4]], [[-3.6, -46.3], [-3.5, -50.5]], [[37.3, -19.9], [52.8, -19.4]],
];
/** Beds as west, south, east and north edges, in the order of the two rings. */
const BEDS: [number, number, number, number][] = [
  [-39, -57.6, -32.1, -53.7], [-18.6, -57.5, -11.7, -53.7], [4.6, -57.3, 11.4, -53.5], [24.9, -57.3, 31.8, -53.4],
  [-38.6, -82.4, -31.7, -78.6], [-18.2, -82.2, -11.4, -78.5], [4.9, -82, 11.7, -78.2], [25.2, -81.8, 32.1, -78.1],
  [-36, -73, -11.5, -69], [-36, -67.2, -11.5, -63.2], [4.6, -72.7, 29.1, -68.6], [4.6, -66.7, 29.1, -62.8], [-5.4, -92.3, -1.5, -53.7],
];
const ROUNDS: [number, number, number][] = [
  [-45, -55.6, 1.9], [-25.5, -55.7, 1.9], [18.3, -55.2, 1.9], [38.1, -55.2, 1.9], [-44.6, -80, 1.9], [-25.1, -80, 1.9], [18.6, -79.6, 1.9], [38.3, -79.5, 1.9],
  [-47.1, -68.1, 4.9], [40.3, -67.7, 4.9],
];
const CRESCENT: Point[] = [
  [46.2, -81], [50, -79.2], [53.1, -76.2], [55.2, -70.4], [55, -66], [54, -62.1], [53, -60.2], [50.5, -56.5], [46.8, -53.7], [45.8, -55.7],
  [48.9, -58], [51.4, -61], [52.8, -64.5], [53, -68.4], [52.2, -72.2], [50.4, -75.4], [48.2, -77.9],
];
const TREES: Point[] = [[-62.2, -30.8], [-36.7, -25.5], [-16.3, -29.9], [-14.9, -33.1], [7, -39.1], [6.8, -30.2], [10.6, -25.6], [26.8, -25.3], [42.2, -31.5], [66.7, -78.3], [71.4, -65.1], [79.5, -48.9]];
const HOUSES: [Point, Point, Point, number, number][] = [
  // Two corners of a long side, one more corner, the height and the number of gables.
  [[37.8, 10], [57.9, 7], [59.6, 18.5], 4, 3], [[-30.2, 23.6], [-7.4, 23.5], [-7.4, 31.7], 2.5, 2], [[-53, 21.2], [-43.2, 29.7], [-45.7, 32.6], 2.5, 1],
  [[-57.4, 25.8], [-51.6, 30.6], [-53.6, 33], 2.5, 1], [[-40.3, 31.3], [-33.4, 34.3], [-34.7, 37.3], 2.5, 1], [[5, 26.6], [11.3, 26.4], [11.4, 28.9], 2.6, 1],
  [[11.9, 25.8], [20.4, 23.6], [21.2, 26.7], 2.6, 1], [[22.5, 23.2], [30.6, 19.5], [31.6, 21.7], 2.6, 1],
];

const grass: RGB = [0.13, 0.205, 0.095], clipped: RGB = [0.08, 0.15, 0.065];
const HUES: RGB[] = [[0.31, 0.1, 0.11], [0.35, 0.265, 0.1], [0.22, 0.125, 0.235], [0.34, 0.32, 0.27], [0.33, 0.17, 0.09], [0.31, 0.17, 0.215]];
const oblong = ([w, s, e, n]: [number, number, number, number], by: number): Point[] => [[w + by, s + by], [e - by, s + by], [e - by, n - by], [w + by, n - by]];
const round = (x: number, y: number, r: number): Point[] =>
  Array.from({ length: 20 }, (_, k) => [x + r * Math.cos((k / 20) * Math.PI * 2), y + r * Math.sin((k / 20) * Math.PI * 2)]);

export function gardens(g: GeoBuilder) {
  const f = g.frame(-122.46018, 37.7726, 6);
  drape(g, f, LAWN, over(0.45), grass, 7);
  trails(g, f, WALKS, 1.7, over(0.7), [0.33, 0.315, 0.285], () => false, 1);
  flowers(g, f);
  bank(g, f);
  nursery(g, f);
  TREES.forEach((at, i) => tree(g, f, at, i + 3, 0.6 + 0.3 * noise(i, 4), lie(...at)));
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) palm(g, f, [-4 + s * (19 + i * 9), -24.5], i * 2 + s, over(0)(0, -24), 0.75);
  // Woods on the hill behind, clear of the drive that runs through them.
  for (let i = 0; i < 95; i++) {
    const at: Point = [-92 + 190 * noise(i, 1), 23 + 74 * noise(i, 2)], [x, y] = at;
    const drive = 49 + Math.min(0, (x + 24) * 0.42) + Math.max(0, (x + 24) * 0.077);
    if (Math.abs(y - drive) < 8 || (y < 41 && x > -62 && x < 64) || (x < -60 && y < 34)) continue;
    tree(g, f, at, i, 1.15 + 0.75 * noise(i, 3), lie(x, y));
  }
}

/** Carpets of flowers: a clipped edge, a ring of one colour and a heart of another. */
function flowers(g: GeoBuilder, f: LocalFrame) {
  const bed = (ring: (by: number) => Point[], deep: number, hue: number) =>
    [clipped, HUES[hue % 6], shade(HUES[(hue + 2) % 6], 1.15), [0.13, 0.22, 0.1] as RGB].forEach((color, i) => {
      if (i * 0.55 < deep) drape(g, f, ring(i * 0.55), over(0.77 + i * 0.18), color, 4);
    });
  BEDS.forEach((b, i) => bed((by) => oblong(b, by), 1.9, i));
  ROUNDS.forEach(([x, y, r], i) => bed((by) => round(x, y, r - by * (r > 3 ? 2 : 1)), 1.9, i + 1));
  drape(g, f, CRESCENT, over(0.77), HUES[0], 4);
  // The floral clock leans on the bank, a hedge on three sides; its fellow lies to the west.
  for (const [x, hue] of [[27.5, 3], [-35.4, 1]]) {
    drape(g, f, oblong([x - 3.7, -41.7, x + 3.7, -30.6], 0), over(0.77), clipped, 3);
    drape(g, f, round(x, -36.3, 3.2), over(0.95), HUES[hue], 2.5);
    drape(g, f, round(x, -36.3, 2.3), over(1.13), HUES[(hue + 2) % 6], 2.5);
    drape(g, f, round(x, -36.3, 0.7), over(1.31), HUES[(hue + 1) % 6], 2.5);
    if (hue === 3) for (const [long, turn] of [[2.1, 0.6], [1.5, 2.6]]) {
      const [c, s] = [Math.cos(turn), Math.sin(turn)], at = (a: number, b: number): [number, number, number] => [x + c * a - s * b, -36.3 + s * a + c * b, over(1.55)(x + c * a - s * b, -36.3 + s * a + c * b)];
      g.panel(f, at(-0.3, -0.13), at(long, -0.05), at(long, 0.05), at(-0.3, 0.13), [0.66, 0.65, 0.6], MAT_STONE);
    }
  }
}

/** The steps up the bank, the hedges and lamps on the way to the door, and two kiosks. */
function bank(g: GeoBuilder, f: LocalFrame) {
  stairs(g, f, [-6.3, -1.3], [-46.3, -38.4], [lie(-4, -47) + 0.6, lie(-4, -38) + 0.75], 18, [0.4, 0.39, 0.36], -4);
  for (const x of [-6.8, -0.8]) g.box(f, x, -42.3, 0.5, 8.2, -4, lie(-4, -38) + 0.95, [0.44, 0.43, 0.39], MAT_STONE);
  for (const x of [-14.2, 6]) {
    g.box(f, x, -24.8, 4.5, 2.7, -2, lie(x, -24) + 2.9, [0.13, 0.17, 0.14], MAT_STONE);
    g.box(f, x, -24.8, 5, 3.2, lie(x, -24) + 2.9, lie(x, -24) + 3.15, [0.2, 0.23, 0.2], MAT_STONE);
  }
  for (const s of [-1, 1]) {
    g.box(f, -4 + s * 2.7, -29.5, 0.9, 13, -1, lie(0, -28) + 1.1, [0.085, 0.15, 0.07], MAT_FOLIAGE);
    // Flowers at the foot of the glass.
    for (const [x0, x1] of [[5, 19], [34, 35]]) drape(g, f, [[s * x0 - 4, -17.6], [s * x1 - 4, -17.6], [s * x1 - 4, -16.2], [s * x0 - 4, -16.2]], over(0.9), HUES[s > 0 ? 5 : 1], 4);
    for (const y of [-23, -34]) {
      g.cylinder(f, -4 + s * 4.6, y, 0.12, 0.12, 0, 0.12, 0.12, lie(0, y) + 3.8, 6, [0.12, 0.13, 0.12], MAT_STEEL);
      g.dome(f, -4 + s * 4.6, y, 0.26, 0.26, lie(0, y) + 3.8, 0.45, 3, 8, [0.8, 0.68, 0.46], MAT_EMISSIVE);
    }
  }
}

/** Greenhouses with whitewashed roofs, in rows of low gables. */
function nursery(g: GeoBuilder, f: LocalFrame) {
  const wall: RGB = [0.36, 0.4, 0.38], roof: RGB = [0.52, 0.535, 0.52], bar: RGB = [0.6, 0.6, 0.57];
  for (const [a, b, c, high, gables] of HOUSES) {
    const [long, deep] = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])];
    const mid: Point = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], foot = lie(...mid);
    const h = g.frame(...g.lngLatAt(f, ...mid), 6 + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
    g.box(h, 0, 0, long, deep, foot - 3, foot + high, wall, MAT_STONE);
    const wide = deep / gables, rise = foot + high + wide * 0.32, eave = foot + high - 0.1;
    for (let i = 0; i < gables; i++) {
      const [y0, y1] = [-deep / 2 + i * wide, -deep / 2 + (i + 1) * wide], ym = (y0 + y1) / 2, e = long / 2 + 0.3;
      g.panel(h, [-e, y0, eave], [e, y0, eave], [e, ym, rise], [-e, ym, rise], roof, MAT_STONE);
      g.panel(h, [e, y1, eave], [-e, y1, eave], [-e, ym, rise], [e, ym, rise], shade(roof, 0.92), MAT_STONE);
      g.tri(h, [e, y0, eave], [e, y1, eave], [e, ym, rise], wall, MAT_STONE);
      g.tri(h, [-e, y1, eave], [-e, y0, eave], [-e, ym, rise], wall, MAT_STONE);
    }
    const n = Math.round(long / 2);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) g.box(h, -long / 2 + 0.4 + (i * (long - 0.8)) / n, (s * deep) / 2, 0.16, 0.44, foot - 1, foot + high - 0.35, bar, MAT_STONE);
  }
}
