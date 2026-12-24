import type { Point } from "./catalog";
import { boulder, creek, rock } from "./creek";
import { rolling } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { facade, grow, noise, shade } from "./masonry";
import { MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { tree } from "./planting";
import { tiled } from "./tileRoofs";

/**
 * The Letterman Digital Arts Center in the Presidio, 2005: four office
 * buildings by Gensler with HKS in a park by Lawrence Halprin. Known: steep
 * roofs of terra cotta tile over white walls, gabled wings joined by flat
 * middles as OpenStreetMap draws them, a stream that runs into a lagoon among
 * boulders (both on their mapped outlines), and the fountain with Yoda by the
 * door of Building B. Guessed: windows, the pitch of the roofs, where the
 * boulders and trees stand, Yoda's size. Building C is a listed office and
 * keeps the look of one.
 */
export const letterman: typeof LANDMARK_BUILDERS = [
  ["Letterman A", (g) => hall(g, -25, 15.1, northern, [[-168.2, 35.2, -97, 56.3], [-172.3, 87.7, -106.2, 111.3], [-168.2, 143.6, -111.1, 165.9]])],
  ["Letterman B", (g) => { hall(g, -25, 18, western, [[-150.3, -105.9, -106.7, -81.8], [-172.3, -66.6, -78.7, -44.4], [-172.3, -12.6, -87.8, 10.7]]); yoda(g); }],
  ["Letterman D", (g) => hall(g, 7.5, 17.7, eastern, [[20.2, -59.7, 100.2, -38.7], [34.2, -5, 105, 16.3]])],
  ["Letterman lagoon", lagoon],
];

const HOME: Point = [-122.449, 37.799];
const stucco: RGB = [0.8, 0.77, 0.7];

// The survey's outlines, squared to each building's own axes.
const northern: Point[] = [
  [-168.2, 35.2], [-162.8, 35.2], [-162.8, 31], [-139.9, 31], [-139.9, 10.6], [-134.2, 10.6], [-134.2, 35.2], [-97, 35.2], [-97, 56.3], [-111.1, 56.3],
  [-111.1, 87.7], [-106.2, 87.7], [-106.2, 111.3], [-120.3, 111.3], [-120.3, 143.6], [-111.1, 143.6], [-111.1, 165.9], [-120.3, 165.9], [-120.3, 169],
  [-162.8, 169], [-162.8, 165.9], [-168.2, 165.9], [-168.2, 143.6], [-172.3, 143.6], [-172.3, 123.3], [-162.8, 123.3], [-162.8, 111.3], [-172.3, 111.3],
  [-172.3, 87.7], [-162.8, 87.7], [-162.8, 56.3], [-172.3, 56.3], [-172.3, 41.2], [-168.2, 41.2],
];
const western: Point[] = [
  [-144.5, -81.8], [-150.3, -81.8], [-150.3, -105.9], [-106.7, -105.9], [-106.7, -81.8], [-124.8, -81.8], [-124.8, -66.6], [-78.7, -66.6], [-78.7, -44.4],
  [-97.7, -44.4], [-97.7, -12.6], [-87.8, -12.6], [-87.8, 10.7], [-97.7, 10.7], [-97.7, 15], [-135.3, 15], [-135.3, 10.7], [-172.3, 10.7], [-172.3, -12.6],
  [-162.7, -12.6], [-162.7, -44.4], [-172.3, -44.4], [-172.3, -66.6], [-144.5, -66.6],
];
const eastern: Point[] = [
  [57.5, -64], [76.2, -64], [76.2, -59.7], [100.2, -59.7], [100.2, -38.7], [86, -38.7], [86, -5], [105, -5], [105, 0.9], [109.5, 0.9], [109.5, 10.2],
  [105, 10.2], [105, 16.3], [96.4, 16.3], [96.4, 24.7], [71.9, 24.7], [71.9, 20.7], [39.1, 20.7], [39.1, 16.3], [34.2, 16.3], [34.2, -5], [39.1, -5],
  [39.1, -38.7], [20.2, -38.7], [20.2, -59.7], [57.5, -59.7],
];

/** White walls round an outline, tiles over its wings and a flat roof between them. */
function hall(g: GeoBuilder, turn: number, high: number, ring: Point[], wings: number[][]) {
  const f = g.frame(...HOME, turn), storey = high / 4, walls = grow(ring, 0.9), top = high + 0.35;
  const look = { color: stucco, deep: 0.3, lit: 0.2 };
  // The ground falls away by a storey and more, so the walls go on down.
  g.prism(f, grow(ring, 0.6), -7, -storey, shade(stucco, 0.8), MAT_STONE, stucco, MAT_STONE);
  facade(g, f, walls, [-storey, 0], 4.4, 1, { ...look, wide: 0.42, tall: 0.55 });
  facade(g, f, walls, [0, storey], 4.4, 1, { ...look, wide: 0.62, tall: 0.78, arch: true, lit: 0.4 });
  facade(g, f, walls, [storey, high - 0.4], 4.4, 3, { ...look, wide: 0.44, tall: 0.58 });
  g.prism(f, grow(ring, 1.1), storey - 0.16, storey + 0.16, shade(stucco, 0.86), MAT_STONE, shade(stucco, 0.86), MAT_STONE);
  g.prism(f, grow(ring, 1.3), high - 0.4, top, shade(stucco, 1.06), MAT_STONE, [0.42, 0.41, 0.39], MAT_STONE);
  wings.forEach(([x0, y0, x1, y1], i) => tiled(g, f, [x0 - 0.9, y0 - 0.9, x1 + 0.9, y1 + 0.9], top + 0.2 + i * 0.01, 5.4, { eaves: 0.8, wall: stucco }));
  // Plant stands out of sight between the ridges.
  wings.slice(1).forEach(([x0, y0, x1], i) => {
    const y = (wings[i][3] + y0) / 2, from = Math.max(x0, wings[i][0]) + 22, to = Math.min(x1, wings[i][2]) - 14;
    if (y0 - wings[i][3] < 12) return;
    for (let x = from, k = 0; x < to; x += 9, k++) g.box(f, x, y + 3 * noise(k, i) - 1.5, 6, 5, top, top + 1.7 + noise(i, k), [0.46, 0.46, 0.45], MAT_STEEL);
  });
}

/** Yoda looks out from a round basin at the door. */
function yoda(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(...HOME), -130.7, -19.9), -25), green: RGB = [0.2, 0.25, 0.18];
  g.cylinder(f, 0, 0, 2.1, 2.1, -3, 2.1, 2.1, 0.55, 20, rock, MAT_STONE, [0.12, 0.19, 0.22], MAT_WATER);
  g.cylinder(f, 0, 0, 0.55, 0.55, 0.4, 0.5, 0.5, 1.7, 10, rock, MAT_STONE);
  g.cylinder(f, 0, 0, 0.26, 0.26, 1.7, 0.12, 0.12, 2.25, 8, [0.26, 0.23, 0.17], MAT_STONE);
  g.cylinder(f, 0, 0, 0.14, 0.12, 2.2, 0.1, 0.1, 2.48, 8, green, MAT_STONE);
  for (const s of [-1, 1]) g.tri(f, [s * 0.1, -0.02, 2.4], [s * 0.1, -0.02, 2.29], [s * 0.42, 0.04, 2.38], green, MAT_STONE);
}

// The ground every 25 m from (-90, -70), in metres above the sea, less BASE.
const BASE = 12.5;
const ground = rolling(-90, -70, 25, [
  [20.2, 19.6, 19.6, 19, 18.5, 18.6, 18.6, 18.9, 18.8],
  [19.5, 19.6, 19.5, 18.7, 18.1, 18.1, 18.1, 18, 17.7],
  [19.2, 19, 18.4, 17.6, 17.1, 17.1, 16.9, 16.5, 16.4],
  [18.1, 18, 17.1, 16.6, 16.2, 16, 15.5, 14.8, 14.9],
  [16.5, 16.6, 16, 15.7, 15.1, 14.8, 14.5, 13.9, 13.4],
  [15.8, 15.7, 15, 14.5, 13.6, 13.7, 13.2, 12.3, 12],
  [15.4, 14.6, 12.7, 12.8, 13.5, 13.5, 13.2, 11.1, 10.8],
  [13, 11.9, 11, 11.2, 12, 10.8, 10.2, 9.7, 9.1],
  [11.4, 10.8, 9.9, 9.3, 8.6, 7.5, 7.4, 7.8, 7],
  [10.2, 8.4, 8.6, 8.8, 7.6, 7, 7.1, 6.5, 6.4],
  [9.7, 8.4, 8.1, 8.8, 7.2, 6.4, 5.4, 5.6, 6.1],
  [7.6, 8.4, 8.3, 7.4, 6, 4.8, 5, 5.5, 5.8],
]);
const shore: Point[] = [
  [20, 172], [17.6, 170.9], [16.2, 168.5], [16.2, 166.3], [18.5, 160.8], [24.4, 153.2], [23.6, 147.5], [19.2, 141.3], [20.8, 139], [27.6, 140.3], [30.4, 138.2], [34.9, 136.4], [37.5, 134.1],
  [44.7, 132.3], [48.2, 128.7], [50.7, 129.2], [61.3, 143.5], [60.1, 146.1], [56.3, 147.8], [50.1, 147.1], [47.4, 148.1], [45.1, 153.9], [42.9, 156.6], [35.8, 157.1], [33.3, 158.1], [30.6, 161.7],
  [30, 164.5], [25, 170.4],
];
const stream: Point[] = [
  [-50.8, 62.5], [-47.8, 67.3], [-44.7, 70], [-41.7, 71.2], [-36.2, 70.7], [-28.7, 72.4], [-25.8, 74.7], [-24, 77.7], [-20.8, 86], [-20.8, 89], [-22.3, 91.8], [-28.1, 97.7], [-31.5, 104.2],
  [-31.9, 108], [-27.7, 117.1], [-19.9, 123.6], [-15.5, 126], [-12.3, 135.4], [-8.9, 137.4], [-4.4, 138.2], [5.8, 133.4], [13.7, 136.7], [19.7, 140.7],
];
const groves: Point[] = [
  [-60, 74], [-66, 88], [-52, 92], [-44, 86], [-58, 104], [-46, 116], [-36, 130], [-62, 120], [-28, 142], [-22, 156], [-8, 150], [2, 146],
  [6, 156], [4, 168], [10, 178], [24, 184], [36, 176], [44, 168], [54, 160], [66, 152], [74, 140], [70, 128], [62, 122], [84, 128], [96, 116],
  [40, 118], [28, 126], [-4, 126], [-10, 106], [2, 88], [-12, 76], [14, 104], [52, 88], [70, 82], [88, 90], [18, 62], [-20, 52], [-34, 60], [40, 58], [96, 66], [104, 82],
  [18, -8], [20, -24], [16, 8], [22, 24], [14, 38], [-14, -72], [12, -72], [40, -70], [70, -68], [-50, -66], [-86, -46],
];

function lagoon(g: GeoBuilder) {
  const f = g.frame(...HOME), level = Math.max(...shore.map(([x, y]) => ground(x, y))) - BASE + 0.45;
  const water: RGB = [0.1, 0.17, 0.2];
  g.prism(f, grow(shore, 1.1), level - 6, level, shade(rock, 0.8), MAT_STONE, shade(rock, 0.85), MAT_STONE);
  g.prism(f, shore, level - 0.5, level + 0.2, water, MAT_WATER, water, MAT_WATER);
  boulders(g, f, grow(shore, 0.9), level);
  // The stream steps down from the upper lawn.
  creek(g, f, stream, (x, y) => Math.max(level + 0.4, ground(x, y) - BASE + 0.5), 1.2, water);
  groves.forEach((at, i) => tree(g, f, at, i, 0.8 + 0.35 * noise(i, 5), ground(...at) - BASE));
}

function boulders(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number) {
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.1));
    for (let k = 0; k < n; k++) if (noise(i, k) > 0.22) boulder(g, f, [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], z, 0.7 + 0.8 * noise(k, i), i * 9 + k);
  });
}
