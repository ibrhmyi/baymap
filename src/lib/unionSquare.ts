import type { Point } from "./catalog";
import { rolling } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { noise, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { palm, tree } from "./planting";

/**
 * Union Square as rebuilt in 2002 by April Philips and Michael Fotheringham,
 * round the Dewey Monument of 1903. Known: Newton Tharp's column, over 85 feet
 * high and over 5 feet thick on a square inscribed base, with Robert Aitken's
 * 9-foot Victory holding a trident and a wreath; a plaza of flame-cut granite
 * with broad steps down to Geary Street; R. M. Fischer's four light sculptures
 * along its south edge; the painted hearts. The outline, steps, stage, benches,
 * hearts and trees are where OpenStreetMap has them. Guessed: the monument's
 * mouldings, the light sculptures' shape, which of the trees are palms (the
 * four corner groves here), the hearts' paint.
 */
export const unionSquare: typeof LANDMARK_BUILDERS = [["Union Square", square], ["Dewey Monument", dewey]];

const frame = (g: GeoBuilder) => g.frame(-122.40754, 37.78797, 9);
const granite: RGB = [0.47, 0.455, 0.44];
const pale: RGB = [0.62, 0.6, 0.56];
const bronze: RGB = [0.2, 0.27, 0.23];
// The middle of the mesh lies towards Geary Street, 0.8 m below the square.
const UP = 0.8;
const PLAZA = 0.95 + UP;

// Metres over the middle of the square, every 13 m from (-65, -50).
const middle = rolling(-65, -50, 13, [
  [-2.6, -2.8, -3, -3.6, -3.8, -3.9, -3.9, -3.6, -4.1, -4.8, -5.2],
  [-2.6, -1.8, -1.8, -2.5, -2.5, -3.8, -3.9, -3.2, -3.9, -4, -5],
  [-1.4, -1, -0.6, -0.5, -0.8, -2, -1.6, -1, -0.8, -1.8, -3.4],
  [-0.9, -0.6, 0, 0, -0.2, -0.2, -0.1, -0.2, -0.2, -0.7, -2.6],
  [0.2, 0.2, 0.3, 0.2, 0, 0, 0, 0.1, 0.1, -0.7, -2.5],
  [1, 0.9, 1.3, 1.2, 0.4, -0.5, -0.1, 0, 0.1, -0.6, -2.1],
  [1.6, 1.6, 1.5, 1.4, 0.3, -0.4, -0.4, -0.1, -0.6, -1, -1.9],
]);
const ground = (x: number, y: number) => middle(x, y) + UP;
const palms: Point[] = [
  [57.1, -24.6], [49.6, -24.5], [43.7, -31.3], [43.7, -39.1], [-56.2, -25], [-47.5, -25.7], [-41.9, -31.3], [-38.1, -40.4],
  [43.3, 33.5], [43.8, 25.1], [49.5, 18.9], [57.8, 18.7], [-42.3, 24.6], [-47.9, 17.2], [-56.7, 9.5], [-50, 28.4],
];
const trees: Point[] = [[9.6, 27], [-8.3, 26.9], [22.9, 26.9], [-24.3, -38.7], [-13.9, -38.4], [-24.9, -30.8], [-14.6, -30.9]];

function square(g: GeoBuilder) {
  const f = frame(g);
  // Slabs in two greys, with a frame of light stone round the monument.
  const [x0, x1, y0, y1] = [-38, 42, -27.6, 22];
  for (let i = 0; i < 16; i++)
    for (let k = 0; k < 10; k++) {
      const [w, d] = [(x1 - x0) / 16, (y1 - y0) / 10], [x, y] = [x0 + i * w, y0 + k * d];
      const inside = Math.abs(x + w / 2 - 1.3) < 26 && Math.abs(y + d / 2 + 6.9) < 8;
      const tone = shade(granite, (inside ? 1.12 : 0.86) * (0.95 + 0.1 * noise(i, k)));
      g.panel(f, [x, y, PLAZA], [x + w, y, PLAZA], [x + w, y + d, PLAZA], [x, y + d, PLAZA], tone, MAT_STONE);
    }
  const corners: Point[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4];
    if (i) g.panel(f, [...a, -5], [...b, -5], [...b, PLAZA], [...a, PLAZA], shade(granite, 0.8), MAT_STONE);
  });
  // The whole Geary Street side is steps, but for the garage's way in and out.
  for (const [l, r] of [[-38, -10.4], [11.7, 24.8]]) stairs(g, f, [l, r], [-42.6, -27.6], [-3.6 + UP, PLAZA], 24, granite, -6);
  g.panel(f, [-10.4, y0, -5], [11.7, y0, -5], [11.7, y0, PLAZA], [-10.4, y0, PLAZA], [0.06, 0.06, 0.065], MAT_STONE);
  g.panel(f, [24.8, y0, -5], [42, y0, -5], [42, y0, PLAZA], [24.8, y0, PLAZA], shade(granite, 0.8), MAT_STONE);
  for (const x of [-9.8, 11.1]) g.box(f, x, -35.4, 0.6, 14.8, -6, 0.37, granite, MAT_STONE);
  // Beds of grass and low hedges in granite, terraced up to Post Street.
  const bed = (l: number, r: number, near: number, far: number, z: number) =>
    g.box(f, (l + r) / 2, (near + far) / 2, r - l, far - near, -4, z + UP, granite, MAT_STONE, [0.16, 0.25, 0.12], MAT_FOLIAGE);
  bed(-36, -18, 15.6, 21.4, 1.9);
  bed(-46, -17.5, 22.6, 33.6, 2.3);
  bed(20.6, 46, 22.6, 33.6, 1.6);
  bed(26, 40, 16.4, 21.4, 1.5);
  bed(-9, 11.9, 22.6, 33.6, 1.3);
  bed(43, 58.6, -26, -20.6, 0.9);
  bed(-57, -44, -28.4, -24.4, 0.7);
  // The stage, its roof, and the long benches in front of it.
  g.cylinder(f, 1.3, 13.6, 7.4, 4.6, PLAZA - 0.4, 7.4, 4.6, PLAZA + 0.8, 20, granite, MAT_STONE, shade(granite, 1.1), MAT_STONE);
  g.prism(f, [[-5.6, 13.4], [-3.4, 14.2], [1.2, 14.9], [5.8, 14.3], [8.2, 13.5], [6.6, 20.3], [3, 21.3], [-0.5, 21.3], [-4.1, 20.3]], 5.3 + UP, 5.55 + UP, [0.66, 0.67, 0.68], MAT_STEEL, [0.66, 0.67, 0.68], MAT_STEEL);
  for (const [x, y, w] of [[1.2, 7, 14.2], [-18.7, 10.6, 16.7], [21, 13, 14]]) g.box(f, x, y, w, 1.6, PLAZA - 0.3, PLAZA + 0.45, pale, MAT_STONE);
  for (const y of [-19.7, -24.2]) for (const x of [-29.4, -23.3, -17.2, -11, 12.9, 19, 24.6, 30.7])
    g.box(f, x, y, 2.2, 0.6, PLAZA + 0.25, PLAZA + 0.45, [0.3, 0.31, 0.32], MAT_STEEL);
  // Fischer's light sculptures: a steel mast, a lantern and rings round it.
  for (const x of [-31, -13.6, 15.4, 33]) {
    const at = (r0: number, z0: number, r1: number, z1: number, color: RGB, mat: number, sides = 10) => g.cylinder(f, x, -26.2, r0, r0, PLAZA + z0, r1, r1, PLAZA + z1, sides, color, mat, color, mat);
    at(0.75, -0.3, 0.6, 1.1, granite, MAT_STONE);
    at(0.2, 1.1, 0.16, 4.2, [0.55, 0.57, 0.58], MAT_STEEL);
    at(0.28, 4.2, 0.62, 6.1, [1, 0.8, 0.52], MAT_EMISSIVE, 12);
    at(0.8, 6.15, 0.8, 6.3, [0.6, 0.62, 0.63], MAT_STEEL, 14);
    at(0.32, 6.3, 0.04, 8.4, [0.6, 0.62, 0.63], MAT_STEEL, 8);
  }
  heart(g, f, 53.5, -35.6, ground(53.5, -35.6), [0.5, 0.1, 0.12]);
  heart(g, f, -49.7, -37.4, ground(-49.7, -37.4), [0.55, 0.3, 0.12]);
  palms.forEach((at, i) => palm(g, f, at, i + 2, ground(...at), 1.05));
  trees.forEach((at, i) => tree(g, f, at, i, 0.6, Math.max(ground(...at), at[1] > 0 ? 1 + UP : -9)));
}

/** One of the "Hearts in San Francisco": 1.5 m of painted fibreglass. */
function heart(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, color: RGB) {
  g.box(f, x, y, 1.9, 1.1, z - 1, z + 0.7, [0.4, 0.4, 0.41], MAT_STONE);
  const n = 20;
  const rim = (i: number): Point => {
    const t = (i / n) * Math.PI * 2;
    return [x + 0.055 * 16 * Math.sin(t) ** 3, z + 1.65 + 0.05 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [rim(i), rim(i + 1)];
    for (const s of [-1, 1]) {
      g.panel(f, [a[0], y, a[1]], [b[0], y, b[1]], [(b[0] + x) / 2, y + s * 0.42, (b[1] + z + 1.7) / 2], [(a[0] + x) / 2, y + s * 0.42, (a[1] + z + 1.7) / 2], shade(color, 0.85 + 0.3 * noise(i)), MAT_STONE);
      g.tri(f, [(a[0] + x) / 2, y + s * 0.42, (a[1] + z + 1.7) / 2], [(b[0] + x) / 2, y + s * 0.42, (b[1] + z + 1.7) / 2], [x, y + s * 0.5, z + 1.7], color, MAT_STONE);
    }
  }
}

function dewey(g: GeoBuilder) {
  const BASE = PLAZA - UP;
  const f = g.frame(...g.lngLatAt(frame(g), 1.15, -4.15), 9);
  const block = (w: number, z0: number, z1: number, color = pale) => g.box(f, 0, 0, w, w, z0, z1, color, MAT_STONE);
  block(6.4, 0, BASE + 0.35, shade(granite, 1.15));
  block(5.4, BASE + 0.35, BASE + 0.7, shade(granite, 1.2));
  block(4.4, BASE + 0.7, 2.3);
  block(3.3, 2.3, 5.5);
  block(3.9, 5.5, 5.95);
  block(2.9, 5.95, 6.4);
  // Dark bronze letters fill each side of the base.
  for (let side = 0; side < 4; side++) {
    const wall = g.frame(...g.lngLatAt(f, 0, 0), 9 + side * 90);
    for (let row = 0; row < 6; row++) {
      const half = 1.05 - 0.5 * noise(row, side);
      g.panel(wall, [-half, -1.83, 4.8 - row * 0.36], [half, -1.83, 4.8 - row * 0.36], [half, -1.83, 4.98 - row * 0.36], [-half, -1.83, 4.98 - row * 0.36], [0.27, 0.25, 0.22], MAT_STONE);
    }
  }
  const turn = (r0: number, z0: number, r1: number, z1: number, color = pale, segs = 24) => g.cylinder(f, 0, 0, r0, r0, z0, r1, r1, z1, segs, color, MAT_STONE, color, MAT_STONE);
  turn(1.3, 6.4, 1.3, 6.7);
  turn(1.05, 6.7, 0.92, 7);
  // The shaft swells a little, then draws in.
  turn(0.86, 7, 0.85, 13);
  turn(0.85, 13, 0.72, 22.9);
  turn(0.84, 22.9, 0.84, 23.1);
  // A Corinthian capital: two rows of leaves under a square slab.
  for (const [z, r, h] of [[23.1, 0.78, 0.7], [23.65, 0.86, 0.8]])
    for (let i = 0; i < 8; i++) {
      const a = ((i + (z > 23.3 ? 0.5 : 0)) / 8) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)];
      const p = (out: number, side: number, up: number): [number, number, number] => [c * out - s * side, s * out + c * side, z + up];
      g.panel(f, p(r, -0.24, 0), p(r, 0.24, 0), p(r + 0.12, 0.26, h * 0.75), p(r + 0.12, -0.26, h * 0.75), shade(pale, 1.05), MAT_STONE);
      g.panel(f, p(r + 0.12, -0.26, h * 0.75), p(r + 0.12, 0.26, h * 0.75), p(r + 0.38, 0.12, h), p(r + 0.38, -0.12, h), pale, MAT_STONE);
    }
  turn(0.74, 23.1, 1, 24.5);
  block(2.3, 24.5, 24.85);
  turn(0.7, 24.85, 0.55, 25.9);
  // Victory on one foot, a trident raised in one hand, a wreath in the other.
  const at = (x: number, y: number, z: number): [number, number, number] => [...g.lngLatAt(f, x, y), 25.9 + z];
  const limb = (a: [number, number, number], b: [number, number, number], r: number) => g.strutLngLat(at(...a), at(...b), r, bronze, MAT_STEEL);
  g.dome(f, 0, 0, 0.42, 0.42, 25.9, 0.42, 3, 10, bronze, MAT_STEEL);
  limb([0, 0, 0.35], [0.05, -0.06, 1.25], 0.13);
  limb([-0.42, 0.42, 0.75], [0.02, 0, 1.3], 0.12);
  g.cylinder(f, 0.04, -0.03, 0.36, 0.3, 26.75, 0.2, 0.16, 27.35, 8, bronze, MAT_STEEL);
  g.cylinder(f, 0.05, -0.05, 0.2, 0.16, 27.3, 0.27, 0.18, 27.85, 8, bronze, MAT_STEEL, bronze, MAT_STEEL);
  g.dome(f, 0.06, -0.08, 0.15, 0.16, 27.95, 0.28, 3, 8, bronze, MAT_STEEL);
  limb([0.26, -0.05, 1.85], [0.72, -0.12, 2.35], 0.075);
  limb([0.72, -0.12, 1], [0.72, -0.12, 3.15], 0.035);
  for (const x of [-0.16, 0, 0.16]) limb([0.72 + x, -0.12, 3.1], [0.72 + x, -0.12, 3.5], 0.03);
  limb([0.54, -0.12, 3.1], [0.9, -0.12, 3.1], 0.03);
  limb([-0.18, -0.05, 1.85], [-0.66, -0.2, 2.2], 0.075);
  for (let i = 0; i < 8; i++) {
    const p = (k: number): [number, number, number] => [-0.72 + 0.2 * Math.cos((k * Math.PI) / 4), -0.22, 2.34 + 0.2 * Math.sin((k * Math.PI) / 4)];
    limb(p(i), p(i + 1), 0.045);
  }
  for (const s of [-1, 1]) g.tri(f, [s * 0.1, 0.12, 27.75], [s * 0.7, 0.62, 28.1], [s * 0.25, 0.42, 26.9], bronze, MAT_STEEL);
}
