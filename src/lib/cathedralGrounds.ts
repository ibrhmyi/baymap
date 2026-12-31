import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { noise, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { row, tree } from "./planting";

/**
 * The grounds of Saint Mary's Cathedral. From OpenStreetMap: the car parks on
 * both sides and their drives, the steps down to the streets and beside the
 * forecourt, and the two square gardens with a bench on each side. The hall among the
 * parish buildings has the outline of the city's survey. The slopes
 * are the map's terrain. Guessed: how the bays are marked, the skylight, the lawns along the
 * streets, every tree and lamp, and the planting of the halls' courts.
 */
export const cathedralGrounds: typeof LANDMARK_BUILDERS = [["Cathedral grounds", grounds]];

const terrain = rolling(-80, -100, 10, [
  [54.6, 54.7, 54.8, 54.9, 55.2, 55.2, 55.2, 55.7, 55.7, 55.7, 55.8, 55.9, 56.3, 56.2, 56.2, 56.2, 56.5],
  [55.3, 55.7, 55.2, 55.5, 55.4, 54.7, 55.9, 57, 57, 56.8, 57, 56.7, 57.3, 57.3, 56.4, 57.3, 57.2],
  [56.3, 56.8, 55.9, 57.1, 57.5, 56.4, 56.1, 57.5, 57.2, 57, 57.1, 57.6, 58.6, 57.9, 55.9, 58.4, 58.6],
  [57.1, 58.3, 56.8, 58, 59.3, 58.4, 56.9, 57.2, 57.6, 57.5, 57.2, 58.2, 59.4, 57.7, 56.6, 59.1, 59.4],
  [58.4, 59.4, 58.1, 58.6, 59.6, 58.7, 57.3, 56.6, 56.5, 56.6, 57.2, 57.9, 59.3, 57.7, 56.7, 59.4, 60.1],
  [60.6, 60.3, 59.4, 59.3, 59.9, 58.9, 57.3, 57, 56.7, 56.6, 57.4, 58.2, 59, 58.5, 58.8, 60.7, 60.6],
  [62.7, 62.1, 60.7, 59.8, 60.2, 59.6, 57.9, 57.6, 57.5, 57.5, 57.8, 59.1, 60.7, 60.6, 59.7, 61.5, 61.2],
  [64.2, 63.6, 60.9, 60.3, 61.2, 60.6, 59.4, 58.8, 58.5, 58.5, 59.3, 60.5, 62.9, 62.2, 61.6, 61.9, 62.1],
  [64.4, 64.6, 62, 60.9, 62.2, 61.5, 60.1, 59.8, 59.7, 59.4, 59.6, 61.2, 62.3, 62.2, 62.2, 62.9, 63.1],
  [64.5, 65.7, 63.3, 61.4, 62.4, 61.8, 61, 60.9, 60.9, 60.7, 60.4, 61.1, 62.3, 62.2, 62.4, 63.5, 63.6],
  [64.4, 65.9, 65, 62.2, 62.7, 62.3, 62, 62.1, 61.9, 61.9, 61.7, 61.5, 62.2, 62.1, 62.4, 63.8, 63.6],
  [64.7, 65.2, 64, 63, 63.2, 63, 62.9, 62.8, 62.6, 62.6, 62.4, 62.3, 62.2, 62, 62.2, 63.6, 63.6],
  [65.1, 65.3, 63.8, 63.7, 63.9, 63.2, 63, 62.9, 62.9, 62.8, 62.7, 62.8, 62.5, 62.1, 62.5, 63.5, 63.7],
  [65.3, 65.5, 64.6, 64.1, 64.6, 63.6, 63, 62.9, 63, 62.9, 62.9, 62.9, 63, 62.5, 62.9, 63.5, 63.6],
  [65.6, 65.5, 64.9, 64, 64, 63.8, 63.2, 63.1, 63, 63.1, 63.1, 63.1, 63.1, 62.7, 63, 63.7, 63.6],
  [65.6, 65.7, 64.7, 63.7, 63.6, 63.5, 63.1, 63, 62.9, 62.8, 62.9, 63, 62.9, 62.5, 62.6, 63.8, 63.9],
  [65.5, 65.8, 64.5, 63.9, 63.6, 63.9, 63.7, 63.1, 63.1, 62.9, 63.2, 63.2, 63, 62.8, 62.8, 63.9, 63.9],
  [65.3, 65.8, 64.5, 64, 63.6, 63.5, 63.6, 63.7, 64.1, 63.7, 63.2, 63.1, 62.8, 62.8, 63, 63.9, 63.9],
  [65.2, 65.4, 64.5, 64.2, 64.4, 64, 64.1, 65.5, 65.7, 66, 64.5, 63.4, 63.3, 63.3, 63.3, 63.9, 63.9],
  [64.5, 64.9, 65.3, 65.7, 65.9, 65.6, 66.2, 66.6, 66.7, 66.7, 65.8, 65.4, 64.8, 64.7, 64.2, 63.9, 63.7],
]);
// The ground this part is lifted to, and the forecourt's height above the sea.
const BASE = 62.5, COURT = 67.2, YARD = 58.75;
// Half a metre keeps the paving clear of the terrain between the points.
const over = (metres: number) => (x: number, y: number) => terrain(x, y) - BASE + 0.5 + metres;

const LOTS: Point[][] = [
  [[-64.6, -95], [-53, -95], [-53, -48.9], [-38, -48.9], [-38.9, -38.9], [-38.9, 39], [-20.2, 39], [-20.2, 85], [-64.6, 85]],
  [[54.9, -95], [64, -95], [64, 85], [22.2, 85], [22.2, 39], [38.9, 39], [38.9, -38.9], [39.9, -48.9], [54.9, -48.9]],
];
const STRIPS: Point[][] = [
  [[-68.8, -95], [-64.9, -95], [-64.9, 85.3], [-20.2, 85.3], [-20.2, 94.4], [-68.4, 94.4]],
  [[67.6, -95], [68, 94.4], [22.2, 94.4], [22.2, 85.3], [64.3, 85.3], [64.3, -95]],
  [[-52.7, -95], [54.6, -95], [54.6, -87.8], [-52.7, -87.8]],
];
const COURTS: [number, number, number, number][] = [[-20.2, 21.2, -63.9, -39.4], [-45.2, -34.7, -74.2, -59.8], [35.7, 46.4, -74.2, -59.9]];
// The hall that stands in the middle court, from the city's survey.
const HALL = [
  [-7.8, -61.4], [-10.2, -62.5], [-11.5, -57.7], [-13.3, -58.1], [-12.9, -52.7], [-18.3, -51.1], [-15.2, -44.9], [-17.9, -42.6], [-14.2, -38.9], [14.9, -38.9], [18.9, -42.6], [15.9, -44.5], [19.6, -51.3], [14.5, -53.1], [14.9, -58.2], [12.8, -57.8], [11.3, -62.8], [9.3, -61.6], [7.3, -63.7], [-6.1, -63.7],
].reverse() as Point[];
const rect = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

const grass: RGB = [0.12, 0.205, 0.09], tar: RGB = [0.2, 0.2, 0.208], paint: RGB = [0.5, 0.49, 0.45], paving: RGB = [0.36, 0.345, 0.32], travertine: RGB = [0.56, 0.535, 0.485], bronze: RGB = [0.17, 0.15, 0.12], timber: RGB = [0.3, 0.2, 0.12];

function grounds(g: GeoBuilder) {
  const f = g.frame(-122.425388, 37.784235, 9.2);
  const turf = (x: number, y: number): [RGB, number] => [shade(grass, 0.88 + 0.24 * noise(Math.round(x / 7), Math.round(y / 7))), MAT_FOLIAGE];
  for (const ring of LOTS) drape(g, f, ring, over(0), (x, y) => [shade(tar, 0.94 + 0.12 * noise(Math.round(x / 9), Math.round(y / 9))), MAT_STONE], 6);
  for (const ring of STRIPS) drape(g, f, ring, over(0.15), turf, 6);
  trails(g, f, [[[-4.2, -88], [-4.2, -94.8]], [[-4.2, -88.6], [13.5, -89], [36.3, -94.4]]], 1.1, over(0.35), paving, undefined, 0.8);

  // Bays along the edges of the car parks and back to back in the middle.
  const bay = (x: number, y: number, long: number, wide: number) => drape(g, f, rect(x - long / 2, x + long / 2, y - wide / 2, y + wide / 2), over(0.18), paint, 6, MAT_STONE);
  for (let y = -44; y < 82; y += 2.8) for (const [x, s] of [[-62, -1], [61.4, 1]] as Point[]) if (Math.abs(y) > 10 && (s < 0 || y > -20) && Math.abs(y - 38) > 3.5) bay(x, y, 5, 0.2);
  for (let y = 12; y < 36; y += 2.8) for (const x of [-42, 42]) bay(x, y, 5, 0.2);
  for (let x = 25; x < 60; x += 2.8) for (const s of [-1, 1]) {
    bay(s * x, 82.2, 0.2, 5);
    if (x < 52) bay(s * x, 45, 0.2, 5);
    if (x > 32 && x < 54 && Math.abs(x - 44) > 5.5) bay(s * x, 64.6, 0.2, 9.6);
  }

  // A square garden stands in each, with a bench on every side.
  for (const x of [-43, 44.5]) {
    const z = over(0)(x, 64.6), low = Math.max(...[-4, 4].flatMap((a) => [-4, 4].map((b) => over(0)(x + a, 64.6 + b)))) + 0.4;
    g.prism(f, rect(x - 4.4, x + 4.4, 60.2, 69), z - 1.5, low, shade(travertine, 0.85), MAT_STONE, paving, MAT_STONE);
    g.prism(f, rect(x - 2.7, x + 2.7, 61.9, 67.3), low - 0.1, low + 0.4, travertine, MAT_STONE, grass, MAT_FOLIAGE);
    tree(g, f, [x, 64.6], x, 0.95, low + 0.3, 0.8);
    for (let k = 0; k < 4; k++) {
      const own = g.frame(...g.lngLatAt(f, x, 64.6), 9.2 + k * 90);
      g.box(own, 0, 3.6, 2.2, 0.6, low - 0.1, low + 0.5, timber, MAT_STONE);
    }
  }

  // Steps beside the forecourt, and from the bridges to the streets.
  const down = (x: number, y: number, side: number, run: number, half: number) => {
    const foot = over(0)(x, y), own = g.frame(...g.lngLatAt(f, x, y), 9.2 + side * 90);
    stairs(g, own, [-half, half], [0, run], [foot, COURT - BASE], Math.max(6, Math.round((COURT - BASE - foot) / 0.17)), shade(travertine, 0.95), foot - 1.5);
    for (const s of [-1, 1]) {
      const [a, b] = [s * (half + 0.18), s * (half + 0.55)], top = (t: number) => foot + (COURT - BASE - foot) * t + 1;
      for (const at of [a, b]) g.panel(own, [at, -0.3, foot - 1.5], [at, run - 0.2, foot - 1.5], [at, run - 0.2, top(1)], [at, -0.3, top(0)], shade(travertine, 0.9), MAT_STONE);
      g.panel(own, [a, -0.3, top(0)], [a, run - 0.2, top(1)], [b, run - 0.2, top(1)], [b, -0.3, top(0)], shade(travertine, 1.1), MAT_STONE);
      g.panel(own, [a, -0.3, foot - 1.5], [b, -0.3, foot - 1.5], [b, -0.3, top(0)], [a, -0.3, top(0)], travertine, MAT_STONE);
    }
  };
  down(68.4, 0, 1, 8.2, 3.2);
  down(-66, 0, -1, 5.8, 3.2);
  down(29.4, 65, 1, 7.2, 2.6);
  down(-27.2, 65, -1, 7, 2.6);

  // The round hall in the middle one, under a flat roof with a skylight.
  const top = 66.25 - BASE;
  g.prism(f, HALL, YARD - BASE - 1, top, shade(travertine, 0.9), MAT_STONE, paving, MAT_STONE);
  g.prism(f, HALL.map(([x, y]): Point => [1 + (x - 1) * 0.86, -51 + (y + 51) * 0.86]), top - 0.1, top + 0.4, travertine, MAT_STONE, shade(travertine, 0.7), MAT_STONE);
  g.cylinder(f, 1, -51, 3.4, 3.4, top + 0.3, 3.4, 3.4, top + 1.1, 24, travertine, MAT_STONE);
  g.dome(f, 1, -51, 3.3, 3.3, top + 1, 0.9, 4, 24, [0.62, 0.48, 0.3], MAT_EMISSIVE);

  // The courts among the halls lie open to the sky.
  COURTS.forEach(([x0, x1, y0, y1], i) => {
    const z = YARD - BASE;
    g.deck(f, rect(x0, x1, y0, y1), z, paving, MAT_STONE);
    g.prism(f, rect(x0 + 2.4, x1 - 2.4, y0 + 2.4, y1 - 2.4), z - 0.1, z + 0.35, shade(travertine, 0.9), MAT_STONE, grass, MAT_FOLIAGE);
    for (let k = 0; i && k < 2; k++) {
      const at: Point = [(x0 + x1) / 2, y0 + 4.4 + k * 5.6];
      tree(g, f, at, k + i * 7, 0.6 + 0.15 * noise(k, i), z + 0.3, 1);
    }
  });

  // Trees and low hedges line the streets.
  const planted: Point[] = [];
  for (let y = -88; y < 92; y += 10.4) if (Math.abs(y) > 8) for (const x of [-66.9, 66]) if (Math.abs(y - 38) > 5 && Math.abs(y + 28) > 5) planted.push([x, y + 2 * noise(y, x)]);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) planted.push([s * (29 + i * 9.6), 90 + noise(i, s + 2)]);
  for (let i = 0; i < 6; i++) planted.push([-46 + i * 17.6, -92.6 + noise(i, 8)]);
  planted.forEach((at, i) => tree(g, f, at, i, 0.72 + 0.3 * noise(i, 3), over(0.1)(...at)));
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) row(g, g.frame(...g.lngLatAt(f, s * (24 + i * 8), 86.2), 9.2), -3.8, 3.8, 0, over(0.1)(s * (24 + i * 8), 86.2), i * 3 + s, 0.62);
  for (const [x, y] of [[-52, 50], [-52, 78], [-31, 50], [52, 50], [52, 78], [33, 50], [-52, 24], [52, 24], [-52, -24], [52, -20], [18.5, 95.2], [-16.5, 95.2]]) {
    const z = over(0)(x, y);
    g.cylinder(f, x, y, 0.16, 0.16, z - 0.6, 0.13, 0.13, z + 5, 6, bronze, MAT_STEEL);
    g.dome(f, x, y, 0.32, 0.32, z + 4.9, 0.6, 2, 6, [0.95, 0.75, 0.45], MAT_EMISSIVE);
  }
}
