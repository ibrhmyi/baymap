import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import { car, kerbs, lamp } from "./groundwork";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_STONE } from "./materials";
import { row, tree } from "./planting";

/**
 * The yards behind the Montgomery Street barracks. From OpenStreetMap: the
 * courts between the wings, the walk along Taylor Road, the walks between the
 * barracks and the aisles of the car parks; the slope is the map's terrain.
 * Guessed: that the ground between is grass, the bays, the cars, the lamps,
 * the shrubs and the trees.
 */
export const barracksYards: typeof LANDMARK_BUILDERS = [["Barracks yards", yards]];

const LAND = rolling(-80, -225, 10, [
  [28, 27.7, 27.4, 26.9, 26.6, 26.2, 26.1, 25.7, 25.6, 25.6, 25.5],
  [27.4, 27.1, 26.7, 26.6, 26.4, 26.2, 25.8, 25.6, 25.5, 25.2, 25.1],
  [27, 26.8, 26.6, 26.4, 26.1, 25.6, 24.9, 24.8, 24.6, 24.7, 24.7],
  [26.8, 26.3, 26.1, 25.5, 25.3, 25, 24.7, 24.6, 24.5, 24.5, 24.3],
  [26, 25.6, 25.1, 24.9, 24.7, 24.4, 24.5, 24.5, 24.4, 24.1, 23.9],
  [25.3, 24.9, 24.6, 24.3, 24.1, 24, 24.2, 24.2, 24, 23.8, 23.6],
  [25, 24.7, 24.2, 23.7, 23.4, 23.6, 24, 24.1, 24, 23.8, 23.2],
  [24.6, 24.3, 23.9, 23.5, 23, 22.9, 23.2, 23.3, 23.1, 23, 22.7],
  [24.3, 24, 23.6, 23.1, 22.6, 22.4, 22.4, 22.2, 22.2, 22.2, 22.2],
  [24, 23.6, 23.2, 22.7, 22.2, 22, 22.2, 22.2, 22, 22, 21.8],
  [23.6, 23.3, 22.8, 22.3, 21.7, 21.6, 22, 22.1, 22.1, 21.8, 21.6],
  [23, 22.8, 22.6, 21.9, 21.2, 21.2, 21.9, 21.9, 21.7, 21.5, 21.3],
  [22.4, 22.4, 22.3, 21.5, 20.8, 20.8, 21.8, 21.8, 21.6, 21.5, 21],
  [22.1, 22, 21.7, 21.1, 20.4, 20.3, 20.8, 20.8, 21, 20.7, 20.5],
  [21.9, 21.9, 21.2, 20.6, 20.1, 19.7, 20, 20.1, 20, 20, 19.8],
  [21.8, 21.7, 20.6, 20, 19.6, 19.3, 19.7, 19.8, 19.6, 19.5, 19.3],
  [21.5, 20.6, 19.8, 19.6, 19.1, 18.9, 19.5, 19.4, 19.5, 19.3, 19.1],
  [21.6, 20.8, 19.7, 19, 18.8, 18.5, 19.2, 19.4, 19.2, 19.1, 18.9],
  [21.1, 21.1, 19.6, 18.6, 18.3, 18.2, 19, 19.2, 19.1, 19.1, 18.6],
  [20.1, 20, 19.2, 18.4, 18, 17.8, 18.4, 18.4, 18.4, 18.4, 18.3],
  [19.7, 19.4, 18.9, 18.1, 17.6, 17.4, 17.4, 17.3, 17.2, 17.4, 17.5],
  [19.1, 19, 18.4, 17.5, 17.1, 17, 17.1, 16.9, 16.9, 17, 17],
  [18.6, 18.3, 17.9, 17.1, 16.8, 16.6, 16.7, 16.7, 16.7, 16.8, 16.8],
  [17.5, 17.9, 17.5, 17, 16.7, 16.2, 16.4, 16.4, 16.5, 16.5, 16.5],
  [14.8, 17.2, 17.3, 16.8, 16.1, 15.7, 16.2, 16, 16.4, 16.5, 16.3],
  [9.1, 14.6, 16.9, 16.6, 16, 15.4, 15.4, 15.4, 15.8, 16, 15.9],
  [6.6, 11, 15.2, 16.3, 15.8, 15.1, 15.2, 15.1, 14.9, 15.1, 15.1],
  [5.5, 7.2, 11.9, 15.7, 15.5, 14.9, 14.9, 14.9, 14.8, 14.8, 14.7],
  [4.7, 5.3, 7.7, 13.1, 15.2, 14.8, 14.7, 14.7, 14.7, 14.5, 14.3],
  [4, 4.9, 6.6, 10.5, 14.5, 14.6, 14.5, 14.6, 14.4, 14.3, 14],
  [3.8, 4.4, 6.3, 8, 12.3, 14.4, 14.2, 14.3, 14.2, 14.1, 13.8],
  [3.9, 3.9, 4.7, 7.1, 10.2, 13.5, 13.9, 14, 14, 14, 13.7],
]);
const BASE = 19.3;
const over = (up: number) => (x: number, y: number) => LAND(x, y) - BASE + 0.3 + up;
const walk = (y: number) => -28 + 0.0135 * (y + 31);
/** Each barracks from south to north: its two ends, its back, and the court's two sides and end. */
const BARRACKS = [[-209.6, -162.4, -22, -194.6, -176.3, -2], [-149.6, -101.8, -20.7, -133.9, -115.4, -0.7], [-88.2, -40.7, -19.6, -73, -54.2, 0.2], [-26.9, 20.7, -18.6, -11.9, 6.8, -17], [34.5, 81.6, -17.4, 49.4, 68.2, -0.9]];
const grass: RGB = [0.105, 0.175, 0.077], path: RGB = [0.37, 0.355, 0.32], tar: RGB = [0.2, 0.2, 0.205], paint: RGB = [0.42, 0.41, 0.375], stone: RGB = [0.4, 0.385, 0.355];
/** Rows of bays: the side of the aisle they lie on, their line at the aisle, and from where to where. */
const BAYS = [[1, -49.4, -166, -98], [-1, -55.4, -166, -128], [1, -48, -88, -48], [-1, -54.2, -88, -48], [-1, -54, -13.5, 3]];
const LOTS: Point[][] = [
  [[-61.5, -174.2], [-34.6, -174.8], [-34.6, -169.4], [-43.8, -169], [-43.6, -95.2], [-56.2, -94.8], [-56.4, -126], [-61.2, -126.4]],
  [[-60, -90.6], [-42.2, -91], [-42.2, -46.2], [-32.6, -46.2], [-32.6, -41.6], [-59.8, -41.2]],
  [[-59.8, -19.2], [-32.4, -19.4], [-32.4, -14.6], [-47.6, -14.4], [-48.6, 9.4], [-54.4, 9.2], [-59.6, 4]],
];
const TREES: Point[] = [[-25.6, -204], [-26, -156], [-14, -156.4], [2, -155.6], [-25.4, -118], [-13.5, -124.6], [-25, -81], [-12, -98], [5, -88.9], [-24.4, -47], [-9, -36.8], [-23.6, 15], [-10, 26], [8, 27.4], [-22.6, 44], [-9.4, 58.6], [-39.2, -160], [-38.6, -143], [-39.4, -124], [-38.8, -106], [-37.6, -84], [-38, -67], [-37.4, -52]];

function yards(g: GeoBuilder) {
  const f = g.frame(-122.4587, 37.8014, -30);
  const lawn: Point[] = [];
  for (const [south, north, back, from, to, end] of BARRACKS) lawn.push([15, south + 0.4], [back + 0.4, south + 0.4], [back + 0.4, from - 0.4], [end + 0.4, from - 0.4], [end + 0.4, to + 0.4], [back + 0.4, to + 0.4], [back + 0.4, north - 0.4], [15, north - 0.4]);
  const inner = lawn.slice(1, -2), edge = [50, 0, -50, -100, -150, -211].map((y): Point => [walk(y) + 1.4, y]);
  drape(g, f, [...inner, [-17, 72], [-21.6, 62], ...edge, [-21.6, -211]], over(0), grass, 6);
  kerbs(g, f, edge, over(0), 0.3, stone, 1, 0.14);
  for (const [a, b] of [[-168, -96.5], [-89.5, -47.6]]) {
    const bed: Point[] = [[-43.4, a], [-35.6, a], [-35, b], [-41.8, b]];
    drape(g, f, bed, over(0.1), shade(grass, 0.94), 6);
    kerbs(g, f, [...bed, bed[0]], over(0), 0.34, stone, 1, 0.14);
  }
  trails(g, f, [[-207, -145, -91.6, -31.3, 28.6, 50].map((y): Point => [walk(y), y])], 0.8, over(0.12), path, undefined, 0.8);
  trails(g, f, [[[walk(-31) + 1.6, -31.3], [15, -32]], [[walk(-92) + 1.6, -91.6], [15, -93.2]], [[walk(-156) + 1.6, -156], [15, -156]], [[walk(32) + 1.6, 31.8], [15, 31.5]]], 1, over(0.48), path, undefined, 1);

  for (const lot of LOTS) {
    drape(g, f, lot, over(0), (x, y) => [shade(tar, 0.9 + 0.18 * noise(Math.round(x / 9), Math.round(y / 9))), MAT_STONE], 6);
    kerbs(g, f, [...lot, lot[0]], over(-0.12), 0.32, stone, 1, 0.12);
  }
  for (const [n, [side, x, south, north]] of BAYS.entries()) for (let i = 0, y = south; y <= north; i++, y += 2.8) {
    const far = x + side * 4.7, up = over(0.18);
    g.panel(f, [x, y - 0.07, up(x, y)], [x, y + 0.07, up(x, y)], [far, y + 0.07, up(far, y)], [far, y - 0.07, up(far, y)], paint, MAT_STONE);
    const mid = x + side * 2.4;
    if (y + 2.8 <= north && noise(i, n + 2) < 0.6) car(g, f, mid, y + 1.4, over(0)(mid, y + 1.4), side < 0 ? 0 : 180, i + n * 31);
  }
  for (const [i, [x, y]] of TREES.entries()) tree(g, f, [x, y], i, 0.8 + 0.45 * noise(i, 4), over(0)(x, y));
  for (const [i, [south, north, back, from, to, end]] of BARRACKS.entries()) {
    const wall = g.frame(...g.lngLatAt(f, back - 0.9, 0), 60);
    for (const [a, b] of [[south + 1, from - 1], [to + 1, north - 1]]) for (let y = a; y + 3 < b; y += 3.4) row(g, wall, y, y + 2.8, 0, over(-0.05)(back - 0.9, y + 1.4), i * 9 + y, 0.5);
    if (end - back > 5) lamp(g, f, back - 1.6, (from + to) / 2, over(0)(back - 1.6, (from + to) / 2), 3);
  }
  for (const [x, y] of [[-44.4, -150], [-44.4, -112], [-42.8, -76], [-42.8, -54], [-31, -124], [-30.4, -60], [-29.8, 0]]) lamp(g, f, x, y, over(0)(x, y), 4);
}
