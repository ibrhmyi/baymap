import type { Point } from "./catalog";
import { drape } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_CONCRETE, MAT_EMISSIVE, MAT_FOLIAGE, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * Bayfront Park, between Chase Center and the bay, opened in October 2024.
 * Surfacedesign made its shade pavilions, benches and a slim cantilevered deck
 * from steel beams of the old Bay Bridge (Dezeen, SFist). Known: the pair of
 * pavilions with picnic tables on the 16th Street plaza, the wooden boardwalk
 * with seats in it, the ball court and the rock along the shore; the lawns,
 * beds, paths, low steel walls, seating areas and every tree here and round the
 * arena are where OpenStreetMap maps them. Guessed: the pavilions' form, where
 * the deck is, the lamps and the size of the trees. The north lawn swells over
 * a 4 m mound in the elevation tiles, which may be older than the park.
 */
export const bayfrontPark: typeof LANDMARK_BUILDERS = [["Bayfront Park", park], ["Thrive City trees", grove]];

const lawns: Point[][] = [
  [[131.5, -36.4], [136.4, -40.1], [139.9, -41.6], [143, -42.2], [149.7, -41.7], [152.8, -40.5], [155.1, -39.4], [157.8, -35], [159.8, -30.4], [161.2, -24.8], [158.6, -18.9], [157.9, -2.6], [158.6, -0.6], [139.2, 42.4], [131.8, 34.1], [130.2, 29.9], [130.4, 25.4], [132.9, 16.3], [133.5, 7.5], [132.2, -0.3], [128.7, -9.8], [127.5, -19.2], [129.2, -28.5], [132.2, -35.3]],
  [[129, 70.9], [131.8, 77.2], [133.2, 82.6], [134, 90.7], [133, 99], [131.3, 104.3], [127.9, 111.3], [126.1, 118.7], [125.5, 130.4], [133.7, 138.6], [139.6, 140.1], [149.1, 138.9], [155.2, 135.4], [160.7, 133], [171.2, 132.5], [181.4, 135], [194.9, 90.8], [188.6, 67.9], [187, 70.5], [186.1, 78.5], [188.5, 90.5], [188, 95.1], [186.2, 98.9], [183.8, 101.7], [181, 103.6], [178.2, 104.1], [177.2, 103.6], [176.5, 102.6], [176, 93.3], [174, 86.5], [170.3, 78.8], [166.4, 67.7], [166.9, 62.9], [168.1, 60.3], [165.1, 55.2], [153.8, 41.4], [152.4, 38.8], [151.1, 35.9], [150.1, 31.1], [150, 24.6]],
  [[168.7, 58.3], [163.8, 50.9], [154.8, 40], [152.6, 35], [151.7, 31.5], [151.4, 28.4], [152.3, 22], [154.6, 16.5], [158.2, 13], [160.4, 11.8], [163, 11.3], [165.1, 11.1], [167.8, 11.7], [172.2, 14], [175, 22.2], [170, 24], [164.4, 23.6], [163, 24.2], [162.4, 25.2], [162.6, 27.4], [168.7, 37.6], [169.2, 39.4], [168.1, 50.2], [169, 55.7]],
];
const bed: Point[] = [[125.8, 65.6], [127.4, 68.3], [139.2, 42.4], [131.8, 34.1], [130.2, 29.9], [130.4, 25.4], [132.9, 16.3], [133.5, 7.5], [132.2, -0.3], [128.7, -9.8], [127.5, -19.2], [129.2, -28.5], [132.2, -35.3], [131.5, -36.4], [126.8, -29.6], [125.4, -25.5]];
const court: Point[] = [[144, 150.8], [141.6, 155.4], [139.8, 162.6], [140.2, 168.9], [141.9, 177.6], [139.8, 180], [137.2, 181.5], [133.6, 181.2], [127.6, 177.7], [126.2, 185.8], [172.1, 185.1], [172.3, 134.4], [166.4, 134.5], [160.3, 135.8], [151.4, 140.6], [146.2, 142.2], [147.1, 143.7], [146.8, 146.7]];
const boardwalks: Point[][] = [
  [[175, 5.1], [174.7, 15.1], [182.1, 37.8], [197.5, 90.9], [182.4, 138.6]],
  [[151.7, 18.1], [156.3, 13.2], [160.4, 10.9], [164.6, 10.4], [172.4, 12.9]],
];
/** From the street round to the water: the last five corners face the bay. */
const outline: Point[] = [[126.2, 185.8], [120.4, 181], [120.4, -133], [135.6, -139.5], [176.6, -72.3], [181.9, -12.1], [216.7, 80.6], [187.6, 184.3]];
const trees: Point[] = [
  [-211.6, 121.9], [-211.4, 116.2], [-211.3, 101.9], [-205.5, 116], [-205.4, 122], [-199.4, 121.7], [-199.2, 140.5],
  [-199.1, 115.8], [-198.8, 152.3], [-198.8, 157.3], [-198.5, 146.3], [-198, 162.5], [-193.7, 116.2], [-193.5, 122],
  [-188.3, 116.3], [-187.9, 121.8], [-181, 116.3], [-181, 121.7], [-175.2, 115.8], [-175.1, 121.8], [-170.6, 144.7],
  [-143.5, 68.5], [-143.4, 78.8], [-143.2, -3.6], [-143.2, 2.4], [-143.2, 47.5], [-143.2, 61.6], [-143.1, 30.6],
  [-143, -10.3], [-143, 40], [-142.9, -47.1], [-142.9, -37], [-142.6, -58.8], [-142.2, -68.4], [-45, 110.6],
  [-44.7, -82], [-38.7, 110.4], [-34.9, -84], [-31.5, 110.2], [-26, -84], [-16, -83.4], [-7.3, -83.2],
  [2.8, -81.4], [12.2, -81.8], [20.7, -82.4], [28.4, -81.7], [36.9, -81.9], [45.4, -82.3], [64.3, -82.2],
  [95.4, -15.4], [95.5, -5.1], [96.2, 16.2], [96.3, 29], [96.4, 5.4], [96.4, 37.7], [96.4, 59.1],
  [96.4, 80.8], [96.4, 90.7], [96.5, 47.9], [96.6, 69.7], [167.6, 210.8], [167.8, 231.9], [167.9, 220.1],
  [168.1, 195], [168.2, 225.8], [168.3, 187.7], [168.4, 198.9], [168.8, 206.1], [169.2, 192.1], [169.2, 223.5],
  [169.5, 214], [176.8, 173.9],
];

const paving: RGB = [0.4, 0.39, 0.37];
const grass: RGB = [0.17, 0.27, 0.12];
const reeds: RGB = [0.27, 0.29, 0.16];
const wood: RGB = [0.42, 0.33, 0.24];
const beam: RGB = [0.43, 0.41, 0.39];
const lamp: RGB = [1, 0.82, 0.58];
const FLOOR = 0.75;

const frame = (g: GeoBuilder) => g.frame(-122.38742, 37.76789, 4.5);
const hash = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

function grove(g: GeoBuilder) {
  const f = frame(g);
  // The arena's plaza is a metre higher than the streets.
  trees.forEach((at, i) => tree(g, f, at, i, 0.72, at[0] > 94 && at[0] < 99 && at[1] < 92 ? 0.8 : 0));
}

/** The frame of a line from a to b, its middle at 0 and x along it. */
function along(g: GeoBuilder, f: LocalFrame, a: Point, b: Point) {
  const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  return { f: g.frame(...g.lngLatAt(f, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), 4.5 + turn), length: Math.hypot(b[0] - a[0], b[1] - a[1]) };
}

function park(g: GeoBuilder) {
  const f = frame(g);
  g.prism(f, outline, -3, FLOOR, [0.36, 0.35, 0.33], MAT_CONCRETE, paving, MAT_PAVING);
  lawns.forEach((lawn, i) => {
    if (i !== 1) g.prism(f, lawn, 0, FLOOR + 0.3, [0.3, 0.29, 0.27], MAT_STONE, grass, MAT_FOLIAGE);
  });
  knoll(g, f);
  g.flatPoly(f, bed, FLOOR + 0.18, [0.16, 0.17, 0.1], MAT_FOLIAGE);
  g.prism(f, court, 0, FLOOR + 0.17, [0.3, 0.29, 0.27], MAT_STONE, [0.2, 0.21, 0.23], MAT_STONE);
  planting(g, f);
  shore(g, f);
  hoops(g, f);

  for (const line of boardwalks)
    for (let i = 1; i < line.length; i++) {
      const { f: b, length } = along(g, f, line[i - 1], line[i]);
      const planks = Math.round(length / 2.4), top = FLOOR + 0.48 + (i % 2) * 0.16;
      for (let p = 0; p < planks; p++) g.box(b, (p + 0.5) * (length / planks) - length / 2, 0, length / planks - 0.2, 3.4, top - 0.3, top, wood, MAT_STONE);
      // Seats face the water along the longer runs.
      if (length > 20) for (let p = 2; p < planks - 1; p += 5) g.box(b, (p + 0.5) * (length / planks) - length / 2, 1.05, 3.6, 0.7, top - 0.1, top + 0.44, wood, MAT_STONE, [0.5, 0.4, 0.3]);
    }

  // Bridge beams lie along the paths as low walls to sit on.
  for (const [a, b] of [[[179.9, 86.1], [180.6, 45.2]], [[175.6, 70.2], [176.3, 29.3]], [[185.3, 97.2], [184.1, 59.9]]] as [Point, Point][]) {
    const { f: w, length } = along(g, f, a, b);
    g.box(w, 0, 0, length, 0.2, FLOOR, FLOOR + 0.5, [0.34, 0.32, 0.3], MAT_STEEL);
    g.box(w, 0, 0, length + 0.4, 0.56, FLOOR + 0.52, FLOOR + 0.72, beam, MAT_STEEL);
  }
  pavilion(g, g.frame(...g.lngLatAt(f, 133, -64.6), 4.5));
  pavilion(g, g.frame(...g.lngLatAt(f, 133, -53.4), 4.5));
  for (const y of [84.5, 90, 95.5]) table(g, g.frame(...g.lngLatAt(f, 126.6, y), 94.5), rise(126.6, y));
  lookout(g, f);
  for (let y = -124; y < 180; y += 27.5) light(g, f, 124.2, y);
  for (const [x, y] of [[143, 36.5], [163, -9], [147.5, 26.5], [156, -31]]) light(g, f, x, y);
}

/** How far the ground at x, y stands above the rest of the park. */
function rise(x: number, y: number) {
  const r = ((x - 138) / 19) ** 2 + ((y - 106) / 28) ** 2;
  return 3.8 * Math.exp(-r * r);
}

/** The north lawn and the walk west of it, bent over the mound. */
function knoll(g: GeoBuilder, f: LocalFrame) {
  const lift = ([x, y]: Point, z: number): [number, number, number] => [x, y, FLOOR + z + rise(x, y)];
  const lawn = lawns[1];
  drape(g, f, lawn, (x, y) => FLOOR + 0.3 + rise(x, y), grass);
  lawn.forEach((a, i) => {
    const b = lawn[(i + 1) % lawn.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
    for (let k = 0; k < n; k++) {
      const [p, q] = [k, k + 1].map((s): Point => [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n]);
      g.panel(f, lift(p, -0.4), lift(q, -0.4), lift(q, 0.3), lift(p, 0.3), [0.3, 0.29, 0.27], MAT_STONE);
    }
  });
  const west = 120.4;
  for (let y = 66; y < 146; y += 4) {
    for (let x = west; x < 144; x += 4) {
      const [p, q, r, s] = ([[x, y], [x + 4, y], [x + 4, y + 4], [x, y + 4]] as Point[]).map((c) => lift(c, 0.04));
      g.tri(f, p, q, r, paving, MAT_PAVING);
      g.tri(f, p, r, s, paving, MAT_PAVING);
    }
    g.panel(f, [west, y + 4, FLOOR], [west, y, FLOOR], lift([west, y], 0.04), lift([west, y + 4], 0.04), [0.36, 0.35, 0.33], MAT_CONCRETE);
  }
}

function light(g: GeoBuilder, f: LocalFrame, x: number, y: number, up = rise(x, y)) {
  g.cylinder(f, x, y, 0.11, 0.11, FLOOR + up, 0.07, 0.07, FLOOR + up + 5, 3, [0.24, 0.25, 0.26], MAT_STEEL);
  g.box(f, x, y, 0.9, 0.3, FLOOR + up + 5, FLOOR + up + 5.16, lamp, MAT_EMISSIVE, [0.24, 0.25, 0.26], MAT_STEEL);
}

function table(g: GeoBuilder, f: LocalFrame, up = 0) {
  g.box(f, 0, 0, 2.2, 0.8, FLOOR + up + 0.62, FLOOR + up + 0.78, wood, MAT_STONE);
  g.box(f, 0, 0, 1.5, 0.3, FLOOR + up, FLOOR + up + 0.6, beam, MAT_STEEL);
  for (const s of [-1, 1]) g.box(f, 0, s * 0.78, 2.2, 0.32, FLOOR + up + 0.2, FLOOR + up + 0.46, wood, MAT_STONE);
}

/** Beams stand on end as posts and lie across them; slats give the shade. */
function pavilion(g: GeoBuilder, f: LocalFrame) {
  const high = FLOOR + 3.7, web: RGB = [0.36, 0.34, 0.32];
  for (const x of [-3.6, 3.6])
    for (const y of [-2.7, 2.7]) {
      for (const s of [-1, 1]) {
        g.box(f, x + s * 0.24, y, 0.16, 0.5, FLOOR - 0.2, high - 0.17, beam, MAT_STEEL);
        g.panel(f, [x - 0.16, y + s * 0.08, FLOOR], [x + 0.16, y + s * 0.08, FLOOR], [x + 0.16, y + s * 0.08, high - 0.17], [x - 0.16, y + s * 0.08, high - 0.17], web, MAT_STEEL);
      }
    }
  for (const y of [-2.7, 2.7]) {
    g.box(f, 0, y, 11.2, 0.5, high, high + 0.16, beam, MAT_STEEL);
    for (const s of [-1, 1]) g.panel(f, [-5.6, y + s * 0.08, high + 0.16], [5.6, y + s * 0.08, high + 0.16], [5.6, y + s * 0.08, high + 0.56], [-5.6, y + s * 0.08, high + 0.56], web, MAT_STEEL);
    g.box(f, 0, y, 11.2, 0.5, high + 0.56, high + 0.72, beam, MAT_STEEL);
  }
  for (let x = -5.4; x <= 5.41; x += 0.6) g.box(f, x, 0, 0.16, 8.2, high + 0.88, high + 1.14, beam, MAT_STEEL);
  g.box(f, 0, 0, 6.2, 0.18, high - 0.02, high + 0.14, lamp, MAT_EMISSIVE, beam, MAT_STEEL);
  for (const x of [-1.9, 1.9]) table(g, g.frame(...g.lngLatAt(f, x, 0), 94.5));
}

/** The slim deck reaches out over the rock where the long path meets the bay. */
function lookout(g: GeoBuilder, f: LocalFrame) {
  const { f: d } = along(g, f, [168.4, -18.7], [184.5, -53.8]);
  const [from, to] = [-3, 19];
  g.box(d, (from + to) / 2, 0, to - from, 2.8, FLOOR + 0.24, FLOOR + 0.42, [0.5, 0.48, 0.45], MAT_STEEL);
  for (const s of [-1, 1]) {
    g.box(d, (from + to) / 2, s * 0.95, to - from - 0.6, 0.3, FLOOR - 0.36, FLOOR + 0.22, beam, MAT_STEEL);
    for (const z of [0.95, 1.35]) g.panel(d, [from + 3, s * 1.3, FLOOR + z], [to, s * 1.3, FLOOR + z], [to, s * 1.3, FLOOR + z + 0.1], [from + 3, s * 1.3, FLOOR + z + 0.1], beam, MAT_STEEL);
    for (let x = from + 3; x <= to; x += 2) g.cylinder(d, x, s * 1.3, 0.06, 0.06, FLOOR + 0.4, 0.06, 0.06, FLOOR + 1.5, 3, beam, MAT_STEEL);
  }
  g.panel(d, [to, -1.3, FLOOR + 1.35], [to, 1.3, FLOOR + 1.35], [to, 1.3, FLOOR + 1.47], [to, -1.3, FLOOR + 1.47], beam, MAT_STEEL);
}

/** Tufts of native grasses fill the bed along the promenade. */
function planting(g: GeoBuilder, f: LocalFrame) {
  for (let i = 0; i < 210; i++) {
    const y = -33 + 98 * hash(i + 1), west = 126.3, east = 131 + 2 * Math.sin(y / 9);
    const x = west + (east - west) * hash(i * 7 + 3), r = 0.55 + 0.45 * hash(i * 3);
    if (y > 45 && x > 131) continue;
    g.dome(f, x, y, r, r, FLOOR + 0.1, 0.7 + 0.8 * hash(i * 5), 2, 5, [reeds[0] * (0.8 + 0.4 * hash(i)), reeds[1], reeds[2]], MAT_FOLIAGE);
  }
}

/** Rock against the waves, from the park's edge down into the bay. */
function shore(g: GeoBuilder, f: LocalFrame) {
  const rock: RGB = [0.21, 0.21, 0.2];
  const edge = outline.slice(3);
  for (let i = 1; i < edge.length; i++) {
    const { f: e, length } = along(g, f, edge[i - 1], edge[i]);
    g.panel(e, [-length / 2, 0, FLOOR - 0.25], [length / 2, 0, FLOOR - 0.25], [length / 2 + 3, -7.5, -4], [-length / 2 - 3, -7.5, -4], rock, MAT_STONE);
    for (let x = -length / 2 + 1; x < length / 2; x += 0.62) {
      const n = hash(x * 3 + i), y = -0.5 - 6.2 * n, r = 0.75 + 0.85 * hash(x + 9);
      const color: RGB = [rock[0] + 0.1 * n, rock[1] + 0.1 * n, rock[2] + 0.09 * n];
      // A boulder is a rough five-sided heap, no two alike.
      const at = (k: number): [number, number, number] => {
        const a = (k % 5) * 1.2566 + n * 6, far = r * (0.75 + 0.5 * hash(x * 7 + (k % 5)));
        return [...local(edge[i - 1], edge[i], length, x + Math.cos(a) * far, y + Math.sin(a) * far), FLOOR - 0.9 + y * 0.58 + 0.5 * hash(x + k % 5)];
      };
      const top: [number, number, number] = [...local(edge[i - 1], edge[i], length, x + 0.4 * n, y), FLOOR - 0.5 + y * 0.58 + r * 0.8];
      for (let k = 0; k < 5; k++) g.tri(f, at(k), at(k + 1), top, color, MAT_STONE);
    }
  }
}

function local(a: Point, b: Point, length: number, x: number, y: number): Point {
  const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  return [(a[0] + b[0]) / 2 + ux * x - uy * y, (a[1] + b[1]) / 2 + uy * x + ux * y];
}

function hoops(g: GeoBuilder, f: LocalFrame) {
  const [cx, cy, z] = [159, 162.5, FLOOR + 0.17], line: RGB = [0.68, 0.68, 0.66];
  const mark = (x: number, y: number, w: number, d: number) => g.flatPoly(f, [[cx + x - w / 2, cy + y - d / 2], [cx + x + w / 2, cy + y - d / 2], [cx + x + w / 2, cy + y + d / 2], [cx + x - w / 2, cy + y + d / 2]], z + 0.16, line, MAT_STONE);
  for (const s of [-1, 1]) {
    mark(s * 7.1, 0, 0.12, 26);
    mark(0, s * 12.94, 14.08, 0.12);
    mark(0, s * 7.6, 4.6, 0.12);
    for (const x of [-2.36, 2.36]) mark(x, s * 10.2, 0.12, 5.3);
    g.cylinder(f, cx, cy + s * 13.9, 0.13, 0.13, z, 0.13, 0.13, z + 3.6, 6, beam, MAT_STEEL);
    g.box(f, cx, cy + s * 13.1, 0.2, 1.5, z + 3.2, z + 3.4, beam, MAT_STEEL);
    g.box(f, cx, cy + s * 12.3, 1.8, 0.16, z + 2.9, z + 4, [0.75, 0.77, 0.78]);
    g.cylinder(f, cx, cy + s * 11.85, 0.24, 0.24, z + 3.0, 0.24, 0.24, z + 3.12, 8, [0.8, 0.3, 0.1], MAT_STEEL);
  }
  mark(0, 0, 13.9, 0.12);
}
