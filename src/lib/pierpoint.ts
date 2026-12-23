import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { pierpointBridges } from "./thirdStreet";

/**
 * Between 1455 and 1515 Third Street, SHoP's buildings for Uber: two glazed
 * steel bridges over Pierpoint Lane, and the garden on the low roof with its
 * outside stair. OpenStreetMap maps the bridges' line and height, the garden,
 * its path, the 40 steps and the tables in the lane. The bridges' framing and
 * the planting are guesses.
 */
export const pierpointLane: typeof LANDMARK_BUILDERS = [
  ["Pierpoint bridges", bridges],
  ["1455 Third garden", garden],
  ["Pierpoint Lane tables", tables],
];

const bronze: RGB = [0.5, 0.4, 0.29];
const pale: RGB = [0.66, 0.64, 0.6];
const lamp: RGB = [1, 0.8, 0.55];
const glass: RGB = [0.5, 0.63, 0.72];
/** Metres east and north of this point, as the outline was read. */
const lane = (g: GeoBuilder) => g.frame(-122.38889, 37.7698);

function bridges(g: GeoBuilder) {
  const wide = 3.4, high = 4.2;
  const spans = pierpointBridges.map(({ from, to, height }) => {
    const east = 111195 * Math.cos((from[1] * Math.PI) / 180);
    const [dx, dy] = [(to[0] - from[0]) * east, (to[1] - from[1]) * 111195];
    return { f: g.frame(...from, (Math.atan2(dy, dx) * 180) / Math.PI), length: Math.hypot(dx, dy), z: height };
  });
  for (const { f, length, z } of spans) {
    const mid = length / 2;
    g.box(f, mid, 0, length, wide, z - 0.45, z, bronze, MAT_STEEL, [0.34, 0.3, 0.26]);
    g.box(f, mid, 0, length, wide + 0.3, z + high, z + high + 0.35, bronze, MAT_STEEL, pale);
    g.panel(f, [0.3, -wide / 2, z - 0.47], [length - 0.3, -wide / 2, z - 0.47], [length - 0.3, wide / 2, z - 0.47], [0.3, wide / 2, z - 0.47], bronze, MAT_STEEL);
    // A lit ceiling and the walk below it, seen through the glass.
    g.panel(f, [0, -0.5, z + high - 0.12], [length, -0.5, z + high - 0.12], [length, 0.5, z + high - 0.12], [0, 0.5, z + high - 0.12], lamp, MAT_EMISSIVE);
    const bays = Math.round(length / 3);
    for (const side of [-1, 1]) {
      const y = side * 1.27;
      for (let k = 0; k <= bays; k++) g.box(f, (k * length) / bays, y, 0.18, 0.25, z, z + high, bronze, MAT_STEEL);
      const tie = side * 0.95;
      // Slender ties cross each bay the way the load runs, to the ends.
      for (let k = 0; k < bays; k++) {
        const [a, b] = [(k * length) / bays, ((k + 1) * length) / bays];
        const [lo, hi] = k < bays / 2 ? [z + high, z] : [z, z + high];
        g.panel(f, [a, tie, lo - 0.05], [b, tie, hi - 0.05], [b, tie, hi + 0.09], [a, tie, lo + 0.09], bronze, MAT_STEEL);
      }
    }
    // Two people on their way across.
    for (const [t, y] of [[0.38, -0.4], [0.62, 0.45]]) {
      g.box(f, length * t, y, 0.42, 0.3, z, z + 1.42, [0.1, 0.1, 0.12]);
      g.box(f, length * t, y, 0.2, 0.2, z + 1.45, z + 1.72, [0.3, 0.22, 0.17]);
    }
  }
  // The panes come last: they are clear, and what is behind must be drawn.
  for (const { f, length, z } of spans) for (const side of [-1, 1])
    g.box(f, length / 2, side * 1.72, length, 0.3, z, z + high, glass, MAT_STEEL, glass, MAT_STEEL, 0.2);
}

function garden(g: GeoBuilder) {
  const f = lane(g);
  const [deck, bed] = [7.35, 7.85];
  g.prism(f, [[30.9, 42.8], [43.6, 43.8], [46, 15.4], [33.2, 14.4]], 5.9, deck, pale, MAT_STONE, [0.38, 0.36, 0.33], MAT_STONE);
  // Beds on either side of the winding path.
  const path: Point[] = [[36.5, 16.5], [36, 25.8], [38.4, 28.8], [39.4, 31.8], [38.5, 35.1], [37.6, 38.9], [38.4, 41.7]];
  const bank = (side: number, edge: (y: number) => number) => {
    const inner = path.map(([x, y]): Point => [x + side * 1.3, y]);
    const outer = path.map(([, y]): Point => [edge(y), y]).reverse();
    g.prism(f, [...inner, ...outer], deck - 0.1, bed, pale, MAT_STONE, [0.17, 0.25, 0.12], MAT_FOLIAGE);
  };
  bank(-1, (y) => 32.4 - (y - 15) * 0.056);
  bank(1, (y) => 45.1 - (y - 15) * 0.056);
  const noise = (i: number, k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
  for (let i = 0; i < 22; i++) {
    const y = 17.5 + (i >> 1) * 2.3 + noise(i, 1) * 0.7;
    const x = i % 2 ? 42.7 - noise(i, 2) * 0.9 - (y - 15) * 0.056 : 33.7 + noise(i, 2) * 0.6 - (y - 15) * 0.056;
    const tree = i % 5 === 2, high = tree ? 3.6 + noise(i, 3) : 0.8 + 0.6 * noise(i, 3), r = tree ? 1.25 : 0.55 + 0.3 * noise(i, 4);
    if (tree) g.cylinder(f, x, y, 0.09, 0.09, bed, 0.06, 0.06, bed + high * 0.5, 5, [0.2, 0.15, 0.11]);
    const foot = tree ? bed + high * 0.45 : bed - 0.05;
    const leaf: RGB = [0.19 + 0.07 * noise(i, 5), 0.29 + 0.07 * noise(i, 6), 0.13];
    g.cylinder(f, x, y, r * 0.7, r * 0.7, foot, r, r * 0.9, foot + (bed + high - foot) * 0.4, 7, leaf, MAT_FOLIAGE, leaf, MAT_FOLIAGE);
    g.dome(f, x, y, r, r * 0.9, foot + (bed + high - foot) * 0.4, (bed + high - foot) * 0.6, 3, 7, leaf, MAT_FOLIAGE);
  }
  // Forty steps up from the lane.
  const steps = 40, from: Point = [59.2, 16.8], to: Point = [46.4, 15.9];
  const at = (t: number, side: number, z: number): Vec3 => [
    from[0] + (to[0] - from[0]) * t - side * 0.07, from[1] + (to[1] - from[1]) * t + side, z,
  ];
  for (let k = 0; k < steps; k++) {
    const [a, b, lo, z] = [k / steps, (k + 1) / steps, (deck * k) / steps, (deck * (k + 1)) / steps];
    g.panel(f, at(a, -1, z), at(b, -1, z), at(b, 1, z), at(a, 1, z), pale, MAT_STONE);
    g.panel(f, at(a, 1, lo), at(a, -1, lo), at(a, -1, z), at(a, 1, z), [0.4, 0.39, 0.37], MAT_STONE);
  }
  for (const side of [-1.12, 1.12]) {
    g.panel(f, at(0, side, -0.4), at(1, side, deck - 0.6), at(1, side, deck + 0.05), at(0, side, 0.25), bronze, MAT_STEEL);
    g.panel(f, at(0, side, 1), at(1, side, deck + 0.95), at(1, side, deck + 1.06), at(0, side, 1.11), bronze, MAT_STEEL);
    for (let k = 0; k <= 10; k++) {
      const [x, y] = at(k / 10, side, 0);
      g.box(f, x, y, 0.06, 0.06, (deck * k) / 10, (deck * k) / 10 + 1.02, bronze, MAT_STEEL);
    }
  }
}

function tables(g: GeoBuilder) {
  const f = lane(g);
  for (const [x, y] of [[30.7, -0.9], [37.5, 2.4], [45.4, 4.1], [56.5, 5.7], [61.7, 7.4], [60.4, 13.6], [68, 13.9], [69.8, 6.5]]) {
    g.cylinder(f, x, y, 0.07, 0.07, 0, 0.07, 0.07, 0.7, 6, bronze, MAT_STEEL);
    g.cylinder(f, x, y, 0.62, 0.62, 0.7, 0.62, 0.62, 0.77, 14, pale, MAT_STEEL);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + x;
      g.cylinder(f, x + Math.cos(a) * 1.05, y + Math.sin(a) * 1.05, 0.2, 0.2, 0, 0.2, 0.2, 0.44, 8, bronze, MAT_STEEL);
    }
  }
}
