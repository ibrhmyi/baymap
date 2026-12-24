import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { boulder, creek, rock } from "./creek";
import { facade, grow, noise, shade } from "./masonry";
import { MAT_FOLIAGE, MAT_STEEL, MAT_STONE, MAT_TERRACOTTA, MAT_WATER } from "./materials";
import { tree } from "./planting";

/**
 * Levi's Plaza, 1979 to 1981: brick offices by HOK in a park by Lawrence
 * Halprin. Known: the hard plaza west of Battery Street, its paving inlaid
 * with crosses, and a large fountain round a boulder of pink carnelian
 * granite; the soft park east of it, with a winding stream, a small waterfall,
 * grassy knolls, willows and granite boulders; 1255 Battery (the Haas
 * Building) in red brick, five storeys, stepping back from the plaza corner
 * by corner. The round walk and the footbridge are where OpenStreetMap has
 * them. Guessed: the steps and pools of the fountain, the stream's course
 * away from the bridge, windows, planting.
 */
export const levisPlaza: typeof LANDMARK_BUILDERS = [
  ["Levi's Plaza fountain", plaza],
  ["Levi's Plaza park", park],
  ["Haas Building", haas],
];

const frame = (g: GeoBuilder) => g.frame(-122.4023, 37.8018, 9.2);
const brick: RGB = [0.4, 0.2, 0.15];
const pink: RGB = [0.5, 0.34, 0.29];
const pale: RGB = [0.44, 0.42, 0.39];
const water: RGB = [0.1, 0.17, 0.2];

function haas(g: GeoBuilder) {
  const f = frame(g), high = 19.2, storey = high / 5;
  const ring: Point[] = [
    [-41.8, 70.6], [-37.1, 70.6], [-37.1, 66.8], [-32.9, 66.8], [-32.9, 61.5], [-13.4, 61.5], [-13.4, 66.2], [-8.7, 66.2],
    [-8.7, 70.5], [-4.1, 70.5], [-4.1, 144.8], [-41.8, 144.8],
  ];
  const walls = grow(ring, 0.75), look = { color: brick, mat: MAT_TERRACOTTA, deep: 0.25, glass: [0.12, 0.13, 0.15] as RGB };
  g.prism(f, grow(ring, 0.6), -4, 0, brick, MAT_TERRACOTTA, brick, MAT_TERRACOTTA);
  facade(g, f, walls, [0, storey], 4.6, 1, { ...look, wide: 0.74, tall: 0.74, lit: 0.45 });
  facade(g, f, walls, [storey, high], 4.6, 4, { ...look, wide: 0.75, tall: 0.5, lit: 0.2 });
  g.prism(f, walls, high, high + 1, brick, MAT_TERRACOTTA, [0.36, 0.34, 0.32], MAT_STONE);
  for (let k = 1; k < 5; k++) g.prism(f, grow(ring, 0.95), k * storey - 0.1, k * storey + 0.22, shade(brick, 0.82), MAT_STONE, shade(brick, 0.82), MAT_STONE);
  // Terraces planted along the stepped corners, and a brick house for the plant.
  for (const [x, y, w] of [[-23, 63.4, 16], [-34.8, 68.6, 3], [-11, 68.4, 3.2], [-39.2, 74, 3.4], [-6.6, 78, 3]] as const)
    g.box(f, x, y, w, 2, high + 1, high + 1.5, brick, MAT_TERRACOTTA, [0.17, 0.25, 0.13], MAT_FOLIAGE);
  g.box(f, -23.5, 104, 18, 46, high + 1, high + 4.2, shade(brick, 0.92), MAT_TERRACOTTA, [0.33, 0.32, 0.31], MAT_STONE);
  for (let i = 0; i < 4; i++) g.box(f, -23.5, 88 + i * 10.5, 7, 6, high + 4.2, high + 5.8, [0.46, 0.46, 0.45], MAT_STEEL);
}

function plaza(g: GeoBuilder) {
  const f = frame(g), floor = 0.55;
  const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color: RGB, top = shade(color, 1.05), mat = MAT_STONE) =>
    g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, z0, z1, color, MAT_STONE, top, mat);
  slab(-2.6, 40.4, 52, 99.5, -3, floor, shade(brick, 0.8), [0.35, 0.235, 0.19]);
  // Crosses of pale stone let into the brick.
  for (let i = 0; i < 5; i++)
    for (let k = 0; k < 5; k++) {
      const [x, y] = [1.6 + i * 8.8, 56.5 + k * 9.6];
      if (x > 6 && y > 60 && y < 90) continue;
      slab(x - 1.7, x + 1.7, y - 0.24, y + 0.24, floor, floor + 0.16, pale);
      for (const by of [-0.97, 0.97]) slab(x - 0.24, x + 0.24, y + by - 0.73, y + by + 0.73, floor, floor + 0.16, pale);
    }
  // The fountain: pools at four heights, each spilling into the next.
  const pools = [[7, 31, 62, 88, 0.55], [8.2, 25.5, 67.5, 86.8, 1.15], [9.4, 20.5, 73, 85.6, 1.9], [10.6, 16, 77.5, 84.4, 2.9]];
  pools.forEach(([x0, x1, y0, y1, h], i) => {
    slab(x0, x1, y0, y1, floor - 0.2, floor + h, shade(pale, 0.9 + i * 0.04));
    slab(x0 + 0.55, x1 - 0.55, y0 + 0.55, y1 - 0.55, floor + h - 0.1, floor + h + 0.17, water, water, MAT_WATER);
    // Sheets of falling water on the two open sides, over the plaza corner.
    const next = floor + (pools[i - 1]?.[4] ?? 0) + 0.2, lip = floor + h + 0.05;
    const fall = (from: number, to: number, at: (along: number, out: number) => Point) => {
      for (let t = from + 0.9, k = 0; t < to - 0.8; t += 1.5, k++) {
        const tone = 0.38 + 0.2 * noise(i * 31 + k, from);
        g.panel(f, [...at(t - 0.5, 0.35), next], [...at(t + 0.5, 0.35), next], [...at(t + 0.5, 0.16), lip], [...at(t - 0.5, 0.16), lip], [tone * 0.86, tone, tone * 1.05], MAT_STONE);
      }
    };
    if (!i) return;
    fall(y0, y1, (t, out) => [x1 + out, t]);
    fall(x0, x1, (t, out) => [t, y0 - out]);
  });
  // Granite blocks to step and sit on, crossing the lowest pool.
  for (let i = 0; i < 9; i++) {
    const [x, y] = [28.3 + 1.6 * (noise(i, 1) - 0.5), 63.8 + i * 2.7], size = 1.5 + noise(i, 2) * 0.9;
    slab(x - size / 2, x + size / 2, y, y + 1.7, floor, floor + 0.95 + 0.5 * noise(i, 3), shade(pink, 0.85 + 0.3 * noise(i)));
  }
  boulder(g, f, [22.4, 71], floor + 1.7, 3.1, 4, pink);
  boulder(g, f, [18.4, 75.4], floor + 2.1, 1.4, 7, shade(pink, 0.9));
  boulder(g, f, [12, 65], floor + 0.9, 1.4, 9, shade(pink, 0.85));
  boulder(g, f, [14.6, 79.4], floor + 3, 1.1, 12, shade(pink, 0.95));
  // Trees in two rows, with benches between them.
  for (let i = 0; i < 6; i++) {
    tree(g, f, [35.2, 61 + i * 6.4], i, 0.7, floor);
    if (i < 5) slab(34.3, 36.1, 63.3 + i * 6.4, 65.2 + i * 6.4, floor, floor + 0.5, pale);
    if (i % 2 === 0) tree(g, f, [2.4, 57 + i * 8], i + 20, 0.66, floor);
  }
}

// The ground every 12 m from (50, 30), in metres above the sea, less BASE.
const BASE = 2.6;
const ground = rolling(50, 30, 12, [
  [4.3, 4, 2.5, 1.9, 1.9, 1.9, 2, 2.1, 2.4],
  [4.2, 4.2, 3.5, 2.9, 2.3, 2.5, 2.2, 2.4, 3.3],
  [4.2, 4.2, 3.9, 3.3, 2.8, 2.9, 2.6, 3.3, 3.4],
  [4.1, 4.3, 4.1, 3.4, 3, 3.2, 3.2, 3.3, 3.4],
  [4, 4.3, 5.7, 4.4, 3.2, 3.2, 3.2, 3.2, 3.4],
  [3.9, 4.3, 5.5, 3.9, 3.3, 3.9, 3.3, 3.1, 3.4],
  [3.8, 4, 4.2, 2.9, 3.4, 4.1, 3.1, 3.3, 3.3],
  [3.7, 3.9, 3.3, 2.6, 3.1, 3.4, 3.3, 3.5, 3.1],
  [3.6, 3.8, 4.3, 3.1, 3.2, 3.3, 3.5, 3.5, 3.1],
  [3.5, 3.8, 3.8, 3.2, 3.3, 3.5, 3.6, 3.3, 3.4],
  [3.4, 3.4, 3.7, 3.9, 3.5, 3.7, 3.6, 3.3, 3.3],
  [3.3, 3.4, 3.9, 3.6, 3.5, 3.6, 3.4, 3.5, 2.5],
]);

/** Halprin's knolls: gentle mounds over the flat ground, lowest along the stream. */
const knolls = [[74, 74, 0.6, 9], [116, 98, 2, 12], [82, 128, 2.2, 13], [68, 146, 1.6, 9], [122, 82, 1.2, 7], [96, 90, 1.2, 8]];
const lawn: Point[] = [[62, 64], [71, 64], [79, 68.5], [92, 68], [100, 63.5], [108, 66], [124, 65], [131, 68], [86, 158], [62, 159]];
const stream: Point[] = [[67, 134], [71, 126], [68, 116], [73, 107], [82, 104], [85, 96], [80, 88], [86, 81], [95, 78.6], [103.5, 79.2], [112, 77], [119, 73], [118, 69]];
/** How far the stream is from a place, and the level of its water there. */
function brook(x: number, y: number) {
  let near = Infinity, level = 0;
  for (let i = 1; i < stream.length; i++) {
    const [[ax, ay], [bx, by]] = [stream[i - 1], stream[i]], [dx, dy] = [bx - ax, by - ay];
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
    if (d < near) [near, level] = [d, 2.45 - (1.1 * (i - 1 + t)) / (stream.length - 1)];
  }
  return { near, level };
}
const lie = (x: number, y: number) => {
  const { near, level } = brook(x, y), away = Math.min(1, Math.max(0, (near - 2) / 5));
  const rise = knolls.reduce((z, [kx, ky, h, r]) => z + h * Math.max(0, 1 - Math.hypot(x - kx, y - ky) ** 2 / r ** 2) ** 2, 0);
  return Math.max(ground(x, y) - BASE + 0.6 + rise * away, level - 0.2 - 0.22 * Math.max(0, near - 3));
};
const willows: Point[] = [
  [65, 128], [75, 118], [66, 106], [77, 96], [90, 88], [73, 84], [97, 72.5], [112, 83], [123, 73], [108, 95], [107, 106], [98, 110], [99, 122],
  [90, 118], [92, 132], [80, 140], [72, 152], [84, 150], [66, 142], [64, 72], [76, 70],
];

function park(g: GeoBuilder) {
  const f = frame(g);
  drape(g, f, lawn, lie, [0.095, 0.155, 0.078], 4);
  // A lawn inside the round walk.
  drape(g, f, Array.from({ length: 20 }, (_, i): Point => [84.8 + 13.4 * Math.cos((i / 10) * Math.PI), 51 + 13.4 * Math.sin((i / 10) * Math.PI)]),
    (x, y) => ground(x, y) - BASE + 0.6, [0.095, 0.155, 0.078], 5);
  // The spring breaks out over a ledge of granite: the small waterfall.
  const [sx, sy] = stream[0], source = brook(sx, sy).level;
  for (let i = 0; i < 9; i++) boulder(g, f, [sx - 2.6 + 0.65 * i, sy + 2.4 + noise(i) * 1.6], source + 0.4 + noise(i, 2) * 0.8, 0.9 + 0.7 * noise(i, 4), i, shade(rock, 1.15));
  creek(g, f, stream, (x, y) => brook(x, y).level, 1.3, water);
  // The footbridge.
  const deck = brook(103.5, 79.2).level + 0.8;
  g.box(f, 103.5, 79.4, 2.2, 6.4, deck - 0.3, deck, [0.33, 0.27, 0.21], MAT_STONE);
  for (const x of [102.7, 104.3]) for (const h of [0.5, 1]) g.box(f, x, 79.4, 0.16, 6.4, deck + h - 0.06, deck + h, [0.33, 0.27, 0.21], MAT_STONE);
  willows.forEach((at, i) => tree(g, f, at, i + 40, 0.62 + 0.35 * noise(i, 6), lie(...at) - 0.2));
  for (let i = 0; i < 14; i++) {
    const y = 72 + 72 * noise(i, 12), x = 65 + (60 - (y - 70) / 2) * noise(i, 11);
    boulder(g, f, [x, y], lie(x, y) + 0.1, 0.7 + 0.6 * noise(i, 13), i + 60);
  }
}
