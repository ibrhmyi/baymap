import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { band, facade, grow, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { row, tree } from "./planting";

/**
 * The close round Grace Cathedral and the park in front of it. From
 * OpenStreetMap: the outlines of the Cathedral School for Boys with its four
 * courts on the roof, of the long hall beside it and of the Diocesan House, the
 * courtyard's fountain, the place of the outdoor labyrinth and Huntington
 * Park's paths, lawns, hedges, fountain and some trees. The halls are about as
 * high as the city's survey has them. The labyrinth is known to be of terrazzo
 * after the one at Chartres; here it is only its rings. Guessed: every window,
 * door and moulding of the halls, the planting and the lamps.
 */
export const graceClose: typeof LANDMARK_BUILDERS = [["Cathedral close", close], ["Huntington Park", park]];

const wall: RGB = [0.5, 0.48, 0.44], roof: RGB = [0.27, 0.265, 0.26], paving: RGB = [0.36, 0.345, 0.32], grass: RGB = [0.12, 0.205, 0.09], glow: RGB = [0.78, 0.56, 0.35], pane: RGB = [0.09, 0.1, 0.13], bronze: RGB = [0.16, 0.18, 0.16];
const glazing = { color: wall, deep: 0.4, lit: 0.45, lamp: glow, glass: pane };

// Heights in metres above the sea, less the ground each part is lifted to.
const HALLS = 94.2, PARK = 90;
const rect = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const school: Point[] = [[-95.6, 33.6], [-53.2, 33.6], [-53.2, 44.4], [-58.6, 44.4], [-58.6, 49.4], [-54, 49.4], [-54, 59.8], [-95.6, 59.8]];
const diocesan: Point[] = [[20.8, 33], [28.3, 33], [28.3, 37.9], [29.8, 37.9], [29.6, 56.1], [18, 56.1], [18.1, 37.9], [20.8, 37.9]];

const slope = rolling(-100, -28, 8, [
  [95.3, 95.4, 95.1, 94.5, 93.8, 93.5, 93.3, 92.9, 92.4, 92.1, 91.5, 90.9, 90.5, 90.3, 89.9, 89.5, 88.5],
  [96, 96, 95.7, 94.9, 94.4, 93.5, 92.4, 92, 91.8, 91.1, 90.8, 91.2, 91.4, 91.8, 91.6, 90.7, 88.9],
  [97, 97.1, 96.1, 95, 94.5, 93.4, 91.4, 91.1, 91, 90.1, 89.9, 91.3, 92.9, 93.4, 92.7, 91.4, 89.5],
]);

function close(g: GeoBuilder) {
  const f = g.frame(-122.413, 37.7919, 9), up = (z: number) => z - HALLS;
  // The school: three storeys over the hill, with courts behind a fence on top.
  facade(g, f, school, [up(93), up(100.4)], 4.2, 2, { ...glazing, wide: 0.5, tall: 0.55, lit: 0.3 });
  facade(g, f, school, [up(100.4), up(108.6)], 4.2, 2, { ...glazing, wide: 0.62, tall: 0.62 });
  band(g, f, school, 0.25, up(100.2), up(100.65), shade(wall, 1.12));
  g.flatPoly(f, school, up(108.5), roof, MAT_STONE);
  parapet(g, f, school, up(108.6), 0.8);
  for (let i = 0; i < 3; i++) court(g, f, -86.9 + i * 10.2, 45.4, up(108.7));
  fence(g, f, rect(-92.6, -61, 35.6, 55.2), up(108.5), 3.4);

  // The long hall: arches to the courtyard, tall windows above, a lead roof.
  const hall = rect(-52.6, 7.6, 43.6, 55.9);
  facade(g, f, hall, [up(91), up(98.6)], 4.3, 1, { ...glazing, arch: true, wide: 0.6, tall: 0.62, deep: 0.7, lit: 0.6 });
  facade(g, f, hall, [up(98.6), up(103.4)], 4.3, 1, { ...glazing, arch: true, wide: 0.4, tall: 0.66 });
  band(g, f, hall, 0.25, up(98.45), up(98.85), shade(wall, 1.12));
  band(g, f, hall, 0.35, up(103.4), up(104), shade(wall, 1.12));
  gable(g, f, [-52.9, 7.9], [43.3, 56.2], up(104), 2.9);
  // A wing joins it to the back of the cathedral, a low one to the Diocesan House.
  const wing = rect(-52.4, -41.2, 33.2, 43), link = rect(8.1, 17.8, 44, 55);
  facade(g, f, wing, [up(91), up(101.8)], 3.8, 2, { ...glazing, arch: true, wide: 0.44, tall: 0.62 });
  facade(g, f, link, [up(88), up(99.4)], 3.4, 2, { ...glazing, arch: true, wide: 0.5, tall: 0.6 });
  for (const [ring, z] of [[wing, 101.8], [link, 99.4]] as [Point[], number][]) { g.flatPoly(f, ring, up(z - 0.1), roof, MAT_STONE); parapet(g, f, ring, up(z), 0.7); }
  facade(g, f, diocesan, [up(87), up(95.4)], 3.3, 2, { ...glazing, wide: 0.42, tall: 0.56 });
  facade(g, f, diocesan, [up(95.4), up(102.2)], 3.3, 2, { ...glazing, wide: 0.42, tall: 0.62 });
  band(g, f, diocesan, 0.25, up(95.2), up(95.6), shade(wall, 1.12));
  band(g, f, diocesan, 0.35, up(102.2), up(102.8), shade(wall, 1.12));
  gable(g, f, [38.2, 55.8], [18.3, 29.4], up(102.8), 2.6, true);

  // The terrace with the labyrinth, level with the cathedral's doors.
  const deck: Point[] = [[4.6, 12.6], [18.8, 12.6], [18.8, 14.3], [28.9, 14.3], [28.9, 32.4], [8.8, 32.4], [8.8, 18.9], [4.6, 18.9]], top = up(95.28);
  g.prism(f, deck, up(87), top, shade(wall, 0.92), MAT_STONE, paving, MAT_STONE);
  for (const [x0, x1, y0, y1] of [[28.2, 28.7, 14.6, 32.2], [19.4, 28, 14.5, 14.95]]) g.prism(f, rect(x0, x1, y0, y1), top - 0.3, top + 1.05, shade(wall, 1.05), MAT_STONE, shade(wall, 1.15), MAT_STONE);
  labyrinth(g, f, 17.7, 22.7, top + 0.16);
  for (const [x, y] of [[26.4, 17], [26.4, 29.6], [11, 29.8]]) { planter(g, f, x, y, top); tree(g, f, [x, y], x + y, 0.5, top + 0.6, 0.5); }

  // The courtyard behind it, two steps lower.
  const yard = up(94.95), pale = shade(paving, 0.9);
  g.prism(f, [[-40.9, 17.2], [8.5, 17.2], [8.5, 43.4], [-40.9, 43.4]], up(90), yard, shade(wall, 0.8), MAT_STONE, pale, MAT_STONE);
  for (const [x0, x1, y0, y1] of [[-38, -22.5, 20.5, 29.4], [-38, -22.5, 33.6, 40.4], [-18.5, -12.4, 20.5, 40.4], [-4.8, 5.6, 21.5, 29.4], [-4.8, 5.6, 33.6, 40.4]]) {
    g.prism(f, rect(x0, x1, y0, y1), yard - 0.3, yard + 0.28, shade(wall, 0.95), MAT_STONE, grass, MAT_FOLIAGE);
    row(g, g.frame(...g.lngLatAt(f, 0, y0 + 0.8), 9), x0 + 0.6, x1 - 0.6, 0, yard + 0.25, x0, 0.55);
  }
  [[-35, 24], [-28, 26], [-34, 37], [-26, 37], [-15.5, 25], [-15.5, 36.5], [-2, 25.5], [3, 37], [-1.5, 37.5]].forEach(([x, y], i) => tree(g, f, [x, y], i + 20, 0.62 + 0.2 * noise(i, 1), yard + 0.2, 0.5));
  basin(g, f, -8.9, 32, yard, 2.2);
  for (const [x, y] of [[-20.5, 31.5], [-10, 24], [-10, 40], [7, 31.5], [24, 20.5], [10.4, 21]]) lamp(g, f, x, y, x > 7.5 ? top : yard);

  // A sloping lawn along California Street.
  const rise = (metres: number) => (x: number, y: number) => up(slope(x, y)) + metres;
  drape(g, f, rect(-49.5, -13, -23.6, -13.2), rise(0.4), grass, 5);
  for (let i = 0; i < 6; i++) tree(g, f, [-46 + i * 6.2, -20.4], i, 0.72 + 0.2 * noise(i, 4), rise(0.4)(-46 + i * 6.2, -20.4));
}

function parapet(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number, high: number) {
  const inner = grow(ring, -0.35);
  ring.forEach((a, i) => {
    const k = (i + 1) % ring.length, [b, c, d] = [ring[k], inner[i], inner[k]];
    g.panel(f, [...a, z], [...b, z], [...b, z + high], [...a, z + high], shade(wall, 1.06), MAT_STONE);
    g.panel(f, [...d, z], [...c, z], [...c, z + high], [...d, z + high], shade(wall, 0.85), MAT_STONE);
    g.panel(f, [...a, z + high], [...b, z + high], [...d, z + high], [...c, z + high], shade(wall, 1.15), MAT_STONE);
  });
}

/** A pitched roof along x, or along y when it is turned. */
function gable(g: GeoBuilder, f: LocalFrame, [a, b]: Point, [c, d]: Point, z: number, rise: number, turned = false) {
  const at = (u: number, v: number, w: number): [number, number, number] => (turned ? [v, u, w] : [u, v, w]), mid = (c + d) / 2, lead: RGB = [0.24, 0.28, 0.275];
  g.panel(f, at(a, c, z), at(b, c, z), at(b, mid, z + rise), at(a, mid, z + rise), shade(lead, 0.95), MAT_STONE);
  g.panel(f, at(a, d, z), at(b, d, z), at(b, mid, z + rise), at(a, mid, z + rise), shade(lead, 1.08), MAT_STONE);
  for (const u of [a, b]) g.tri(f, at(u, c, z), at(u, d, z), at(u, mid, z + rise), wall, MAT_STONE);
}

/** A basketball court with its lines and two hoops. */
function court(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number) {
  g.deck(f, rect(x - 4.8, x + 4.8, y - 9, y + 9), z, [0.13, 0.22, 0.2], MAT_STONE);
  const line = (x0: number, x1: number, y0: number, y1: number) => g.deck(f, rect(x + x0, x + x1, y + y0, y + y1), z + 0.16, [0.55, 0.55, 0.5], MAT_STONE);
  line(-4.4, 4.4, -0.1, 0.1);
  for (const s of [-1, 1]) {
    line(s * 4.4 - 0.1, s * 4.4 + 0.1, -8.6, 8.6);
    line(-4.2, 4.2, s * 8.5 - 0.1, s * 8.5 + 0.1);
    line(-1.8, 1.8, s * 4.4 - 0.1, s * 4.4 + 0.1);
    g.cylinder(f, x, y + s * 8.9, 0.14, 0.14, z - 0.1, 0.14, 0.14, z + 3, 5, bronze, MAT_STEEL);
    g.box(f, x, y + s * 8.6, 1.7, 0.24, z + 2.5, z + 3.5, [0.6, 0.6, 0.57], MAT_STONE);
  }
}

function fence(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number, high: number) {
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.2);
    for (let k = 0; k < n; k++) g.cylinder(f, a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 0.13, 0.13, z, 0.13, 0.13, z + high, 5, bronze, MAT_STEEL);
    for (const t of [1.2, high - 0.2]) g.panel(f, [...a, z + t], [...b, z + t], [...b, z + t + 0.18], [...a, z + t + 0.18], bronze, MAT_STEEL);
  });
}

/** Rings of dark and pale terrazzo about a rose of six petals. */
function labyrinth(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number) {
  const n = 48, dark: RGB = [0.2, 0.19, 0.185], pale: RGB = [0.5, 0.48, 0.43], at = (k: number, r: number): [number, number, number] => [x + r * Math.cos((k * 2 * Math.PI) / n), y + r * Math.sin((k * 2 * Math.PI) / n), z];
  for (let i = 0; i < 23; i++) for (let k = 0; k < n; k++) {
    const [r0, r1] = [1.3 + i * 0.2, 1.5 + i * 0.2], gap = i % 2 && [0, 12, 24, 36].some((q) => (k + (i % 4)) % n === q);
    g.panel(f, at(k, r0), at(k, r1), at(k + 1, r1), at(k + 1, r0), i % 2 && !gap ? dark : pale, MAT_STONE);
  }
  for (let k = 0; k < n; k++) g.tri(f, [x, y, z], at(k, 1.3), at(k + 1, 1.3), Math.floor(k / 4) % 2 ? pale : shade(dark, 1.6), MAT_STONE);
}

function planter(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number) {
  g.box(f, x, y, 2, 2, z - 0.1, z + 0.7, shade(wall, 0.95), MAT_STONE, [0.13, 0.11, 0.09], MAT_STONE);
}

function lamp(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number) {
  g.cylinder(f, x, y, 0.14, 0.14, z - 0.4, 0.13, 0.13, z + 3.3, 6, bronze, MAT_STEEL);
  g.dome(f, x, y, 0.28, 0.28, z + 3.2, 0.56, 2, 6, [0.95, 0.75, 0.45], MAT_EMISSIVE);
}

/** A round stone basin with a bowl on a stem. */
function basin(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, r: number) {
  const n = 28, at = (k: number, q: number): Point => [x + q * Math.cos((k * 2 * Math.PI) / n), y + q * Math.sin((k * 2 * Math.PI) / n)], stone = shade(wall, 1.05);
  for (let k = 0; k < n; k++) {
    g.panel(f, [...at(k, r), z - 1], [...at(k + 1, r), z - 1], [...at(k + 1, r), z + 0.6], [...at(k, r), z + 0.6], stone, MAT_STONE);
    g.panel(f, [...at(k, r - 0.35), z], [...at(k + 1, r - 0.35), z], [...at(k + 1, r - 0.35), z + 0.6], [...at(k, r - 0.35), z + 0.6], shade(stone, 0.75), MAT_STONE);
    g.panel(f, [...at(k, r - 0.35), z + 0.6], [...at(k, r), z + 0.6], [...at(k + 1, r), z + 0.6], [...at(k + 1, r - 0.35), z + 0.6], shade(stone, 1.12), MAT_STONE);
  }
  g.deck(f, Array.from({ length: n }, (_, k) => at(k, r - 0.35)), z + 0.4, [0.1, 0.17, 0.19], MAT_WATER);
  const s = r / 2.4;
  g.cylinder(f, x, y, 0.45 * s, 0.45 * s, z, 0.28 * s, 0.28 * s, z + 1.7 * s, 10, bronze, MAT_STEEL);
  g.cylinder(f, x, y, 0.3 * s, 0.3 * s, z + 1.65 * s, 1.15 * s, 1.15 * s, z + 2.05 * s, 16, bronze, MAT_STEEL, [0.1, 0.17, 0.19], MAT_WATER);
  g.cylinder(f, x, y, 0.13, 0.13, z + 2 * s, 0.05, 0.05, z + 3 * s, 5, [0.5, 0.56, 0.58], MAT_WATER);
}

// Huntington Park, across Taylor Street.
const land = rolling(50, -25, 8, [
  [89, 89.5, 89.1, 89.1, 89.4, 89.2, 89, 88.2],
  [89.6, 90.7, 90.5, 90.5, 90.5, 90.7, 90.5, 88.7],
  [89.9, 90.7, 90.6, 90.5, 90.7, 90.8, 90.7, 89.5],
  [89.5, 90.7, 90.5, 90.5, 90.6, 90.6, 90.6, 90.1],
  [89.4, 90.8, 90.5, 90.5, 90.6, 90.7, 90.4, 90.1],
  [89.5, 90.7, 90.7, 90.5, 90.5, 90.6, 90.6, 90.3],
  [89.8, 90.5, 90.7, 90.6, 90.5, 90.6, 90.6, 90.3],
  [89.8, 90.7, 90.8, 90.6, 90.8, 90.8, 90.5, 90.3],
  [89.9, 90.5, 90.6, 90.5, 90.7, 90.7, 90.7, 90.1],
  [89.7, 90.7, 90.3, 90.4, 90.4, 90.3, 90.6, 90],
  [89.5, 90.6, 90.5, 90.6, 90.5, 90.4, 90.1, 89.3],
  [89.1, 89.5, 89.6, 89.3, 88.9, 89.1, 88.9, 88.6],
]);
const LOOP: Point[] = Array.from({ length: 25 }, (_, i): Point => [76.5 + 6.7 * Math.cos((i * Math.PI) / 12), 18.6 + 6.5 * Math.sin((i * Math.PI) / 12)]);
const PATHS: Point[][] = [
  [[57.3, -15.5], [95.2, -15.6], [95.5, 52.9], [57.4, 53], [57.3, -15.5]], LOOP, [[50.9, 19], [70, 18.9]], [[83, 18.8], [101.5, 18.8]], [[76.6, 60.3], [76.6, 25]], [[76.5, 12], [76.5, -22.8]], [[66.4, -2.6], [86, -2.6]],
];
const HEDGES: [Point, Point][] = [[[72.2, -17.9], [55.1, -17.9]], [[55, -17], [55, 16.6]], [[97.6, 15.6], [97.6, -17]], [[97.2, -17.9], [79.4, -17.9]], [[55, 23], [55, 56]], [[55.6, 56.4], [73.1, 56.4]]];
// Trees of the map, then a few more at the edges.
const TREES: Point[] = [[53, 22.9], [52.6, -5.8], [61, 25], [66.1, 57.6], [53, 43.6], [80.7, -9.6], [53, 2], [92.1, 33.9], [58.8, 58.4], [53, 11.5], [79.4, -12.5], [84.6, -12.5], [72.5, -12.5], [71.9, -9.4], [53, 33], [53, 52], [85, 58], [94, 58], [99.6, 45], [99.6, 33], [99.6, 8], [99.6, -4], [92, -20.4], [62, -20.4], [62, 34], [90, 10], [63, -10]];

function park(g: GeoBuilder) {
  const f = g.frame(-122.413, 37.7919, 9), over = (metres: number) => (x: number, y: number) => land(x, y) - PARK + metres;
  drape(g, f, rect(50.9, 101.5, -22.8, 60.3), over(0), (x, y) => [shade(grass, 0.9 + 0.22 * noise(Math.round(x / 7), Math.round(y / 7))), MAT_FOLIAGE], 5.5);
  trails(g, f, PATHS, 1.5, over(0.22), paving, undefined, 0.9);
  drape(g, f, rect(61, 93, 42.4, 50.4), over(0.4), [0.34, 0.27, 0.18], 5, MAT_STONE);
  HEDGES.forEach(([a, b], i) => {
    const own = g.frame(...g.lngLatAt(f, ...a), 9 + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI), long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 9);
    for (let k = 0; k < n; k++) row(g, own, (long * k) / n, (long * (k + 1)) / n, 0, over(0)(a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, a[1] + ((b[1] - a[1]) * (k + 0.5)) / n), i * 9 + k, 0.7);
  });
  TREES.forEach((at, i) => tree(g, f, at, i, 0.72 + 0.4 * noise(i, 7), over(0)(...at)));
  basin(g, f, 76.4, 18.8, over(0.25)(76.4, 18.8), 2.9);
  basin(g, f, 85.7, -2.7, over(0.25)(85.7, -2.7), 1.5);
  for (const [x, y] of [[59, 17], [59, 20.9], [94, 17], [94, 20.9], [74.6, -13.6], [78.4, -13.6], [74.6, 51], [78.6, 51]]) lamp(g, f, x, y, over(0.1)(x, y));
  // The playground: a slide, a frame of swings and a climbing house.
  const z = over(0.4)(77, 46);
  for (const [x, y] of [[66, 46], [86, 46]]) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) g.cylinder(f, x + s * 1.9, y + t * 0.9, 0.13, 0.13, z - 0.5, 0.13, 0.13, z + 2.5, 5, [0.5, 0.2, 0.12], MAT_STEEL);
    g.box(f, x, y, 4.2, 2.2, z + 2.4, z + 2.65, [0.14, 0.32, 0.42], MAT_STONE);
  }
}
