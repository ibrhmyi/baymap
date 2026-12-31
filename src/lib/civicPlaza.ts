import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { along, facade, grow, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * Civic Center Plaza, the gardens round City Hall and the paved end of Fulton
 * Street. From OpenStreetMap: every outline of lawn, gravel, playground, ramp
 * and kiosk, every tree (nearly three hundred London planes, those by the
 * middle of the plaza kept 4.5 m high), the eighteen 50-foot flagpoles, which
 * flag each one flies, the poles with Pride flags, the 100-foot pole and the
 * places of the monuments. Known: the playgrounds are Andrea Cochran's, 2018.
 * Guessed: the paving's pattern, what stands in the playgrounds, the look of
 * the kiosks and lamps, and the height and carving of the monuments.
 */
// The terrain at the middle of the model is 19.4 m up; half a metre less keeps the paving clear of it.
const BASE = 18.9;
const ground = rolling(-200, -110, 15, [
  [19, 18.8, 18.8, 18.6, 18.6, 18.6, 18.6, 18.7, 18.6, 18.8, 18.8, 18.8, 18.9, 18.8, 18.8, 18.9, 18.8, 18.8, 18.9, 18.8, 18.5, 18.3, 18, 17.9, 17.6, 17.2, 17, 16.7, 16.5],
  [18.9, 18.7, 18.8, 18.7, 18.8, 18.7, 18.8, 18.7, 18.6, 18.8, 18.6, 18.6, 18.6, 18.6, 18.6, 18.6, 18.6, 18.6, 18.5, 18.9, 19.1, 19.2, 18.4, 17.6, 17.2, 16.9, 16.8, 16.9, 16.6],
  [19, 20, 20.6, 19.2, 18.7, 18.6, 19.2, 19.9, 19.2, 18.9, 18.7, 18.9, 18.9, 18.9, 19.1, 19, 18.9, 18.9, 18.6, 18.9, 19, 19.1, 18.1, 16.9, 16, 15.9, 16.3, 16.5, 16.8],
  [19.2, 20.2, 18.2, 18.2, 18.2, 18.2, 18.2, 17.9, 19.6, 19.1, 18.9, 19.1, 19.1, 18.8, 18.9, 18.9, 18.9, 18.9, 18.6, 18.9, 18.9, 19.3, 18.3, 17.1, 16.3, 16.5, 16.4, 16.6, 16.7],
  [19.5, 20.2, 17.7, 18, 18, 18, 17.9, 17.7, 19.5, 19.2, 19, 19.2, 19.2, 19, 19, 18.9, 19, 18.9, 18.7, 18.8, 19.2, 19.1, 18.9, 18.7, 18.5, 18.8, 17.9, 17.5, 16.8],
  [19.8, 20.6, 17.7, 17.8, 17.8, 17.6, 17.7, 17.7, 20, 19.4, 19.2, 19.4, 19.2, 19.1, 19.1, 19, 19, 18.9, 18.8, 18.9, 19, 19, 19, 18.8, 18.8, 18.8, 18, 17.4, 16.8],
  [20.1, 20, 17.8, 17.8, 17.6, 17.6, 17.6, 17.5, 19.6, 19.5, 19.2, 19.5, 19.5, 19.4, 19.2, 19.1, 19.1, 19, 18.8, 19, 18.6, 18.4, 18.1, 18, 17.8, 17.6, 17.4, 17, 16.8],
  [20.2, 20.3, 17.8, 17.6, 17.6, 17.6, 17.6, 17.5, 19.4, 19.5, 19.4, 19.6, 19.5, 19.4, 19.3, 19.2, 19.1, 19, 18.6, 19, 18.9, 18.6, 18.4, 18.1, 18, 17.6, 17.3, 17, 16.9],
  [20.2, 20.8, 17.6, 17.6, 17.6, 17.6, 17.6, 17.6, 19.9, 19.6, 19.4, 19.5, 19.5, 19.4, 19.2, 19.1, 19, 18.9, 18.6, 18.9, 18.5, 18.4, 18.1, 17.9, 17.5, 17.3, 17.1, 16.9, 16.6],
  [20.4, 21.1, 17.8, 17.9, 17.9, 17.9, 17.8, 17.9, 20.1, 19.8, 19.5, 19.6, 19.5, 19.2, 19.1, 19, 19, 18.9, 18.6, 18.9, 18.8, 19, 19.1, 19.1, 19.8, 18.3, 17.2, 17, 16.6],
  [20.6, 21, 17.8, 18.1, 18, 18, 18, 17.9, 20.1, 19.8, 19.6, 19.8, 19.6, 19.2, 19.4, 19.1, 18.9, 19, 18.6, 19.3, 18.8, 19.4, 19.3, 18.8, 19.1, 18, 16.6, 16.9, 16.9],
  [20.8, 22.6, 19.3, 18.4, 18.1, 18.2, 18.2, 19.5, 20.9, 19.9, 19.8, 19.9, 19.6, 19.3, 19.3, 19.2, 18.9, 19.1, 17.6, 19.5, 18.8, 19.2, 18.1, 17.5, 17.5, 16.9, 16, 16.2, 16.8],
  [21, 21.6, 21.5, 20.8, 20.6, 20.4, 20.4, 20.6, 20.3, 20, 19.8, 20, 19.6, 19.5, 19.2, 18.8, 19, 18.9, 18.4, 18.6, 18.8, 19.3, 16.9, 16.3, 16.2, 15.4, 15.4, 15.6, 16.8],
  [21.4, 21.1, 20.9, 20.8, 20.7, 20.6, 20.4, 20.1, 20, 20.1, 20, 19.6, 19.5, 19.2, 19.1, 18.9, 18.7, 18.5, 18.4, 18.5, 18.6, 18.7, 17.9, 16.7, 17.1, 17.2, 16.7, 16.5, 16.7],
  [21.4, 21.1, 21, 20.9, 20.6, 20.6, 20.4, 20.3, 20.1, 20.1, 20, 19.8, 19.6, 19.4, 19.2, 19.1, 18.9, 18.6, 18.5, 18.4, 18.2, 18.1, 18.1, 18.2, 17.8, 17.6, 17.2, 16.9, 16.7],
]);
const lie = (x: number, y: number) => ground(x, y) - BASE;
const over = (metres: number) => (x: number, y: number) => lie(x, y) + metres;

const stone: RGB = [0.38, 0.365, 0.335], grass: RGB = [0.13, 0.205, 0.095], bronze: RGB = [0.16, 0.2, 0.165], steel: RGB = [0.34, 0.35, 0.36];
const red: RGB = [0.5, 0.09, 0.1], white: RGB = [0.68, 0.67, 0.64], blue: RGB = [0.09, 0.13, 0.34], yellow: RGB = [0.62, 0.46, 0.1], green: RGB = [0.1, 0.33, 0.15];

const PLAZA: Point[] = [
  [-43.7, -95.5], [71.1, -95.6], [71, 8.8], [63.2, 23.9], [62, 30.9], [62.5, 64.8], [71.8, 64.8], [71.8, 75.1], [63.6, 83.2], [37.3, 83.3], [37.3, 73.8],
  [-6.6, 74.2], [-13.7, 76], [-20.5, 79.5], [-28.9, 82.3], [-43.2, 82.3], [-49.5, 75], [-50.1, -88.9],
];
const box = (w: number, s: number, e: number, n: number): Point[] => [[w, s], [e, s], [e, n], [w, n]];
// The walks round City Hall, and Fulton Street between the library and the museum.
const WALKS = [box(-192, -93, -74, -66), box(-192, 54, -74, 80), box(-88, -66, -74, 54), box(-192, -66, -171, 54), box(96, -31, 220, 21)];
const LAWNS: Point[][] = [
  [[28.3, -74.3], [28.3, -86.5], [-8.3, -86.4], [-8.3, -74.2]], [[57.9, 71.2], [57.7, 63.6], [46, 63.9], [46.2, 71.5]], [[-7.9, -34.9], [-8, -71.1], [28.1, -71.2], [28.2, -35]],
  [[-42.2, 71.4], [-42.3, 27.7], [-34.9, 27.7], [-34.9, 30], [-30.1, 30], [-30.1, 27.6], [-12.8, 27.6], [-12.7, 62.1], [-20.1, 62.1], [-20.1, 71.2]],
  [[28.4, 58.6], [28.4, 21.8], [-7.7, 21.8], [-7.7, 58.6]], [[-42.4, -40.7], [-42.4, -80.7], [-38.4, -81.1], [-36.5, -82.5], [-35.9, -86.6], [-13.1, -86.6], [-13, -40.7]],
  // Round City Hall.
  [[-111.4, -73.7], [-111.4, -89.3], [-84.4, -89.2], [-79.1, -83.7], [-78.9, -21.6], [-86.9, -21.4], [-87.3, -72.6], [-97.3, -73.6]],
  [[-149.2, -89.3], [-139.5, -89.3], [-137.5, -87.8], [-137.4, -82], [-139.8, -79.6], [-145.9, -79.9], [-148.6, -82.1]],
  [[-129.4, -81.9], [-126.7, -79.4], [-119.8, -80.1], [-117.9, -82.7], [-117.6, -89.3], [-127.4, -89.3], [-129.5, -87.5]],
  [[-105.6, 61.3], [-100.5, 63.6], [-96.9, 67.4], [-94.4, 71.4], [-93.7, 75.7], [-84, 75.7], [-78.5, 70.4], [-78.8, 7.2], [-86.8, 7.3], [-86.7, 48.1], [-87.8, 53.7], [-90.2, 57.4], [-97, 59.9]],
  [[-167.4, 76.2], [-139.7, 76], [-137.3, 73.7], [-137.3, 68.5], [-139.6, 65.7], [-155.2, 65.9], [-160.2, 67.9], [-164, 70.8]],
  [[-129.7, 73.9], [-127.1, 76.1], [-99.3, 75.9], [-101.3, 72.4], [-107.2, 67.7], [-114.6, 65.7], [-126.9, 65.6], [-129.7, 68.2]],
];
// Rows of clipped planes: how far north, then how far east each tree stands.
const PLANES: [number, number[]][] = [
  [-26.2, [-30.3, -27.8, -25.2, -22.7, -20.2, -17.8, -15.1, -12.9, -10.3, -7.9, -5.6, -3.3, -0.7, 1.5, 3.9, 6.5, 9.1, 11.6, 13.7, 16.3, 18.7, 20.9, 24, 26.2, 28.7, 31.2, 33.4, 35.6, 38.1, 40.7, 43, 45.4, 48.2, 50.6]],
  [-22.8, [-30.3, -27.8, -25.2, -22.8, -20.3, -17.8, -15, -12.9, -10.3, -7.9, -5.6, -3.3, -0.7, 1.8, 4, 6.5, 9.1, 11.6, 13.7, 16.3, 18.8, 21, 24, 26.2, 28.7, 31.2, 33.4, 35.6, 38.2, 40.5, 43.1, 45.4, 48.2, 50.6]],
  [-19.8, [-30.2, -27.6, -25, -22.6, -20.4, -18.1, -15.6, -13, -10.6, -8.1, -5.3, -3.1, -0.5, 1.9, 4.1, 6.7, 9.3, 11.7, 14, 16.5, 19, 21.2, 24.1, 26.3, 28.8, 31.3, 33.4, 35.8, 38.3, 40.5, 43, 45.3, 48.3, 50.7]],
  [5.8, [-30.4, -27.9, -25.3, -17.9, -15.2, -12.9, -10.4, -8, -5.6, -3.3, -0.7, 3.9, 6.5, 9, 11.5, 13.7, 16.3, 18.7, 20.9, 23.9, 26.1, 28.6, 31.1, 33.3, 35.6, 43.1, 45.7, 48.1, 50.5]],
  [9.2, [-30.4, -27.9, -25.3, -22.9, -20.3, -17.8, -15.1, -12.9, -10.3, -7.9, -5.6, -3.3, -0.7, 1.8, 3.9, 6.5, 9.1, 11.5, 13.7, 16.3, 18.7, 20.9, 23.9, 26.1, 28.6, 31.1, 33.4, 35.6, 43.1, 45.7, 48.1, 50.5]],
  [12.2, [-30.2, -27.7, -25.1, -22.7, -20.4, -7.8, -5.4, -3.2, -0.5, 1.8, 4, 6.6, 9.2, 11.7, 13.9, 16.4, 18.9, 21.1, 24.1, 26.3, 28.8, 31.3, 35.7, 43.3, 45.9, 48.3, 50.7]],
];
const STREET_TREES: Point[] = [[110.7, -6.7], [-82.3, 61.6], [-82, 56.2], [-83, 50.9], [-82.3, 45], [-82.9, 40], [-82.4, 34.2], [-82.3, 28.5], [-82.4, 23.4], [-82.2, 17.7], [-82.7, 12.5], [-82.3, -25.1], [-82.5, -30.7], [-82.9, -36.5], [-82.7, -41.7], [-82.7, -47.4], [-82.5, -53], [-82.8, -58.4], [-82.7, -63.7], [-83.1, -68.9], [-82.7, -75], [-90.9, -83.7], [-96.2, -84.1], [-101.8, -83.8], [-107.1, -83.8], [-123.9, -84], [-143.7, -83.7], [-159.9, -83.8], [-165.4, -83.7], [-170.7, -83.9], [-175.7, -84], [-188.7, -77.6], [-187.9, -73.7], [-188.3, -69], [-188.1, -64.9], [-188.2, -60.3], [-188.9, -56.2], [-188.8, -47.2], [-188.4, -43.4], [-188.9, -38.8], [-188.5, -34.3], [-188.6, -30.3], [-188.9, -25.7], [-188.7, -21.8], [-188.7, 10.2], [-188.7, 14.2], [-188.8, 18.3], [-188.4, 22.8], [-188.7, 27.2], [-188.7, 31.2], [-188.8, 35.6], [-188.8, 40.3], [-188.6, 44.4], [-188.5, 49.3], [-188.4, 53.2], [-188.4, 58.3], [-188.5, 62.1], [-188.6, 66.2], [-177.6, 73.4], [-159.3, 73.2], [-148.6, 73], [-142.8, 73], [-124.1, 72.9], [-118.8, 73], [-113.3, 72.5], [-107.1, 72.8], [216.5, -28.8], [113.4, 13.4], [182.6, -28.2], [172.3, -25.6], [180, 16.3], [114.2, -28.3], [136.5, 16.7], [200.9, 13], [206.2, -25.6], [147, -28.2], [125, -28.3], [216.7, -25.4], [206.1, -28.6], [126, 13.5], [172.2, -28.4], [147, -25.5], [125, -25.5], [147.1, 16.4], [113.5, 16.6], [168.8, 16.5], [136.3, -25.4], [126, 16.5], [212.9, 12.9], [193.7, -28.4], [104, 13.1], [136.1, -28.4], [104.1, 16.6], [200.9, 16.2], [136.5, 13.3], [168.8, 13.2], [114.3, -25.5], [97.7, -51], [98, -44.9], [103.4, -51.1], [103.6, -45], [98, -91.3], [98, -97.2], [104.2, -91.4], [104.4, -97.6], [116.3, -102.8], [128.5, -102.7], [135.5, -102.7], [151.2, -102.9], [172, -103.4], [190.2, -103.4], [199.1, -103.4]];

/** Colours of a flag by row from the top and column from the pole, four of each. */
type Flag = (row: number, column: number) => RGB;
const stripes = (canton: RGB): Flag => (r, c) => (r < 2 && c < 2 ? canton : r % 2 ? white : red);
const plain = (color: RGB): Flag => () => color;
const usa = stripes(blue), bear: Flag = (r) => (r === 3 ? red : white), texas: Flag = (r, c) => (c < 1 ? blue : r < 2 ? white : red);
const canton = (field: RGB, corner: RGB): Flag => (r, c) => (r < 2 && c < 2 ? corner : field);
const elm: Flag = (r, c) => (r < 3 && c > 0 && c < 3 ? green : white);
const rainbow: Flag = (r) => [red, yellow, green, blue][r];
const SOUTH = [usa, usa, usa, bear, plain(yellow), plain(blue), elm, canton(red, white), canton(red, blue)];
const NORTH = [usa, plain(blue), usa, texas, bear, usa, plain(blue), usa, usa];

export function civicPlaza(g: GeoBuilder) {
  const f = g.frame(-122.41775, 37.77953, 9.2);
  for (const ring of [PLAZA, ...WALKS]) drape(g, f, ring, over(0.6), (x, y) => [shade(stone, 0.92 + 0.16 * noise(Math.round(x / 5), Math.round(y / 5))), MAT_STONE], 6);
  for (const lawn of LAWNS) drape(g, f, lawn, over(0.8), grass, 9);
  drape(g, f, box(-25.9, -13.3, 46.3, 0), over(0.8), [0.42, 0.37, 0.285], 9, MAT_STONE);
  // Bands of darker stone under the clipped trees.
  for (const [y0, y1] of [[4.2, 13.8], [-27.8, -18]]) drape(g, f, box(-32, y0, 52.4, y1), over(0.78), [0.3, 0.265, 0.215], 9, MAT_STONE);
  for (const [y, line] of PLANES) for (const x of line) clipped(g, f, x, y);
  STREET_TREES.forEach((at, i) => tree(g, f, at, i, 0.72 + 0.2 * noise(i, 3), lie(...at)));
  for (const [i, x] of [-34.3, -23.1, -12.2, -0.9, 9.8, 21, 32, 42.8, 53.8].entries()) {
    flag(g, f, x, -30.5, 15.24, 2.9, SOUTH[i]);
    flag(g, f, x, 18.2, 15.24, 2.9, NORTH[i]);
  }
  for (const x of [-7.4, -2.4, 2.4, 7.4, 12.2, 17, 21.9, 26.9]) for (const y of [-75.4, 60.8]) flag(g, f, x, y, 6.5, 1.5, rainbow);
  flag(g, f, -39.5, -83.1, 30.48, 5.5, usa);
  playground(g, f, [31.9, -71.3, 54.4, -34.9], 1);
  playground(g, f, [32, 21.7, 54.7, 58.9], 2);
  buildings(g, f);
  monuments(g, f);
  const lamps: Point[] = [];
  for (const y of [-88, -60, -40, 28, 48, 70]) lamps.push([-46.5, y], [60, y]);
  for (const x of [-28, -4, 20, 44]) lamps.push([x, -15.6], [x, 2.3]);
  for (const x of [104, 122, 140, 178, 196, 214]) lamps.push([x, -17], [x, 6]);
  for (const [x, y] of lamps) {
    const z = lie(x, y);
    g.cylinder(f, x, y, 0.14, 0.14, z, 0.1, 0.1, z + 4.6, 6, [0.12, 0.13, 0.12], MAT_STEEL);
    g.dome(f, x, y, 0.3, 0.3, z + 4.6, 0.5, 2, 7, [0.78, 0.66, 0.45], MAT_EMISSIVE);
  }
}

/** A plane tree cut back to its knuckles each winter, with a dense low crown. */
function clipped(g: GeoBuilder, f: LocalFrame, x: number, y: number) {
  const z = lie(x, y), n = noise(x, y), leaf = shade([0.15, 0.225, 0.1], 0.85 + 0.35 * n);
  g.cylinder(f, x, y, 0.17, 0.17, z, 0.13, 0.13, z + 3, 5, [0.3, 0.28, 0.23], MAT_STONE);
  g.cylinder(f, x, y, 0.55, 0.55, z + 2.6, 1.12, 1.12, z + 3.3, 7, shade(leaf, 0.8), MAT_FOLIAGE);
  g.dome(f, x, y, 1.12, 1.12, z + 3.3, 1.15 + 0.25 * n, 2, 7, leaf, MAT_FOLIAGE);
}

function flag(g: GeoBuilder, f: LocalFrame, x: number, y: number, high: number, long: number, colors: Flag) {
  const z = lie(x, y), top = z + high - 0.3, deep = long * 0.6, wind = 0.5 + 0.35 * noise(x, y);
  g.cylinder(f, x, y, 0.17, 0.17, z, 0.13, 0.13, z + high, 6, steel, MAT_STEEL);
  // It ripples and droops away from the pole.
  const at = (r: number, c: number): [number, number, number] => {
    const out = (c / 4) * long * 0.92, side = Math.sin(c * 1.5 + x) * long * 0.05 * c;
    return [x + 0.1 + out * Math.cos(wind) - side * Math.sin(wind), y + out * Math.sin(wind) + side * Math.cos(wind), top - (r / 4) * deep - c * c * long * 0.014];
  };
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const [a, b, d, e] = [at(r + 1, c), at(r + 1, c + 1), at(r, c + 1), at(r, c)];
    g.panel(f, a, b, d, e, colors(r, c), MAT_STONE);
  }
}

/** A soft floor in three colours, mounds to climb, two towers and a low fence. */
function playground(g: GeoBuilder, f: LocalFrame, [w, s, e, n]: [number, number, number, number], seed: number) {
  drape(g, f, box(w, s, e, n), over(0.8), [0.26, 0.25, 0.235], 9, MAT_STONE);
  const tints: RGB[] = [[0.1, 0.27, 0.3], [0.5, 0.33, 0.1], [0.27, 0.34, 0.12], [0.42, 0.17, 0.1]];
  const [cx, cy] = [(w + e) / 2, (s + n) / 2], z = (x: number, y: number) => lie(x, y) + 0.8;
  const spots: [number, number, number][] = [[-5, -11.5, 4.6], [4.6, -4, 4.2], [-4.4, 4.5, 4.8], [5, 12, 4.4]];
  spots.forEach(([dx, dy, r], i) => {
    const [x, y, color] = [cx + dx, cy + dy, tints[(i + seed) % 4]];
    drape(g, f, Array.from({ length: 18 }, (_, k): Point => [x + r * Math.cos((k / 9) * Math.PI), y + r * Math.sin((k / 9) * Math.PI)]), over(1), color, 4, MAT_STONE);
    if (i % 2) { g.dome(f, x, y, r * 0.55, r * 0.5, z(x, y), 1.5, 3, 12, shade(color, 1.25), MAT_STONE); return; }
    // A round tower with a pointed roof and a slide.
    g.cylinder(f, x, y, 1.5, 1.5, z(x, y), 1.5, 1.5, z(x, y) + 2.6, 10, shade([0.36, 0.3, 0.21], 1), MAT_STONE, [0.36, 0.3, 0.21], MAT_STONE);
    g.cylinder(f, x, y, 0.12, 0.12, z(x, y) + 2.6, 0.12, 0.12, z(x, y) + 4.4, 6, steel, MAT_STEEL);
    g.cylinder(f, x, y, 2, 2, z(x, y) + 4.3, 0.05, 0.05, z(x, y) + 6, 10, shade(tints[(i + seed + 1) % 4], 1.2), MAT_STONE);
    g.panel(f, [x + 1.4, y - 0.45, z(x, y) + 2.5], [x + 4.6, y - 0.45, z(x, y) + 0.45], [x + 4.6, y + 0.45, z(x, y) + 0.45], [x + 1.4, y + 0.45, z(x, y) + 2.5], [0.5, 0.51, 0.52], MAT_STEEL);
  });
  const ring = box(w, s, e, n);
  ring.forEach((a, i) => {
    const { wall, span } = along(g, f, a, ring[(i + 1) % 4]), posts = Math.round(span / 2.4), low = z(...a);
    for (const up of [0.35, 1.05]) g.box(wall, span / 2, 0, span - 0.4, 0.17, low + up, low + up + 0.1, steel, MAT_STEEL);
    for (let k = 0; k < posts; k++) g.box(wall, (k * span) / posts, 0, 0.24, 0.24, low - 0.4, low + 1.25, steel, MAT_STEEL);
  });
}

/** The cafe, the garage's kiosk and its ramp under McAllister Street. */
function buildings(g: GeoBuilder, f: LocalFrame) {
  const cafe = box(32.5, -83.4, 47.9, -77.9);
  for (const [ring, high] of [[cafe, 3.6], [box(3.9, 62.6, 16.7, 69.3), 3.9]] as [Point[], number][]) {
    const z = lie(...ring[0]) + 0.6;
    facade(g, f, ring, [z, z + high - 0.4], 2.4, 1, { color: [0.4, 0.4, 0.38], wide: 0.82, tall: 0.78, lit: 0.8, glass: [0.1, 0.125, 0.14], lamp: [0.88, 0.68, 0.42] });
    g.prism(f, grow(ring, -0.2), z - 2, z + 0.2, shade(stone, 0.8), MAT_STONE, stone, MAT_STONE);
    const [mx, my] = [ring.reduce((t, p) => t + p[0], 0) / ring.length, ring.reduce((t, p) => t + p[1], 0) / ring.length];
    g.prism(f, ring.map(([x, y]): Point => [x + Math.sign(x - mx) * 1.1, y + Math.sign(y - my) * 0.9]), z + high - 0.4, z + high, [0.46, 0.46, 0.44], MAT_STONE, [0.36, 0.365, 0.36], MAT_STONE);
  }
  const z = lie(20, 78);
  for (const [w, s, e, n, up] of [[2.6, 74.6, 37, 75, 1.7], [2.6, 81.2, 37, 81.6, 1.7], [2.8, 74.8, 3.2, 81.4, 1.5]]) g.box(f, (w + e) / 2, (s + n) / 2, e - w, n - s, z - 1, z + up, shade(stone, 1.15), MAT_STONE);
  g.panel(f, [3.1, 75.1, z + 0.75], [36.6, 75.1, z + 0.45], [36.6, 81.1, z + 0.45], [3.1, 81.1, z + 0.75], [0.09, 0.09, 0.095], MAT_STONE);
}

function monuments(g: GeoBuilder, f: LocalFrame) {
  const granite: RGB = [0.43, 0.42, 0.395];
  // A figure cast in bronze: a robe, shoulders and a head.
  const figure = (x: number, y: number, z: number, high: number) => {
    g.cylinder(f, x, y, high * 0.2, high * 0.2, z, high * 0.13, high * 0.13, z + high * 0.55, 8, bronze, MAT_STEEL);
    g.cylinder(f, x, y, high * 0.13, high * 0.13, z + high * 0.55, high * 0.17, high * 0.12, z + high * 0.8, 8, bronze, MAT_STEEL, bronze, MAT_STEEL);
    g.dome(f, x, y, high * 0.08, high * 0.08, z + high * 0.84, high * 0.15, 3, 8, bronze, MAT_STEEL);
  };
  // The Pioneer Monument by Frank Happersberger: a shaft, and four piers with groups round it.
  const [x, y] = [159.3, -6.3], z = lie(x, y) + 0.6;
  for (const [i, r] of [5.4, 4.9, 4.4].entries()) g.cylinder(f, x, y, r, r, z - 1, r, r, z + 0.25 + i * 0.25, 24, granite, MAT_STONE, shade(granite, 1.08), MAT_STONE);
  for (const [r, z0, r1, z1] of [[2.3, 0.7, 2.1, 3.4], [2.5, 3.4, 2.5, 3.9], [1.7, 3.9, 1.5, 9], [2, 9, 2, 9.6]]) g.cylinder(f, x, y, r, r, z + z0, r1, r1, z + z1, 16, granite, MAT_STONE, shade(granite, 1.08), MAT_STONE);
  figure(x, y, z + 9.6, 4);
  for (const [dx, dy] of [[-7.7, 0.2], [7.6, -0.2], [0.2, 5.3], [-0.2, -5.3]]) {
    const here = lie(x + dx, y + dy) + 0.6;
    g.box(f, x + dx, y + dy, 3.2, 3, here - 1, here + 2.3, granite, MAT_STONE, shade(granite, 1.08));
    g.box(f, x + dx, y + dy, 2.5, 2.3, here + 2.3, here + 2.75, shade(bronze, 0.8), MAT_STEEL);
    for (const s of [-0.65, 0.65]) figure(x + dx + s, y + dy + s * 0.4, here + 2.75, 1.9 + 0.4 * Math.sign(s));
  }
  // Ashurbanipal before the museum, and Lincoln before City Hall.
  for (const [a, b, wide, base, high] of [[159.6, 15.1, 2.2, 1.6, 3], [-79.5, -57.9, 3, 1.5, 2.6]]) {
    const here = lie(a, b) + 0.6;
    g.box(f, a, b, wide, wide, here - 1, here + base, granite, MAT_STONE, shade(granite, 1.08));
    figure(a, b, here + base, high);
  }
}
