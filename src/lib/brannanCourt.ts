import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_CONCRETE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";

/**
 * 270 Brannan: Pfau Long, 2016. A glass canopy on exposed steel roofs the
 * court behind it. Known from Enclos, who built it: 47 by 84 feet, 74 feet up,
 * asymmetric, dropping at one end so that a gutter down its valley pours rain
 * into a sculptural cistern (Meyer + Silberberg). The measured outline leaves
 * a notch of just that size. Guesses: which end drops and by how much, the
 * layout of the steel, and the planting.
 */
export const brannanCourt: typeof LANDMARK_BUILDERS = [["270 Brannan court", build]];

const steel: RGB = [0.7, 0.72, 0.73];
const glass: RGB = [0.66, 0.8, 0.88];
const LONG = 25.6, WIDE = 12.6, BAYS = 10, ROWS = 6;

function build(g: GeoBuilder) {
  // From the court's inner corner, southwest along its long wall.
  const f = g.frame(-122.3913597, 37.7830316, 225.4);
  /** The folded sheet: t runs along the court, s from the long wall outward. */
  const at = (i: number, j: number): Vec3 => {
    const t = i / BAYS, s = j / ROWS;
    const valley = 0.34 + 0.3 * t;
    const side = s < valley ? 1 - s / valley : (s - valley) / (1 - valley);
    const low = 20.6 - 5.4 * (1 - t) ** 1.7;
    const high = s < valley ? 22.4 : 22.55 - 1.5 * (1 - t);
    return [0.75 + LONG * t, -0.35 - WIDE * s, low + (high - low) * side ** 0.92];
  };
  const world = ([x, y, z]: Vec3): Vec3 => [...g.lngLatAt(f, x, y), z];
  /** Stops `short` of its ends, so members that meet do not share a face. */
  const rod = (a: Vec3, b: Vec3, radius: number, short = 0.16) => {
    const t = short / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const [p, q] = [t, 1 - t].map((k) => a.map((v, n) => v + (b[n] - v) * k) as Vec3);
    g.strutLngLat(world(p), world(q), radius, steel, MAT_STEEL);
  };
  const under = ([x, y, z]: Vec3, by: number): Vec3 => [x, y, z - by];

  for (let i = 0; i <= BAYS; i++) for (let j = 0; j <= ROWS; j++) {
    const p = under(at(i, j), 0.36);
    const edge = j === 0 || j === ROWS || i === 0 || i === BAYS;
    if (i < BAYS) rod(p, under(at(i + 1, j), 0.36), edge && j % ROWS === 0 ? 0.16 : 0.11);
    if (j < ROWS) rod(p, under(at(i, j + 1), 0.36), i % 2 ? 0.11 : 0.15);
    if (i < BAYS && j < ROWS) {
      const [c, d] = [at(i, j + ((i + j) % 2)), at(i + 1, j + 1 - ((i + j) % 2))];
      g.panel(f, under(c, 0.3), under(d, 0.3), under(d, 0.4), under(c, 0.4), steel, MAT_STEEL);
    }
  }

  // Four trees of steel hold the open side; the building holds the other.
  for (const i of [1, 4, 6, 9]) {
    const foot: Vec3 = [at(i, 0)[0], -WIDE + 0.7, 0];
    const fork: Vec3 = [foot[0], foot[1], 14.6];
    rod(foot, fork, 0.2);
    for (const [di, j] of [[-1, ROWS], [1, ROWS], [-1, ROWS - 2], [1, ROWS - 2]])
      rod(fork, under(at(i + di, j), 0.5), 0.12, 0.4);
  }

  court(g);

  // Glass last, so what lies under it is already drawn.
  // Clear of the steel below it, and folded along the same diagonal. The
  // builder keeps see-through panels to itself, to spare the first load.
  const pane = (...corners: Vec3[]) => {
    const [p, q, r] = corners.map((corner) => g["toWorld"](f, ...corner));
    g["pushTri"](p, q, r, glass, MAT_STEEL, 0.46);
  };
  for (let i = 0; i < BAYS; i++) for (let j = 0; j < ROWS; j++) {
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    if ((i + j) % 2) {
      pane(a, b, d);
      pane(b, c, d);
    } else {
      pane(a, b, c);
      pane(a, c, d);
    }
  }
}

function court(g: GeoBuilder) {
  const f = g.frame(-122.3913597, 37.7830316, 225.4);
  const paving: RGB = [0.5, 0.49, 0.46], concrete: RGB = [0.62, 0.61, 0.58];
  g.box(f, 13.5, -6.9, 25.6, 11.6, -1, 0.16, paving, MAT_STONE, paving, MAT_STONE);
  // The cistern under the low end of the valley.
  const [cx, cy] = [2.6, -4.8];
  g.cylinder(f, cx, cy, 1.25, 1.25, 0.1, 2.1, 2.1, 1.25, 20, concrete, MAT_CONCRETE, concrete, MAT_CONCRETE);
  g.cylinder(f, cx, cy, 1.8, 1.8, 1.2, 1.8, 1.8, 1.47, 20, [0.08, 0.16, 0.2], MAT_WATER, [0.08, 0.16, 0.2], MAT_WATER);
  const spout = g.lngLatAt(f, cx, cy);
  g.strutLngLat([...spout, 1.5], [...spout, 15], 0.11, [0.72, 0.8, 0.85], MAT_STEEL);
  // Raised beds with slender trees, and benches between them.
  for (const [k, x] of [9, 15, 21].entries()) {
    const y = -8.6 + (k % 2) * 3.4;
    g.box(f, x, y, 3.4, 2.4, 0.05, 0.66, concrete, MAT_CONCRETE, [0.17, 0.25, 0.12], MAT_FOLIAGE);
    g.box(f, x + 2.6, y, 0.5, 2.2, 0.05, 0.62, [0.42, 0.3, 0.2]);
    for (const [dx, dy, high] of [[-0.9, 0.3, 8.6], [0.7, -0.4, 7.2]]) {
      const leaf: RGB = [0.25, 0.36, 0.17];
      g.cylinder(f, x + dx, y + dy, 0.09, 0.09, 0.6, 0.05, 0.05, high - 1, 6, [0.6, 0.58, 0.53]);
      g.cylinder(f, x + dx, y + dy, 0.6, 0.6, high * 0.38, 1.25, 1.25, high * 0.58, 9, leaf, MAT_FOLIAGE);
      g.dome(f, x + dx, y + dy, 1.25, 1.25, high * 0.58, high * 0.42, 4, 9, leaf, MAT_FOLIAGE);
    }
  }
}
