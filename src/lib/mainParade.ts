import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import { car, kerbs, lamp, rect } from "./groundwork";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_STONE } from "./materials";
import { row, tree } from "./planting";

/**
 * The Main Parade at the Presidio and the front gardens of the barracks that
 * look onto it. From OpenStreetMap: the outlines of the lawns and the car
 * park, the walks to every porch and across the grass, and the single trees.
 * The slope is the map's terrain. Guessed: the bays, the cars, the lamps and
 * the shrubs along the barracks' walls.
 */
export const mainParade: typeof LANDMARK_BUILDERS = [["Main Parade", parade]];

const BASE = 18.3;
const LAND = rolling(-30, -245, 20, [
  [26.7, 26.4, 26.3, 25.8, 25.8, 25.6, 25.4, 25.7, 26.5, 27.1, 27.3, 26.9],
  [26.2, 25.8, 25.6, 25.3, 25, 24.8, 24.7, 25, 25.6, 25.8, 26.2, 25.8],
  [25.6, 24.9, 24.7, 24.6, 24.3, 24.1, 23.9, 23.8, 24.4, 24.8, 24.8, 24.8],
  [24.5, 24.5, 24.1, 23.8, 23.5, 23.3, 23.2, 23.2, 23.6, 23.8, 23.9, 24],
  [23.6, 23.9, 23.7, 23, 22.6, 22.6, 22.6, 22.6, 22.9, 22.9, 22.9, 23.1],
  [22.4, 22.4, 22.2, 22, 21.9, 21.8, 21.9, 22.1, 22.2, 22.2, 22.2, 22.3],
  [21.7, 22.1, 21.7, 21.4, 21, 21.1, 21.2, 21.3, 21.5, 21.5, 21.7, 21.7],
  [20.9, 21.6, 21.4, 20.6, 20.2, 20.3, 20.4, 20.8, 20.8, 20.9, 21, 21.1],
  [19.7, 20.2, 19.9, 19.6, 19.5, 19.5, 19.5, 19.7, 20, 20.3, 20.5, 20.5],
  [19, 19.5, 19.3, 18.9, 18.6, 18.6, 18.7, 18.8, 19.2, 19.5, 19.6, 19.9],
  [18.3, 19.1, 19, 18.2, 17.9, 17.8, 17.8, 18, 18.2, 18.9, 19.1, 19.2],
  [17.4, 17.3, 17.5, 17.3, 17.1, 17.1, 17.1, 17.2, 17.6, 18.3, 18.7, 18.8],
  [16.6, 16.7, 16.8, 16.6, 16.4, 16.3, 16.4, 16.4, 16.9, 17.8, 18.2, 18.1],
  [15.9, 16.1, 16.4, 15.9, 15.6, 15.7, 15.6, 15.9, 16.5, 17.2, 17.7, 17.7],
  [15.2, 15.1, 15.2, 15.1, 14.9, 14.9, 15, 15.1, 15.8, 16.8, 17.2, 17.2],
  [14.9, 14.8, 14.5, 14.3, 14.1, 14.2, 14.4, 14.7, 15.1, 16.2, 16.8, 16.6],
  [13.9, 14.2, 14.1, 13.6, 13.3, 13.7, 13.8, 14.1, 14.8, 15.9, 16.2, 16.1],
  [11.3, 13.4, 12.9, 12.8, 12.8, 13, 13.3, 13.8, 14.3, 15.6, 15.8, 15.7],
  [5.8, 11.1, 12.3, 12.3, 12.8, 13, 13.2, 13.6, 14.1, 14.6, 15, 14.9],
  [4, 6.8, 9.7, 9.7, 10.5, 12.5, 13.2, 13.8, 14.1, 14.5, 14.8, 14.7],
  [3.5, 4, 4.7, 5.4, 8.8, 12.3, 13.3, 13.7, 14, 14.7, 14.7, 14.5],
]);
const over = (up: number) => (x: number, y: number) => LAND(x, y) - BASE + 0.3 + up;

const PARADE: Point[] = [[95.9, -221.1], [51.2, -217.6], [47.4, -217], [45.7, -216], [42.2, -213.9], [41.9, -211.5], [47.7, 89.9], [48.9, 93.1], [51.8, 92.8], [55.1, 94.4], [65.1, 96.8], [102.5, 102.3], [95.9, -221.1]];
const EAST: Point[] = [[168.7, -220.1], [171.5, -102.8], [139.7, -102], [137.7, -181.6], [142.4, -198.8], [149.8, -214.6], [156.3, -221.3], [162.3, -222.3], [168.7, -220.1]];
const PARKING: Point[] = [[100, -218.8], [106.3, 103.2], [129, 106.9], [133.2, 105.1], [131, 83.7], [134.3, 67.3], [133.3, 18.1], [134.8, -2.2], [133, -87.2], [131, -188.9], [116.8, -204.4], [116.5, -218.7]];
/** Montgomery Street climbs away at a slight angle to the row of barracks. */
const front = (y: number) => 22 + 0.009 * (y + 100), pavement = (y: number) => 33.4 + 0.019 * y, kerb = (y: number) => pavement(y) + 3.7;
const PORCHES = [58, -3.6, -64.5, -125.7, -186];
const CROSSINGS = [71.9, 57.1, 42.2, 28.2, 11, -4, -18.8, -32.3, -50.3, -64.8, -79.7, -93.4, -111.2, -125.8, -140.5, -156, -172.3, -187.3, -201.7];
const TREES: Point[] = [[166.9, -141.5], [154.8, -90.3], [32.7, -209.2], [165.8, -110.8], [108, -139.3], [155.6, -184.5], [34.8, -86.6], [36, 36.4], [109, -108], [144.5, -114.4], [32, -167.7], [155.5, -142.4], [33.2, -106.7], [36.4, 64], [36.1, 50.1], [35.5, 15.7], [35.3, 2.9], [35, -11.5], [35, -24.3], [34.7, -45.5], [34.4, -58.2], [34, -71.8], [33.3, -119.6], [32.7, -132.9], [32.4, -146.2], [32, -181.1], [31.9, -194.5]];

const grass: RGB = [0.112, 0.186, 0.08], path: RGB = [0.37, 0.355, 0.32], tar: RGB = [0.2, 0.2, 0.205], paint: RGB = [0.46, 0.45, 0.41], stone: RGB = [0.4, 0.385, 0.355];

function parade(g: GeoBuilder) {
  const f = g.frame(-122.4587, 37.8014, -30), ys = Array.from({ length: 15 }, (_, i) => -211 + (i * 294) / 14);
  // The gardens reach back between the barracks, behind the line of their fronts.
  const gardens: Point[] = [...ys.map((y): Point => [kerb(y), y]), [15, 83]];
  for (const y of PORCHES) gardens.push([15, y + 23.8], [18.4, y + 23.8], [18.4, y - 23.8], [15, y - 23.8]);
  gardens.push([15, -211]);
  drape(g, f, gardens, over(0), grass, 7);
  drape(g, f, PARADE.slice(0, -1), over(0), grass, 8);
  drape(g, f, EAST.slice(0, -1), over(0), shade(grass, 0.94), 8);
  kerbs(g, f, ys.map((y): Point => [kerb(y), y]), over(0), 0.32, stone);
  for (const lawn of [PARADE, EAST]) kerbs(g, f, lawn, over(0), 0.32, stone);
  const line = (at: (y: number) => number): Point[] => [-207, -140, -70, 0, 80].map((y): Point => [at(y), y]);
  trails(g, f, [line(front), line(pavement), ...CROSSINGS.map((y): Point[] => [[PORCHES.some((p) => Math.abs(p - y) < 2) ? 20.4 : front(y), y], [kerb(y) - 1.4, y]])], 1.05, over(0.28), path, undefined, 0.8);
  trails(g, f, [[[48, 28.1], [100, 26.8]], [[45.6, -93.8], [97, -94.7]]], 1.3, over(0.28), path, undefined, 0.8);

  drape(g, f, PARKING, over(-0.12), (x, y) => [shade(tar, 0.92 + 0.16 * noise(Math.round(x / 11), Math.round(y / 11))), MAT_STONE], 8);
  // The aisles run the length of the car park, with bays on both sides.
  for (const [x, low, high, turn] of [[113.6, -183, -97, 180], [118.6, 0, 84, 180], [130, -80, 60, 0], [128.6, -180, -97, 0]])
    for (let y = low, k = 0; y < high; y += 2.8, k++) {
      drape(g, f, rect(x - 2.4, x + 2.4, y - 0.1, y + 0.1), over(0.1), paint, 6, MAT_STONE);
      if (y + 2.8 < high && noise(k + 3 * x) < 0.4) car(g, f, x, y + 1.4, over(-0.05)(x, y + 1.4), turn, k * 5 + x);
    }
  for (let y = -200, k = 0; y < 78; y += 6.6, k++) if (noise(k, 5) < 0.42) car(g, f, kerb(y) + 1.5, y, over(-0.15)(kerb(y) + 1.5, y), 89, k * 3 + 1);

  TREES.forEach((at, i) => tree(g, f, at, i, 1.15 + 0.45 * noise(i, 3), over(0)(...at)));
  // Shrubs under the windows, on both sides of each porch.
  for (const y of PORCHES) for (const s of [-1, 1]) for (const [a, b] of [[8, 13], [13, 18], [18, 22.6]]) {
    const [p, q] = [y + s * a, y + s * b], bed = g.frame(...g.lngLatAt(f, 19.8, p), (Math.atan2(f.sin, f.cos) * 180) / Math.PI + 90 * s);
    row(g, bed, 0.3, Math.abs(q - p) - 0.2, 0, over(0)(19.8, (p + q) / 2), y + 7 * a + s, 0.8);
  }
  for (const y of [-196, -154, -102, -36, 20, 50, 78]) lamp(g, f, pavement(y) + 2.2, y, over(0)(pavement(y) + 2.2, y), 4);
  for (const y of [-190, -140, -94.7, -50, -10, 26.8, 70]) lamp(g, f, 98.6 + y * 0.02, y - 2, over(0)(98.6 + y * 0.02, y), 4);
}
