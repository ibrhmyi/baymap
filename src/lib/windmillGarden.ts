import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_FOLIAGE, MAT_STONE } from "./materials";
import { row, tree } from "./planting";

/**
 * The ground about the Dutch Windmill. From OpenStreetMap: the outline of the
 * Queen Wilhelmina Tulip Garden beside it, the service road that circles its
 * base, the paths and the low building to the north, the benches, and thirty
 * of the trees. The slopes are the map's terrain. Guessed: how the beds of
 * tulips are laid out and coloured, the woods' other trees, and all sizes.
 */
export const windmillGarden: typeof LANDMARK_BUILDERS = [["Tulip garden", garden]];

// In metres from the mill, x to the east.
const terrain = rolling(-60, -80, 10, [
  [7.7, 8.1, 7.5, 7, 8.6, 10.8, 11.8, 12.1, 11.8, 11.9, 12.1, 12.1, 12.1, 12.3, 12.1, 12.3, 12.3, 12.6, 12.6],
  [7.9, 8.2, 7.3, 7.6, 9.7, 11.4, 11.9, 11.8, 11.8, 12, 11.9, 12, 12.1, 12, 11.7, 11.9, 12.6, 12.9, 12.5],
  [8.4, 8.2, 7.3, 8.5, 11.1, 12, 11.8, 11.9, 11.9, 12.1, 12.2, 11.9, 12.1, 12, 11.7, 12.2, 12.4, 13, 12.4],
  [9.4, 9.8, 8.3, 9.2, 12.2, 12.2, 12.1, 12.1, 12.3, 12.5, 12.1, 12, 12.5, 12.7, 12.5, 12.6, 12.4, 12.4, 12.3],
  [10.8, 11.8, 10.8, 11.1, 12.1, 12.2, 12, 11.6, 11.4, 11.8, 12.3, 12.7, 12.9, 13.2, 13.2, 14, 14.7, 14.3, 13],
  [11.6, 12.4, 11.6, 11.9, 12.7, 12.1, 11.4, 10.7, 10.4, 11.3, 12, 12.5, 12.8, 13.7, 13.4, 14.5, 16.1, 16.7, 14.1],
  [11.4, 12.2, 9.3, 10, 12.5, 11.2, 10.2, 9.7, 9.9, 11.3, 12.1, 12.3, 12.9, 13.5, 14, 14.5, 15.7, 17, 14.9],
  [11.8, 11.1, 7.6, 9.3, 10.1, 9.5, 9.1, 9.1, 10, 11.7, 12.4, 12.3, 12.9, 14.5, 15.1, 15.5, 16, 16.8, 14.9],
  [10.9, 8.8, 7.4, 9.5, 9.1, 8.7, 8.6, 9.4, 11.3, 12.6, 13.5, 12.8, 13.5, 15.4, 16.4, 15.3, 16.8, 15.8, 13.9],
  [8.7, 7.8, 8, 9.5, 9.2, 8.7, 9.8, 11.4, 13.1, 13.7, 14.1, 12.4, 13.3, 17.2, 17.6, 16.4, 15.4, 14.1, 12.6],
  [8, 7.9, 8.3, 10.3, 10.1, 9.8, 11.2, 13.8, 15, 15.3, 15.5, 13.4, 14.6, 17.9, 17.8, 17.6, 16, 13.5, 13],
  [8, 7.9, 8.7, 10.7, 10.2, 9.8, 11.1, 14.1, 15.7, 16.7, 16.7, 14.4, 15.6, 17.7, 17.5, 17.7, 17.6, 14.5, 14],
  [8.1, 8.1, 8.8, 10.6, 9.9, 9, 11.4, 14.9, 16.6, 17.6, 17.1, 15.4, 15.8, 17.6, 17.4, 17.4, 16.6, 14.6, 14.6],
  [8.5, 8.4, 8.8, 9.9, 10.1, 8.9, 11.8, 15.5, 17, 16.7, 16.3, 16, 15.8, 17, 17.5, 17.1, 15.9, 14.4, 14.2],
  [8.8, 9, 9.4, 10.5, 10.8, 10.4, 12.1, 15.8, 17.8, 16.8, 16.1, 15.7, 16.3, 17.3, 17.3, 16.8, 15.8, 14.5, 13.9],
  [9.9, 9.5, 11.5, 13, 14.3, 13.6, 14.4, 15.7, 17.2, 17.2, 16.3, 15.4, 15.6, 16.7, 17, 16.6, 16.1, 15.3, 14.2],
  [11.1, 9.9, 12, 13, 14, 13.5, 13.8, 14.2, 15.2, 15.8, 15.3, 14.4, 14.6, 15.4, 15.9, 15.7, 15.5, 15.3, 14.6],
]);
const BASE = 11.3;
const over = (metres: number) => (x: number, y: number) => terrain(x, y) - BASE + metres;

const LAND: Point[] = [
  [-32, -17], [-20, -19], [-12, -29], [-5, -33], [31, -57], [60, -81], [86, -76], [104, -58], [116, -34], [118, -8], [116, 40], [108, 68], [92, 77], [70, 76], [47, 69], [34, 66], [23, 63], [8, 69], [-6, 72], [-24, 66], [-38, 60], [-44, 50], [-42, 32], [-37, 12], [-35, -8],
];
const BEDS: Point[] = [
  [10.8, -1.6], [11, 1.9], [13.2, 2.6], [15.7, 2.9], [17.8, 2.5], [20.2, 1.4], [22.7, -0.1], [26.7, -3], [32.1, -6], [34, -7.4], [35.2, -8.8], [35.8, -10.2], [35.7, -12], [31, -27.4], [24.4, -39.9], [23.2, -41.4], [18.8, -43.8], [16.9, -43.4], [12.4, -41.5], [8, -39.1], [4.7, -39.2], [-1, -37.3], [2.6, -28.1], [4, -22.4], [4.2, -17.7], [0.9, -13.2], [5.2, -11.8], [8.2, -9.2], [10.1, -5.9],
];
const ROADS: Point[][] = [
  [[-7, -39.8], [-4.7, -35.5], [-1.1, -27.5], [1.1, -22.1], [2, -17.2], [-3.2, -10.2]], [[-1.1, -27.5], [-1.9, -21.5], [-6.3, -13.6], [-9.6, -4.5]],
  Array.from({ length: 25 }, (_, i): Point => [11.2 * Math.cos((i * Math.PI) / 12), 11.2 * Math.sin((i * Math.PI) / 12)]),
];
const PATHS: Point[][] = [
  [[32, -59.6], [37.8, -50.8], [43.8, -21.6], [51.8, -0.1], [53.8, 13.7], [51.8, 29.3], [51.5, 35.7], [46.7, 51.5], [47.5, 71.2]], [[46.7, 51.5], [20.9, 52.3], [8.6, 71.2]], [[20.9, 52.3], [21.7, 33.7], [51.5, 35.7]],
];
// Known trees, from the map.
const TREES: Point[] = [
  [-35.2, 53.6], [-32, 39.4], [-40.5, 37.3], [-38.8, 23.7], [-32.9, 14.8], [-33, -3.1], [-14.3, -12.9], [-25.3, -21.6], [-10.1, -21.3], [10.5, 12.4], [17.7, 16.7], [-1.6, 22.2], [10.5, 29.8], [31.2, 28.9], [30.9, 21.4], [29.4, 15.1], [32.1, 5.7], [43.6, 10], [9.8, 42.7], [24.9, 44.6], [28.8, 35.9], [4.3, 58.7], [22.4, 58.5], [35.3, 56.5], [31.1, -47.5], [48.9, -60.9], [63.6, -73.3], [90.9, -43.6], [104.1, -10.1],
];
const HOUSE: Point[] = [[-21.7, 59.9], [-4.1, 61.1], [-2.1, 30.9], [-19.7, 29.7]];
// Each long bed: its middle, half its length and width, and which way it lies.
const TULIPS: [number, number, number, number, number][] = [
  [17.5, -3, 5, 1.5, -24], [27.5, -10, 5.5, 1.6, -32], [15.5, -11, 4.6, 1.6, -28], [24.5, -18.5, 5.6, 1.6, -34], [12.5, -19.5, 5, 1.6, -30], [20.5, -27, 5.4, 1.6, -34], [11, -28.5, 4.6, 1.5, -30], [15.5, -36, 4.8, 1.5, -30],
];

const grass: RGB = [0.125, 0.225, 0.1], wild: RGB = [0.105, 0.165, 0.085], gravel: RGB = [0.33, 0.3, 0.245], tar: RGB = [0.21, 0.21, 0.215], pale: RGB = [0.42, 0.41, 0.385], timber: RGB = [0.17, 0.25, 0.17];
const bloom: RGB[] = [[0.62, 0.07, 0.06], [0.72, 0.5, 0.06], [0.6, 0.18, 0.32], [0.62, 0.58, 0.5], [0.68, 0.25, 0.05], [0.33, 0.1, 0.36]];

function garden(g: GeoBuilder) {
  const f = g.frame(-122.50941, 37.77044, 0);
  drape(g, f, LAND, over(0), (x, y) => [shade(wild, 0.85 + 0.35 * noise(Math.round(x / 6), Math.round(y / 6))), MAT_FOLIAGE], 5);
  drape(g, f, BEDS, over(0.2), (x, y) => [shade(grass, 0.94 + 0.14 * noise(Math.round(x / 6), Math.round(y / 6))), MAT_FOLIAGE], 4);
  trails(g, f, ROADS, 1.35, over(0.36), tar, undefined, 1);
  trails(g, f, PATHS, 1, over(0.4), gravel, undefined, 1);
  TULIPS.forEach((bed, i) => tulips(g, f, bed, i));
  // Low hedges round the garden, open toward the mill.
  for (let i = 12; i < BEDS.length - 6; i++) {
    const [a, b] = [BEDS[i], BEDS[i + 1]], mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const own = g.frame(...g.lngLatAt(f, ...mid), (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
    row(g, own, -long / 2, long / 2, 0, over(0.1)(...mid), i, 0.7);
  }
  for (const [x, y, turn] of [[11.8, -9.4, -45], [14, -5.8, -30], [3.6, -14.4, 200], [4.9, -19, 180]]) bench(g, f, [x, y], turn);

  // The low building, with a flat roof.
  const top = Math.max(...HOUSE.map(([x, y]) => over(0)(x, y))) + 2.2;
  g.prism(f, HOUSE, top - 6, top, pale, MAT_STONE, shade(pale, 0.72), MAT_STONE);
  const inner = HOUSE.map(([x, y]): Point => [-11.9 + (x + 11.9) * 0.92, 45.4 + (y - 45.4) * 0.95]);
  g.prism(f, inner, top - 0.1, top + 0.3, shade(pale, 0.8), MAT_STONE, shade(pale, 0.6), MAT_STONE);

  TREES.forEach((at, i) => tree(g, f, at, i, 1 + 0.45 * noise(i, 3), over(0)(...at)));
  // The rest of the wood, thinning toward the garden.
  for (let i = 0; i < 120; i++) {
    const at: Point = [-40 + 154 * noise(i, 11), -70 + 142 * noise(i, 12)];
    const [x, y] = at, open = x < 43 && y > -52 && y < 18 && x > -30, road = y < -28 - 0.75 * (x + 5), house = x < 1 && x > -25 && y > 25 && y < 66;
    if (open || road || house || x > 112 || Math.hypot(x - 60, y) > 92 || (x < 0 && y < 18)) continue;
    if ([...TREES, ...PATHS.flat()].some(([a, b]) => Math.hypot(a - x, b - y) < 4.5)) continue;
    tree(g, f, at, i + 40, 1.05 + 0.6 * noise(i, 13), over(0)(x, y));
  }
}

/** A bed of tulips: an edging, then short rows of one colour each. */
function tulips(g: GeoBuilder, f: LocalFrame, [x, y, half, wide, turn]: [number, number, number, number, number], i: number) {
  const own = g.frame(...g.lngLatAt(f, x, y), turn), k = (turn * Math.PI) / 180;
  const z = (a: number, b: number) => over(0)(x + a * Math.cos(k) - b * Math.sin(k), y + a * Math.sin(k) + b * Math.cos(k));
  const oval = Array.from({ length: 16 }, (_, n): Point => [(half + 0.35) * Math.cos((n * Math.PI) / 8), (wide + 0.35) * Math.sin((n * Math.PI) / 8)]);
  drape(g, own, oval, (a, b) => z(a, b) + 0.38, [0.2, 0.14, 0.095], 3, MAT_STONE);
  for (let a = -half + 0.4; a < half; a += 0.62) for (let b = -wide + 0.3; b < wide; b += 0.5) {
    if ((a / half) ** 2 + (b / wide) ** 2 > 0.92) continue;
    const seed = Math.round(a * 13 + b * 7), color = bloom[(i + (Math.abs(a) > half * 0.5 ? 1 : 0)) % bloom.length], up = z(a, b) + 0.38, h = 0.5 + 0.18 * noise(seed, i);
    const cup = (r: number, t: number, high: number): [number, number, number] => [a + r * Math.cos(t), b + r * Math.sin(t), up + high];
    for (let n = 0; n < 4; n++) {
      const [s, t] = [(n * Math.PI) / 2 + seed, ((n + 1) * Math.PI) / 2 + seed];
      g.panel(own, cup(0.2, s, 0), cup(0.2, t, 0), cup(0.26, t, h * 0.55), cup(0.26, s, h * 0.55), [0.13, 0.25, 0.11], MAT_FOLIAGE);
      g.tri(own, cup(0.28, s, h * 0.5), cup(0.28, t, h * 0.5), cup(0, 0, h + 0.12), shade(color, 0.85 + 0.3 * noise(seed, n)), MAT_FOLIAGE);
    }
  }
}

function bench(g: GeoBuilder, f: LocalFrame, at: Point, turn: number) {
  const own = g.frame(...g.lngLatAt(f, ...at), turn), z = over(0.3)(...at);
  g.box(own, 0, 0, 1.8, 0.5, z + 0.38, z + 0.55, timber, MAT_STONE);
  g.box(own, 0, 0.36, 1.8, 0.2, z + 0.6, z + 1.05, timber, MAT_STONE);
  for (const x of [-0.7, 0.7]) g.box(own, x, 0, 0.24, 0.44, z - 0.3, z + 0.39, shade(pale, 0.7), MAT_STONE);
}
