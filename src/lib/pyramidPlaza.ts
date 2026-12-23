import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_PAVING, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { tree } from "./planting";

/**
 * The plaza between 123 Mission and 135 Main. SPUR's guide to the city's
 * privately owned open spaces: "three tall, triangular, stepped pyramids" of
 * granite, built round the garage's exhaust vents, their steps for seats and
 * planting, and a granite fountain nearby. OpenStreetMap maps the three
 * triangles, the bed and benches between them, the fountain and the outline.
 * Guesses: how high the pyramids stand and in how many steps, the shade of the
 * granite and the planting.
 */
export const pyramidPlaza: typeof LANDMARK_BUILDERS = [["123 Mission plaza", build]];

const granite: RGB = [0.56, 0.52, 0.5], pale: RGB = [0.63, 0.6, 0.57], paving: RGB = [0.47, 0.45, 0.43];
const leaf: RGB = [0.16, 0.26, 0.12], soil: RGB = [0.24, 0.2, 0.16], dark: RGB = [0.1, 0.105, 0.11];
const water: RGB = [0.1, 0.2, 0.25], foam: RGB = [0.72, 0.8, 0.84], glow: RGB = [1, 0.8, 0.55];
const wood: RGB = [0.4, 0.28, 0.19];
const GROUND = 0.16;

function build(g: GeoBuilder) {
  // Metres east and north of the point the map was read from.
  const f = g.frame(-122.394172, 37.791626);
  g.prism(f, [
    [-26.3, 48.5], [-11.3, 63.6], [15.9, 36.6], [5.1, 25.6], [36.6, -5.6], [32, -10.2], [28.9, -7.4], [1.8, 19.4],
    [-1.7, 16], [-6.2, 20.4], [-1.9, 24.7],
  ], -2.5, GROUND, granite, MAT_STONE, paving, MAT_PAVING);

  // The tall corner of each, then the two ends of the side that faces inward.
  pyramid(g, f, [12.3, 40.8], [6.3, 46.6], [6.3, 35.1], 0);
  pyramid(g, f, [-12.3, 37.1], [-6.7, 31.7], [-6.7, 42.6], 1);
  pyramid(g, f, [-1.9, 26.2], [3.9, 32], [-7.6, 32], 2);

  // The bed in the middle, a seat with a back all the way round it.
  const bed: Point[] = [[-3.2, 35.4], [1.1, 35.5], [3.1, 37.5], [3, 41.6], [-1, 41.6], [-3.2, 39.4]];
  g.prism(f, bed, -0.4, GROUND + 0.8, pale, MAT_STONE, soil, MAT_STONE);
  const [mx, my] = [0, 38.5];
  const grown = (by: number) => bed.map(([x, y]): Point => [mx + (x - mx) * by, my + (y - my) * by]);
  g.prism(f, grown(0.9), GROUND + 0.5, GROUND + 1.15, leaf, MAT_FOLIAGE, leaf, MAT_FOLIAGE);
  g.prism(f, grown(1.17), -0.4, GROUND + 0.42, granite, MAT_STONE, wood, MAT_STONE);
  tree(g, f, [mx, my], 3, 0.95, GROUND + 0.8);

  fountain(g, f);
  // Trees in the arm toward Main Street.
  for (const [i, at] of ([[-14.5, 51.5], [-8, 55.5], [10, 21.4], [27.5, -4.5]] as Point[]).entries())
    tree(g, f, at, i + 5, 0.68, GROUND);
}

function pyramid(g: GeoBuilder, f: LocalFrame, peak: Point, a: Point, b: Point, seed: number) {
  const tiers = 6, rise = 0.86;
  const mix = (p: Point, q: Point, t: number): Point => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const at = (t: number): Point[] => [peak, mix(peak, a, t), mix(peak, b, t)];
  for (let k = 0; k < tiers; k++) {
    const t = 1 - k / (tiers + 0.7), next = 1 - (k + 1) / (tiers + 0.7);
    const [z0, z1] = [GROUND + k * rise, GROUND + (k + 1) * rise];
    g.prism(f, at(t), k ? z0 : -0.5, z1, k % 2 ? granite : pale, MAT_STONE, pale, MAT_STONE);
    // Every other step is a bed; the rest are left to sit on.
    if (k % 2 && k < tiers - 1) {
      const [p, q, r, s] = [mix(peak, a, t), mix(peak, b, t), mix(peak, b, next), mix(peak, a, next)];
      const strip = [mix(mix(p, q, 0.1), mix(s, r, 0.1), 0.27), mix(mix(p, q, 0.9), mix(s, r, 0.9), 0.27), mix(mix(p, q, 0.9), mix(s, r, 0.9), 0.74), mix(mix(p, q, 0.1), mix(s, r, 0.1), 0.74)];
      g.prism(f, strip, z1 - 0.1, z1 + 0.42 + 0.1 * ((k + seed) % 3), leaf, MAT_FOLIAGE, leaf, MAT_FOLIAGE);
    } else if (k === 0) {
      const [p, q] = [mix(peak, a, t - 0.06), mix(peak, b, t - 0.06)];
      const line = (u: number, z: number): [number, number, number] => [...mix(p, q, u), z];
      g.panel(f, line(0.06, z1 + 0.03), line(0.94, z1 + 0.03), line(0.94, z1 + 0.09), line(0.06, z1 + 0.09), glow, MAT_EMISSIVE);
    }
  }
  // The vent it was built for, behind louvres on the two walls at its back.
  const top = GROUND + tiers * rise;
  for (const end of [a, b]) for (let n = 0; n < 5; n++) {
    const [dx, dy] = [end[0] - peak[0], end[1] - peak[1]], long = Math.hypot(dx, dy);
    const other = end === a ? b : a;
    const [ox, oy] = [other[0] - peak[0], other[1] - peak[1]], wide = Math.hypot(ox, oy);
    const off = -0.21 / wide, z = top - 1.3 - n * 0.42;
    const p = (u: number, h: number): [number, number, number] => [peak[0] + (dx / long) * u + ox * off, peak[1] + (dy / long) * u + oy * off, h];
    g.panel(f, p(0.5, z), p(2.3, z), p(2.3, z + 0.3), p(0.5, z + 0.3), dark, MAT_STEEL);
  }
}

function fountain(g: GeoBuilder, f: LocalFrame) {
  // A long trough at 45 degrees, water sheeting down the wall behind it.
  const h = g.frame(...g.lngLatAt(f, 19, 8.5), -45);
  g.box(h, 0, 0, 11.2, 2.3, -0.5, GROUND + 0.55, granite, MAT_STONE, pale, MAT_STONE);
  g.panel(h, [-4.9, -0.56, GROUND + 0.75], [4.9, -0.56, GROUND + 0.75], [4.9, 0.56, GROUND + 0.75], [-4.9, 0.56, GROUND + 0.75], water, MAT_WATER);
  for (const y of [-0.7, 0.7]) g.box(h, 0, y, 10.7, 0.42, GROUND + 0.35, GROUND + (y < 0 ? 0.98 : 2.5), granite);
  for (const x of [-4.9, 4.9]) g.box(h, x, 0, 0.45, 1.4, GROUND + 0.35, GROUND + 1.2, granite);
  g.panel(h, [-4.6, 0.24, GROUND + 0.78], [4.6, 0.24, GROUND + 0.78], [4.6, 0.42, GROUND + 2.44], [-4.6, 0.42, GROUND + 2.44], foam, MAT_WATER);
}
