import type { Point } from "./catalog";
import { drape } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { palm, tree } from "./planting";

/**
 * Cupid's Span (Claes Oldenburg and Coosje van Bruggen, 2002) on its rise in
 * Rincon Park, under the Bay Bridge. A bow and arrow half sunk in the ground,
 * the feathers up and the string drawn. Known: 64 ft high, 143 ft 9 in long and
 * 17 ft deep, painted fiberglass over steel (University of Utah's record); its
 * place and bearing, the low wall, the palms, trees and lamps (OpenStreetMap).
 * Guessed: the curve of the bow, the arrow's lean, the exact paint.
 */
export const rinconPark: typeof LANDMARK_BUILDERS = [["Cupid's Span", span], ["Rincon Park", park]];

const palms: Point[] = [[-16.3, -40.4], [-27.1, -22.1], [-37.4, -2.9], [-48.1, 18.7], [-55.5, 40.7], [-63.7, -14.7], [-64.2, 63.4], [-73.9, 8.3], [-75.1, 85.1], [-83.1, 31.8], [-90, 55.1], [-96.6, 76.2], [12.5, -100.7], [31, -120.4], [49.5, -139.4], [60.4, -128.8], [78.8, -146.7]];
const trees: Point[] = [[-5.5, -24.5], [2.2, -27.8], [36.1, -60.6], [38.4, -68.8], [38.5, -63.8], [46.4, -50.2], [53.5, -59.6], [59.6, -57.2], [65.8, -58.6], [-60.3, 102.3], [-61.5, 100.5], [-63.3, 107.1]];
/** Along the water, through the park and by the tracks. */
const lamps: Point[] = [[-42.4, 87], [-30.9, 74.5], [-19.2, 62.5], [-8.1, 50.3], [2.4, 39.1], [14, 26.8], [25.4, 14.8], [36.8, 2.8], [48.6, -9.6], [57.8, -19.3], [66, -29.6], [72.6, -41.2], [79.3, -56.6], [85.6, -71.9], [92.4, -87.6], [98.8, -102.9], [105.3, -118.5], [58.8, -35.7], [41.5, -38.2], [30.5, -51.4], [-58.6, 89.5], [-51.1, 74.6], [-44.4, 58.3], [-38.5, 42.5], [-32.8, 26.6], [-26.8, 10.5], [-20.1, -5.4], [-12.6, -19.7], [-3.6, -34.9], [6.7, -49.3], [17.5, -62.4], [29.3, -75.5], [40.9, -87.2], [53.4, -100.4], [65.3, -112.5], [76.7, -124.7], [88.3, -136.6]];
/** The grass between the winding path and the promenade. */
const green: Point[] = [[-20.4, 52], [-20.6, 41], [-17.6, 24], [-13.9, 13], [-10.3, 5.5], [-5.6, -1.6], [0, -8.6], [5, -13.4], [11, -17.8], [18, -21.9], [26, -25.8], [34, -27.9], [37.9, -28], [39.6, -19.5], [39.3, -13], [36.6, -1.5], [-18, 56.3]];
const seat: Point[] = [[6.7, -36.8], [10.6, -36.4], [13.4, -36.5], [16.4, -37.1], [19.5, -37.9], [22.5, -39.4], [25.3, -41], [25.2, -41.6], [22.2, -40], [19.2, -38.7], [16.8, -38], [13.8, -37.5], [11.2, -37.5], [9, -37.7], [7, -38.1]];

const site = (g: GeoBuilder) => g.frame(-122.39, 37.7915, 0);
const gold: RGB = [0.74, 0.5, 0.2];
const red: RGB = [0.58, 0.1, 0.085];
const shaft: RGB = [0.66, 0.64, 0.6];

function span(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(site(g), -2.2, 2.9), 105);
  // Bow and arrow lie in one plane, which leans a little along its length.
  const lean = -0.105;
  const place = (x: number, z: number, y = 0): Vec3 => [x * Math.cos(lean) - z * Math.sin(lean), y, x * Math.sin(lean) + z * Math.cos(lean)];

  const limb = [[0, -2.7], [5, -2.4], [9.4, -1.1], [13.2, 1.3], [16.3, 4.6], [18.5, 8], [20.1, 10.1], [21.3, 10.9], [22, 10.8]];
  const thick = [1, 1, 0.95, 0.86, 0.72, 0.56, 0.45, 0.38, 0.3];
  for (const s of [-1, 1]) {
    const rings = limb.map(([x, z], i) => {
      const [a, b] = [limb[Math.max(0, i - 1)], limb[Math.min(limb.length - 1, i + 1)]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / long, nz = (b[0] - a[0]) / long;
      return Array.from({ length: 10 }, (_, k): Vec3 => {
        const turn = (k / 10) * Math.PI * 2, out = Math.cos(turn) * thick[i];
        return place(s * (x + nx * out), z + nz * out, Math.sin(turn) * thick[i] * 0.85);
      });
    });
    for (let i = 1; i < rings.length; i++)
      for (let k = 0; k < 10; k++) {
        const next = (k + 1) % 10;
        g.panel(f, rings[i - 1][k], rings[i - 1][next], rings[i][next], rings[i][k], gold, MAT_STONE);
      }
    const tip = rings[rings.length - 1];
    for (let k = 1; k < 9; k++) g.tri(f, tip[0], tip[k], tip[k + 1], gold, MAT_STONE);
    // The string runs from a groove near each tip up to the arrow's nock.
    const steel: RGB = [0.72, 0.73, 0.74];
    const world = ([x, y, z]: Vec3): Vec3 => [...g.lngLatAt(f, x, y), z];
    g.strutLngLat(world(place(s * 20.9, 11.1)), world(place(0, 18.7)), 0.13, steel, MAT_STEEL);
    g.lineLngLat(world(place(s * 20.9, 11.1)), world(place(0, 18.7)), steel, 0.8);
  }

  const rod = (z0: number, r0: number, z1: number, r1: number, color: RGB, cap = false) => {
    const at = (k: number, z: number, r: number) => place(Math.cos((k / 12) * Math.PI * 2) * r, z, Math.sin((k / 12) * Math.PI * 2) * r);
    for (let k = 0; k < 12; k++) {
      g.panel(f, at(k, z0, r0), at(k + 1, z0, r0), at(k + 1, z1, r1), at(k, z1, r1), color, MAT_STONE);
      if (cap) g.tri(f, place(0, z1), at(k, z1, r1), at(k + 1, z1, r1), color, MAT_STONE);
    }
  };
  rod(-1.5, 0.6, 17.4, 0.6, shaft);
  rod(17.4, 0.6, 17.7, 0.85, red);
  rod(17.7, 0.85, 18.5, 0.85, red, true);
  // Two horns hold the string between them.
  for (const s of [-1, 1]) {
    const horn = (z: number, w: number): Vec3[] => [place(-0.62, z, s * 0.28), place(0.62, z, s * 0.28), place(0.5 * w, z, s * (0.28 + 0.46 * w)), place(-0.5 * w, z, s * (0.28 + 0.46 * w))];
    const low = horn(18.5, 1), high = horn(19.55, 0.6);
    for (let k = 0; k < 4; k++) g.panel(f, low[k], low[(k + 1) % 4], high[(k + 1) % 4], high[k], red, MAT_STONE);
    g.panel(f, high[0], high[1], high[2], high[3], red, MAT_STONE);
  }

  // Three vanes; the record's depth of 17 ft gives their reach.
  const vane = [[0.5, 7.6], [1.5, 7.9], [2.6, 9.2], [3.3, 10.9], [3.45, 12.4], [3.45, 16.9], [0.5, 15.2]];
  for (const turn of [Math.PI / 2, (Math.PI * 7) / 6, (Math.PI * 11) / 6]) {
    const at = ([r, z]: number[], side: number) => place(Math.cos(turn) * r - Math.sin(turn) * side, z, Math.sin(turn) * r + Math.cos(turn) * side);
    for (const side of [-0.13, 0.13]) for (let k = 1; k < 6; k++) g.tri(f, at(vane[0], side), at(vane[k], side), at(vane[k + 1], side), red, MAT_STONE);
    for (let k = 0; k < 6; k++) g.panel(f, at(vane[k], -0.13), at(vane[k + 1], -0.13), at(vane[k + 1], 0.13), at(vane[k], 0.13), [0.5, 0.07, 0.06], MAT_STONE);
  }

  // It stands at the head of a lawn that falls away to the promenade, a little
  // above the ground in the elevation tiles.
  const height = (x: number, y: number) => -0.65 + (1.2 * Math.exp(-((x / 32) ** 2))) / (1 + Math.exp((-19 - y) / 4));
  const grass: RGB = [0.17, 0.27, 0.12];
  const [c, s] = [Math.cos((105 * Math.PI) / 180), Math.sin((105 * Math.PI) / 180)];
  const own = green.map(([x, y]): Point => [(x + 2.2) * c + (y - 2.9) * s, -(x + 2.2) * s + (y - 2.9) * c]);
  drape(g, f, own, height, grass, 5);
  own.forEach(([x0, y0], i) => {
    const [x1, y1] = own[(i + 1) % own.length], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5);
    const at = (k: number, down: number): Vec3 => {
      const [x, y] = [x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n];
      return [x, y, height(x, y) - down];
    };
    for (let k = 0; k < n; k++) g.panel(f, at(k, 1.2), at(k + 1, 1.2), at(k + 1, 0), at(k, 0), grass, MAT_FOLIAGE);
  });
}

function park(g: GeoBuilder) {
  const f = site(g);
  palms.forEach((at, i) => palm(g, f, at, i, 0, 0.95));
  trees.forEach((at, i) => tree(g, f, at, i, 0.66));
  g.prism(f, seat, -1, 0.65, [0.5, 0.48, 0.45], MAT_STONE, [0.56, 0.54, 0.5], MAT_STONE);
  for (const [x, y] of lamps) {
    g.cylinder(f, x, y, 0.1, 0.1, -1.5, 0.07, 0.07, 5.2, 3, [0.24, 0.25, 0.26], MAT_STEEL);
    g.box(f, x, y, 0.6, 0.6, 5.2, 5.4, [1, 0.82, 0.58], MAT_EMISSIVE, [0.24, 0.25, 0.26], MAT_STEEL);
  }
}
