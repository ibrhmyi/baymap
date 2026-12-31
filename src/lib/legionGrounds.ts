import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { row, tree } from "./planting";

/**
 * The ground in front of the Legion of Honor. From OpenStreetMap: the walks,
 * the low walls that bend round the two riders, the pair of lions, the round
 * pool with its fountain, the car park that circles it, the red sculpture by
 * Mark di Suvero at its far end and the Holocaust Memorial's terrace. The
 * slopes are the map's terrain. Guessed: every tree, as the map has almost
 * none, the hedges, the lamps, the shape of the sculpture and of the lions.
 */
export const legionGrounds: typeof LANDMARK_BUILDERS = [["Legion grounds", grounds]];

// In metres from the museum's middle, x towards 34th Avenue.
const terrain = rolling(-130, -70, 10, [
  [111.1, 110.5, 109.2, 109, 109.4, 110.2, 110.2, 110.2, 110.8, 111.6, 113, 114.3, 113.9, 113.9, 113.6, 113.8, 113.8, 112.7, 110.6, 110, 109.6, 107.9, 106.1, 105.6, 105.3, 105.9, 105.2, 104.3, 104.1, 104.5, 105],
  [112.1, 111.7, 110.5, 110.8, 111.4, 112.1, 112, 112.5, 112.5, 113.1, 114.3, 115.1, 114.3, 114.1, 114.1, 113.7, 113.6, 113.5, 112.7, 111.4, 111.2, 110.7, 109, 107.2, 106.4, 106.3, 106.4, 106.3, 105.8, 106.1, 106.6],
  [112.1, 111.8, 111.7, 112.7, 113.4, 113.3, 113.6, 113.9, 113.7, 113.8, 114.2, 114.4, 113.9, 114, 114, 113.6, 114, 114.3, 113.5, 111.9, 111.7, 112.1, 111.8, 110.5, 108.5, 107.8, 107.9, 108, 107.3, 107.5, 107.9],
  [113.3, 112.4, 112.1, 113, 113.7, 113.5, 113.5, 114.2, 114, 114, 114, 114.2, 113.8, 113.7, 113.9, 114.2, 114.4, 114.5, 114.1, 112.5, 112.1, 112.3, 113.2, 113.1, 112.3, 112, 111.6, 110.8, 109, 108.3, 108.7],
  [114, 112.6, 112.4, 112.7, 113.8, 112.5, 112, 112.2, 112.7, 113.3, 112.9, 112.7, 113, 113.7, 114.6, 115.1, 115, 114.6, 113.7, 112.9, 112.5, 112.6, 112.8, 113.1, 113.4, 113.4, 113.3, 112.9, 111.2, 108.8, 108.7],
  [113.7, 112.9, 112.7, 112.9, 113.8, 113.1, 112.9, 113.8, 114.6, 116.4, 116.2, 116.2, 116.4, 116.5, 116.8, 116.2, 115.3, 114.6, 113.5, 112.9, 112.9, 112.8, 112.9, 112.9, 113.1, 113.1, 113.1, 113.4, 112.9, 110.2, 108.5],
  [114.1, 113.1, 112.9, 113.1, 114, 113.8, 114.3, 115.2, 115.8, 116.8, 117.1, 117.2, 117, 117.2, 117, 116.1, 115.3, 114.7, 113.7, 113, 113, 112.9, 113, 112.9, 113.2, 113.3, 113.2, 113.2, 113.6, 111.1, 108],
  [113.7, 113.1, 113.1, 112.8, 114.2, 114.1, 114.8, 115.6, 116.5, 117.1, 117.1, 117.1, 116.8, 116.8, 116.6, 116, 115.4, 114.7, 114.2, 113.3, 113.1, 113.1, 113.1, 112.9, 113.1, 113.7, 113.9, 113.6, 113.8, 112.8, 108.2],
  [113.1, 113.3, 113.4, 112.8, 114.2, 114.4, 114.7, 115.8, 116.5, 117, 117.7, 117.8, 117.6, 117.2, 116.9, 116.4, 115.2, 114.6, 113.7, 113.1, 113.1, 112.9, 113.1, 112.9, 113.1, 113.3, 113.4, 113.4, 114.4, 112.6, 108.1],
  [112.2, 113.6, 113.9, 112.4, 114.1, 113.2, 113.3, 114.1, 114.6, 115.6, 116.3, 115.8, 116, 116.3, 116.8, 116.1, 115, 114.6, 113.7, 113, 112.6, 112.8, 112.9, 113, 113.1, 113.2, 113.6, 113.8, 113.8, 111.4, 107.4],
  [112.1, 112.3, 112.3, 112, 114.5, 113.1, 111.9, 112.2, 112.1, 113, 113.2, 113, 112.8, 112.8, 114.7, 114.9, 114.5, 114.3, 114.3, 113.2, 112.1, 112.5, 113.3, 113.6, 113.6, 113.8, 113.4, 112.8, 110.9, 108.5, 105.5],
  [112.8, 112.2, 112.2, 111.7, 114.1, 113.8, 112.8, 112.3, 112.3, 112.6, 114.1, 114.8, 114.6, 114.6, 114.7, 114.9, 114.5, 114.5, 114.2, 113.2, 111.4, 112.1, 113.7, 113.9, 113.3, 113.1, 111.2, 110, 107.6, 105.7, 102.8],
  [110, 111.6, 112, 112.4, 113.2, 112.9, 112.6, 113.5, 112.9, 112.9, 112.6, 112.6, 112.1, 111.4, 111.4, 113.4, 114.5, 114.9, 114, 111.9, 110.7, 110.9, 113, 113.6, 112.3, 110.7, 108.7, 107.2, 105.4, 103.4, 101.8],
  [106.2, 108.6, 108.8, 108, 108.8, 109.5, 110.1, 110.1, 108.9, 109.6, 110.7, 110.6, 110.3, 110.4, 109.7, 110.9, 112.8, 113.5, 111.6, 110.8, 110, 109.8, 110.5, 110.9, 109.3, 108.2, 106.9, 105.9, 104, 103.1, 101.8],
  [102.6, 102.8, 103.1, 103.9, 104.7, 105.4, 105.8, 106.7, 107.1, 107.6, 108.2, 108.4, 108.8, 109.2, 109.2, 109.1, 109.5, 109.9, 109.8, 110, 109.9, 109.8, 109.1, 108.7, 107.9, 106.9, 106.1, 105.7, 104.1, 103, 101.9],
  [101.5, 101.8, 102.7, 103.4, 104.2, 105, 105.5, 106.7, 107, 107.7, 107.9, 108.5, 108.9, 108.9, 108.9, 109, 109.1, 109.3, 109.5, 109.5, 109.5, 109.4, 109.2, 108.4, 107.5, 106.9, 105.9, 105.3, 104.1, 103.3, 102],
]);
const BASE = 114.8;
const over = (metres: number) => (x: number, y: number) => terrain(x, y) - BASE + metres;

// The lawns go round the museum, in at its south corner and out again.
const LAWN: Point[] = [
  [10.7, -49], [23, -56], [32, -60], [45, -62], [68, -58], [68, 66], [28, 69], [22, 61], [10, 54], [-7, 49.5], [-30, 48], [-86, 47.4], [-95, 43], [-98, 33], [-101, 5], [-104, -28], [-102, -38], [-94, -46], [-85, -48], [10.7, -48.9],
  [10.7, -30.5], [-77.9, -30.5], [-77.9, -8], [-83, -5], [-85, 0], [-83, 5], [-77.9, 8], [-77.9, 30.5], [10.7, 30.5], [14.4, 10], [14.4, -10], [10.7, -30.4],
];
const EAST: Point[] = [
  [80, -44], [92.3, -41.4], [97.3, -41.3], [97.8, -37.7], [99.7, -34.5], [103.2, -32], [107.5, -31.2], [121, -31.3], [121, -28.3], [131.4, -28.1], [138.5, -26.8], [144.7, -23.8], [150.3, -19.3], [154.5, -13.6], [157.2, -7.1],
  [158.3, 0], [157.5, 6.7], [154.5, 13.4], [150.4, 19.2], [144.9, 23.7], [138.5, 26.7], [131.8, 28], [121.1, 27.9], [121.1, 31], [113, 32], [113, 48], [100, 55], [80, 60],
];
// The car park runs round the pool and the sculpture in one loop.
const CARS: Point[] = [
  [80.5, -21.5], [98, -22.2], [100.3, -27.7], [105.8, -26.2], [116.3, -26], [116.3, -23.2], [132.4, -23.1], [138.9, -21.5], [145.2, -17.4], [150, -11.6], [152.7, -4.7], [153.1, 1.2], [151.7, 8.2], [148, 14.7], [142.3, 19.7], [135.8, 22.6], [116.4, 23.2],
  [116.4, 26.3], [106, 26.3], [101.1, 27.6], [96.7, 30.6], [93.2, 27.7], [94, 21.8], [80.5, 22], [80.5, 19.6], [90.6, 18.6], [97, 15], [102, 14.2], [105.6, 9.9], [116.1, 9.8], [116.1, 5.3], [133.1, 5.3], [136, 4.4], [138, 2], [138.4, -1], [136.4, -4.3], [133.1, -5.4],
  [116.1, -5.3], [116.1, -10], [107.4, -9.9], [103.6, -13], [97.7, -14.8], [90, -18], [80.5, -19.4],
];
const PLINTH: Point[] = [[115.8, 4.6], [133, 4.6], [135.2, 4], [137, 2.3], [137.6, 0], [137.1, -2.3], [135.4, -3.9], [133.1, -4.6], [115.8, -4.7]];
const BAYS: Point[][] = [[[54.2, 20.2], [54.2, 5.6], [66.5, 5.6], [66.5, 20.2]], [[54.2, -5.6], [54.2, -20.2], [66.5, -20.2], [66.5, -5.6]]];
const WALKS: Point[][] = [
  [[17.2, 40.9], [16.3, 28.2], [14.8, 4.9], [14.8, -5], [15.5, -24.5], [17.4, -46.8], [13.1, -44.9], [7.9, -44.2], [-87, -43.9], [-94, -41.8], [-99.4, -36.2], [-102, -30]],
  [[17.4, -46.8], [23.3, -51.3], [30.5, -56.2], [37.1, -58.2], [44.4, -56.4], [50.4, -51.7], [54.3, -44.9], [55.5, -40.8], [55.6, -21.7], [52.7, -21.6], [52.7, -12.9], [49, -12.9], [49, 12.8], [52.8, 12.8], [52.8, 21.6], [55.8, 21.6], [55.9, 29.1]],
  [[-46.3, 45.6], [-44.8, 43], [-44.8, 31.5]], [[-45.1, -31.5], [-45.2, -44]], [[17.2, 40.9], [16.5, 45.4], [14.9, 49.9], [12.8, 53.5]],
  [[94.7, -40.5], [95.4, -36.8], [97.8, -32.9], [101.1, -30.2], [105.8, -28.7], [118.6, -28.6], [118.6, -25.7], [132.6, -25.5], [139.7, -23.6], [146.8, -19.1], [152, -12.8], [155.1, -5], [155.5, 1.4], [154, 8.8], [149.8, 16.2], [143.7, 21.6], [136.4, 24.7], [118.6, 25.3], [118.6, 28.6], [106.2, 28.7], [101.1, 30], [97.1, 33.6], [95, 38.4], [93.5, 42.6], [98, 42.7]],
];
const AXIS: Point[] = [[15.8, -4.9], [68, -4.9], [68, 4.9], [15.8, 4.9]];
// The metre-high walls: round each rider in an arc, and along the terraces beside and behind the museum.
const WALLS: Point[][] = [
  ...[1, -1].map((s): Point[] => ([[50.9, 20.2], [50.9, 29.3], [54, 29.3], [54, 41.6], [51, 41.6], [50.2, 47], [47.1, 51.7], [42, 55.1], [37.2, 55.9], [32, 54.8], [27.5, 52], [24.5, 47.2], [23.5, 41.6], [20.6, 41.6]] as Point[]).map(([x, y]) => [x, y * s])),
  [[13.8, 41.5], [-41.8, 41.6], [-41.8, 31]], [[-48, 31], [-47.9, 41.6], [-56.2, 41.6], [-56.2, 43.7], [-65.5, 43.7], [-65.5, 41.5], [-87.5, 41.5], [-87.6, 11.7], [-91, 5.9], [-92.1, -1.3], [-89.9, -8.8], [-87.8, -11.8], [-87.8, -41.6], [-47.5, -41.6]], [[-42.7, -41.6], [13.6, -41.7]],
];
const POOL: Point = [96.4, 0];

const grass: RGB = [0.13, 0.205, 0.095], paving: RGB = [0.4, 0.385, 0.35], asphalt: RGB = [0.225, 0.225, 0.235], stone: RGB = [0.5, 0.475, 0.42], bronze: RGB = [0.14, 0.15, 0.14], red: RGB = [0.55, 0.075, 0.045];

function grounds(g: GeoBuilder) {
  const f = g.frame(-122.500448, 37.78475, 41.1);
  const turf = (x: number, y: number): [RGB, number] => [shade(grass, 0.88 + 0.24 * noise(Math.round(x / 9), Math.round(y / 9))), MAT_FOLIAGE];
  for (const ring of [LAWN, EAST]) drape(g, f, ring, over(0), turf, 6.5);
  for (const ring of [CARS, ...BAYS]) drape(g, f, ring, over(0.2), asphalt, 6, MAT_STONE);
  for (const ring of [AXIS, PLINTH]) drape(g, f, ring, over(0.42), (x, y) => [shade(paving, 0.92 + 0.16 * noise(Math.round(x / 4), Math.round(y / 4))), MAT_STONE], 5);
  trails(g, f, WALKS, 1.25, over(0.22), paving, (x, y) => x > 48 && x < 53 && Math.abs(y) < 5, 1);
  WALLS.forEach((line) => wall(g, f, line));
  // A low kerb wall holds the car park above the slope.
  wall(g, f, EAST.slice(1, 21), 0.45, 4);
  pool(g, f);
  sculpture(g, f);
  for (const s of [-1, 1]) lion(g, f, 50.6, s * 18.6);
  // Low hedges inside the arcs behind the riders.
  for (const s of [-1, 1]) for (const [x, y, turn] of [[29.4, 51.6, 35], [37.2, 53.9, 0], [45, 51.6, -35]]) {
    const own = g.frame(...g.lngLatAt(f, x, y * s), 41.1 + turn * s);
    row(g, own, -3.6, 3.6, 0, over(0)(x, y * s), x + s, 0.8);
  }
  // Cypresses shelter the museum on the sides and behind it.
  const planted: Point[] = [];
  for (let i = 0; i < 13; i++) planted.push([-92 + i * 7.6 + 3 * noise(i, 1), -46.6 - 1.2 * noise(i, 2)]);
  for (let i = 0; i < 9; i++) planted.push([-90 + i * 8.4 + 3 * noise(i, 3), 44.7 + 1.6 * noise(i, 4)]);
  for (let i = 0; i < 7; i++) planted.push([-96.5 - 3 * noise(i, 5), -26 + i * 9.5]);
  planted.push([62, -34], [63, -46], [61, 36], [63, 48], [59, 59], [84, -36], [85, 40], [84, 51], [107, 52]);
  planted.forEach((at, i) => tree(g, f, at, i, 0.85 + 0.55 * noise(i, 6), over(0)(...at)));
  for (const [x, y] of [[57, -3.9], [57, 3.9], [20, -3.9], [20, 3.9], [38, -3.9], [38, 3.9], [112, -28.6], [112, 28.6], [138, -24.2], [138, 24.2], [82.4, -9], [82.4, 9]]) {
    const z = over(0.3)(x, y);
    g.cylinder(f, x, y, 0.14, 0.14, z - 1, 0.13, 0.13, z + 3.7, 6, bronze, MAT_STEEL);
    g.dome(f, x, y, 0.3, 0.3, z + 3.6, 0.6, 2, 6, [0.95, 0.75, 0.45], MAT_EMISSIVE);
  }
  // The memorial's terrace under the road.
  drape(g, f, Array.from({ length: 14 }, (_, i): Point => [105.9 + 4.9 * Math.cos((i * Math.PI) / 7), 43.8 + 4.6 * Math.sin((i * Math.PI) / 7)]), over(0.42), shade(paving, 0.85), 4, MAT_STONE);
}

function wall(g: GeoBuilder, f: LocalFrame, line: Point[], high = 1, deep = 1) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], n = Math.ceil(long / 8);
    for (let k = 0; k < n; k++) {
      const at = (t: number, side: number, up: number): Vec3 => { const [x, y] = [a[0] + u * long * t, a[1] + v * long * t]; return [x - v * side * 0.2, y + u * side * 0.2, over(up)(x, y)]; };
      const [p, q] = [k / n, (k + 1) / n];
      for (const side of [-1, 1]) g.panel(f, at(p, side, -deep), at(q, side, -deep), at(q, side, high), at(p, side, high), stone, MAT_STONE);
      g.panel(f, at(p, -1, high), at(q, -1, high), at(q, 1, high), at(p, 1, high), shade(stone, 1.15), MAT_STONE);
    }
  }
}

/** The round pool, level, with a walk about it and one plume in the middle. */
function pool(g: GeoBuilder, f: LocalFrame) {
  const n = 40, level = over(0.5)(...POOL), ring = (k: number, r: number): Point => [POOL[0] + r * Math.cos((k * 2 * Math.PI) / n), POOL[1] + r * Math.sin((k * 2 * Math.PI) / n)];
  for (let k = 0; k < n; k++) {
    const flat = (r0: number, r1: number, z: number, color: RGB) => g.panel(f, [...ring(k, r0), z], [...ring(k, r1), z], [...ring(k + 1, r1), z], [...ring(k + 1, r0), z], color, MAT_STONE);
    const upright = (r: number, z0: number, z1: number, tone: number) => g.panel(f, [...ring(k, r), z0], [...ring(k + 1, r), z0], [...ring(k + 1, r), z1], [...ring(k, r), z1], shade(stone, tone), MAT_STONE);
    flat(12, 13.8, level, paving);
    flat(11.4, 12, level + 0.45, shade(stone, 1.1));
    upright(13.8, level - 2, level, 0.75);
    upright(12, level, level + 0.45, 0.9);
    upright(11.4, level - 0.2, level + 0.45, 0.7);
  }
  g.deck(f, Array.from({ length: n }, (_, k) => ring(k, 11.4)), level + 0.2, [0.1, 0.17, 0.2], MAT_WATER);
  const [x, y] = POOL;
  g.cylinder(f, x, y, 1.2, 1.2, level - 0.2, 1.2, 1.2, level + 0.5, 14, stone, MAT_STONE, shade(stone, 1.1), MAT_STONE);
  for (const [r, high] of [[0.55, 1.8], [0.3, 4.2]]) g.cylinder(f, x, y, r, r, level + 0.5, 0.05, 0.05, level + 0.5 + high, 7, [0.5, 0.57, 0.6], MAT_WATER);
}

/** Red steel beams that lean on each other. */
function sculpture(g: GeoBuilder, f: LocalFrame) {
  const z = over(0.42)(127.6, 0), beams: [Vec3, Vec3][] = [[[-4, -2.4, 0], [1.4, 0.8, 7.4]], [[-3.4, 2.8, 0], [0.9, -0.9, 6.6]], [[4.4, 0.3, 0], [-1.8, 0.1, 6.4]], [[-1.6, -0.4, 4.6], [4.8, 1.8, 4.2]]];
  for (const [a, b] of beams) {
    const flat = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, v] = [(b[0] - a[0]) / flat, (b[1] - a[1]) / flat];
    const corner = (p: Vec3, side: number, up: number): Vec3 => [127.6 + p[0] - v * side * 0.22, p[1] + u * side * 0.22, z + p[2] + up * 0.24];
    const loop: Point[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    loop.forEach(([s, t], i) => { const [p, q] = loop[(i + 1) % 4]; g.panel(f, corner(a, s, t), corner(b, s, t), corner(b, p, q), corner(a, p, q), shade(red, 0.85 + 0.15 * i), MAT_STEEL); });
  }
}

/** A couching lion on its block. */
function lion(g: GeoBuilder, f: LocalFrame, x: number, y: number) {
  const z = over(0)(x, y), pale = shade(stone, 1.1);
  g.box(f, x, y, 3, 1.5, z - 0.5, z + 1.5, stone, MAT_STONE);
  g.dome(f, x - 0.35, y, 1, 0.45, z + 1.45, 0.75, 3, 8, pale, MAT_STONE);
  g.dome(f, x + 0.55, y, 0.42, 0.42, z + 1.7, 1.05, 3, 8, pale, MAT_STONE);
  for (const s of [-1, 1]) g.box(f, x + 0.95, y + s * 0.28, 0.8, 0.24, z + 1.45, z + 1.72, pale, MAT_STONE);
}
