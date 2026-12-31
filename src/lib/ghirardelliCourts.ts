import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import { kerbs, lamp, rect, skylight } from "./groundwork";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { facade, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_TERRACOTTA } from "./materials";
import { row, tree } from "./planting";

/**
 * The courts between the buildings of Ghirardelli Square. From OpenStreetMap:
 * the walks, the retaining walls, the round path about the fountain, the eight
 * sides of the pavilion, the Infill Building, the roof over the passage and
 * three trees by the fountain. The slopes are the map's terrain. Guessed: the
 * brick underfoot, the beds behind the walls, the other trees, the tables, the
 * lamps, the strings of bulbs and what the pavilion and the low building look like.
 */
export const ghirardelliCourts: typeof LANDMARK_BUILDERS = [["Ghirardelli courts", courts]];

const terrain = rolling(-110, -30, 10, [
  [18.9, 19, 19.2, 19.4, 19.5, 19.6, 19.9, 20.1, 20.1, 20.4, 20.5, 20.7, 21.1, 21.5, 21.3],
  [17.9, 18.4, 18.5, 18.6, 18.6, 19.3, 20.4, 20.6, 20.6, 20.5, 20.6, 20.9, 20.8, 20.6, 20.5],
  [16.4, 17.2, 17.6, 17.6, 17.5, 18.4, 20.4, 20.9, 20.6, 20.6, 20.6, 21.1, 20.4, 19.4, 18.9],
  [15.3, 15.8, 18.3, 19.3, 18.7, 18.9, 20.1, 20.6, 20.4, 21, 21, 20.7, 19.3, 18.4, 17.7],
  [13.9, 15.7, 18.5, 20.1, 19.6, 18.8, 18.5, 19.6, 19, 18.9, 19.4, 19.2, 18.8, 18.3, 16.4],
  [12.7, 14.6, 18.2, 19, 18.1, 16.5, 16.3, 19.2, 18.9, 18.5, 18.7, 19.2, 19, 16.7, 14.9],
  [11.2, 13.6, 14.5, 14.5, 14.1, 15.6, 16.2, 18.7, 19, 18.8, 18.4, 18.5, 18.8, 16, 13.4],
  [10, 10.8, 11.3, 11.6, 11.9, 12.3, 14.7, 15.3, 16.3, 16.7, 16, 16.8, 17.7, 15.2, 11.9],
  [8.9, 9, 9.1, 9.5, 10.4, 10.2, 10.8, 11.3, 11.7, 11.7, 11.8, 12.3, 12.7, 12, 10.1],
]);
const BASE = 18.2;
const over = (metres: number) => (x: number, y: number) => terrain(x, y) - BASE + metres;

const FLOOR: Point[] = [
  [-100.5, 5.8], [-84, 5], [-80, 0], [-60, -1.5], [-55, -5], [-40, -5], [-40, -11], [5, -11], [5, -3], [26.6, -3], [26.6, 10.5], [8.4, 10.5], [8.4, 33.4], [-13.5, 33.4], [-13.5, 19.6], [-48, 19.6], [-48, 37.6], [-62, 41.4], [-100.5, 41.4],
];
// Round the fountain and on to the four ways out.
const ROUND: Point[] = Array.from({ length: 25 }, (_, i): Point => [-0.5 + 6.5 * Math.cos((i * Math.PI) / 12), 17.3 + 6.4 * Math.sin((i * Math.PI) / 12)]);
const WALKS: Point[][] = [
  ROUND, [[-0.7, 23.8], [-0.7, 28.9]], [[-6.6, 28.9], [6.6, 28.9]], [[2.8, 11.7], [5.6, 7.4]], [[-6.6, 16.2], [-26.9, 13.1]], [[-26.9, 8.1], [-26.9, 13.1], [-51, 13.4], [-53.8, 9.9], [-57.9, 10], [-79.7, 10.6], [-98.6, 10.6]],
  [[-26.9, 7.6], [-4.5, 7.6], [13.9, 7.3], [13.8, 1.5], [25.4, 1.3]],
];
const WALLS: Point[][] = [
  [[4.1, -5.6], [-16.4, -5.7], [-16.4, -0.4], [-26.6, -0.5], [-26.5, -5.6], [-38.3, -5.7]], [[-11.9, 0.9], [-11.8, 6.1], [-28, 6.4]], [[-5.2, 9.3], [-6.5, 10.4], [-9.1, 10.6], [-11.6, 9.9], [-12, 9.2], [-25.4, 9.2]],
  [[4.1, 1.6], [4.1, 6], [-3.4, 6]], [[24.7, 9.4], [24.7, 4.4], [16.9, 4.5]], [[6.3, 30.6], [-6.7, 30.6]], [[-3.8, 27], [-12.4, 27]], [[8, 27], [2.6, 27]],
];
const BEDS: Point[][] = [
  [[-38, -9.8], [3.6, -9.8], [3.6, -6], [-16.8, -6.1], [-26.1, -6]], [[-24.6, 9.6], [-12.3, 9.6], [-9.2, 11], [-9.4, 13], [-25, 11]], [[24.3, 5], [24.3, 9.2], [17.2, 9.2], [17.2, 5]], [[-12.2, 27.4], [-7.8, 27.4], [-7.8, 32.6], [-12.2, 32.6]],
];
const TREES: Point[] = [[-8.1, 12.2], [3.9, 25], [-4.9, 25.3], [-22, -8], [-34, -8], [-8, -8], [1, -8], [20.6, 7], [-20, 10.4], [-10, 30], [-62, 4.6], [-72, 5.4], [-50, 26.6]];

const paver: RGB = [0.31, 0.215, 0.175], granite: RGB = [0.4, 0.385, 0.355], brick: RGB = [0.39, 0.265, 0.215], soil: RGB = [0.12, 0.195, 0.09], dark: RGB = [0.17, 0.18, 0.18], bulb: RGB = [0.95, 0.76, 0.46];

function courts(g: GeoBuilder) {
  const f = g.frame(-122.4225, 37.8058, 9);
  drape(g, f, FLOOR, over(0), (x, y) => [shade(paver, 0.86 + 0.26 * noise(Math.round(x / 2.5), Math.round(y / 2.5))), MAT_STONE], 3.4);
  trails(g, f, WALKS, 1.25, over(0.2), granite, undefined, 0.8);
  for (const line of WALLS) kerbs(g, f, line, over(0), 0.95, brick, 1.2, 0.22);
  BEDS.forEach((ring, i) => {
    drape(g, f, ring, over(0.42), soil, 4);
    const [x0, x1] = [Math.min(...ring.map((p) => p[0])), Math.max(...ring.map((p) => p[0]))], y = (Math.min(...ring.map((p) => p[1])) + Math.max(...ring.map((p) => p[1]))) / 2, n = Math.max(1, Math.round((x1 - x0) / 7));
    for (let k = 0; k < n; k++) {
      const [a, b] = [x0 + 0.8 + ((x1 - x0 - 1.6) * k) / n, x0 + 0.8 + ((x1 - x0 - 1.6) * (k + 1)) / n];
      row(g, f, a, b, y, over(0.4)((a + b) / 2, y), i * 5 + k, 0.62);
    }
  });
  TREES.forEach((at, i) => tree(g, f, at, i, 0.58 + 0.25 * noise(i, 2), over(0.1)(...at), 1));
  for (const [x, y] of [[-9.4, 18.5], [8, 13], [-28.4, 7.2], [15.4, 5.6], [-50, 15.4], [-66, 9], [-84, 9], [-74, 13.2]]) lamp(g, f, x, y, over(0.1)(x, y));
  // Tables under parasols, as the map shows seats outdoors here.
  [[-22, 2.4], [-18.6, 3.6], [-24.6, 3.2], [-73.6, 4.9], [-77.4, 6.2], [-20.4, 16.6], [-24, 17.2], [-17, 17.4]].forEach(([x, y], i) => {
    const z = over(0)(x, y), cloth: RGB = i % 2 ? [0.44, 0.36, 0.25] : [0.42, 0.13, 0.1];
    g.cylinder(f, x, y, 0.13, 0.13, z - 0.3, 0.13, 0.13, z + 2.3, 5, dark, MAT_STEEL);
    g.cylinder(f, x, y, 0.6, 0.6, z + 0.65, 0.6, 0.6, z + 0.8, 10, granite, MAT_STONE);
    g.cylinder(f, x, y, 1.45, 1.45, z + 2.1, 0.06, 0.06, z + 2.8, 8, cloth, MAT_STONE);
  });
  pavilion(g, f);
  infill(g, f);
}

/** The pavilion in the upper court, with bulbs strung from its top to the roofs round about. */
function pavilion(g: GeoBuilder, f: LocalFrame) {
  const [x, y] = [-3.6, -0.5], z = Math.max(...[[-7, -3], [0, -3], [0, 3], [-7, 3]].map(([a, b]) => over(0.25)(a, b))), at = (k: number, r: number): Point => [x + r * Math.cos(((k + 0.5) * Math.PI) / 4), y + r * Math.sin(((k + 0.5) * Math.PI) / 4)];
  const ring = (r: number) => Array.from({ length: 8 }, (_, k) => at(k, r));
  g.prism(f, ring(4.4), z - 1.5, z, shade(brick, 0.9), MAT_TERRACOTTA, granite, MAT_STONE);
  for (let k = 0; k < 8; k++) {
    const [px, py] = at(k, 3.9);
    g.cylinder(f, px, py, 0.17, 0.17, z, 0.15, 0.15, z + 3.2, 6, dark, MAT_STEEL);
    for (const [r0, z0, r1, z1, color] of [[4.7, 3.2, 2, 4.7, [0.23, 0.32, 0.29]], [2, 4.7, 1.7, 5.4, [0.62, 0.48, 0.3]], [2.1, 5.4, 0.1, 6.9, [0.23, 0.32, 0.29]]] as [number, number, number, number, RGB][])
      g.panel(f, [...at(k, r0), z + z0], [...at(k + 1, r0), z + z0], [...at(k + 1, r1), z + z1], [...at(k, r1), z + z1], shade(color, k % 2 ? 0.92 : 1.05), z0 === 4.7 ? MAT_EMISSIVE : MAT_STONE);
  }
  g.deck(f, ring(4.6), z + 3.15, [0.5, 0.39, 0.25], MAT_EMISSIVE);
  for (const [bx, by, bz] of [[-30, -10.2, 7], [3.8, -10.2, 7], [20, -1.7, 7], [7, 14, 4.5], [-11.5, 19.8, 4.5], [-29.2, 8, 4.2]]) {
    const a: Vec3 = [x, y, z + 6.8], b: Vec3 = [bx, by, z + bz], n = Math.round(Math.hypot(bx - x, by - y) / 1.7);
    for (let i = 1; i < n; i++) {
      const t = i / n, p = a.map((v, k) => v + (b[k] - v) * t);
      g.box(f, p[0], p[1], 0.24, 0.24, p[2] - 4 * t * (1 - t) * 1.1, p[2] - 4 * t * (1 - t) * 1.1 + 0.24, bulb, MAT_EMISSIVE);
    }
  }
}

/** The low Infill Building, and the glass roof that joins it to the Plaza Building. */
function infill(g: GeoBuilder, f: LocalFrame) {
  const ring: Point[] = [[-56.4, -0.6], [-30.4, -0.5], [-30.4, 9.4], [-56.4, 9]], z = over(0)(-42, 4) - 0.1, top = z + 4.4;
  g.prism(f, ring, z - 2.5, z, brick, MAT_TERRACOTTA, brick, MAT_TERRACOTTA);
  facade(g, f, ring, [z, top], 3.2, 1, { color: brick, mat: MAT_TERRACOTTA, wide: 0.74, tall: 0.7, deep: 0.3, lit: 0.65 });
  g.prism(f, ring.map(([x, y]): Point => [-42.6 + (x + 42.6) * 1.02, 4.4 + (y - 4.4) * 1.06]), top, top + 0.5, granite, MAT_STONE, [0.27, 0.26, 0.25], MAT_STONE);
  skylight(g, f, -43, 4, 14, 2.6, top + 0.5, true);
  g.prism(f, rect(-39.4, -29.2, 9.9, 18.2), top - 0.7, top - 0.4, dark, MAT_STEEL, [0.25, 0.31, 0.34], MAT_STONE);
  for (const x of [-38.8, -34.3, -29.8]) g.cylinder(f, x, 10.6, 0.15, 0.15, z - 1, 0.15, 0.15, top - 0.7, 6, dark, MAT_STEEL);
}
