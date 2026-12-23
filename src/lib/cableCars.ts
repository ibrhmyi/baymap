import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Cable cars at the ends of their lines and on Powell Street. Known: Powell
 * cars are 27 feet 6 inches long and 8 feet wide, open at the front and closed
 * behind, so they need a turntable at each end; California Street's are 30 feet
 * 3 inches, open at both ends, and just change direction at Drumm Street. The
 * tracks and turntables are where OpenStreetMap has them. Guessed: height,
 * posts, benches and paint, and that a car happens to stand here.
 */
export const cableCars: typeof LANDMARK_BUILDERS = [
  ["Cable car at California and Drumm", (g) => car(g, g.frame(-122.396115, 37.793721, 9.3), 9.2, true)],
  ["Cable car at Davis Street", (g) => car(g, g.frame(-122.39738, 37.793561, 8.9), 9.2, true)],
  ["Powell Street turntable", (g) => {
    const f = g.frame(-122.407698, 37.784712, 97);
    turntable(g, f);
    car(g, f, 8.4, false, 0.22);
  }],
  ["Cable car waiting on Powell Street", (g) => car(g, g.frame(-122.407722, 37.784851, 277), 8.4, false)],
  ["Cable car at Union Square", (g) => car(g, g.frame(-122.408342, 37.787941, 279), 8.4, false)],
  ["Hyde Street turntable", (g) => {
    const f = g.frame(-122.421234, 37.80704, -37);
    turntable(g, f);
    car(g, f, 8.4, false, 0.22);
  }],
];

const maroon: RGB = [0.33, 0.075, 0.07];
const cream: RGB = [0.62, 0.55, 0.41];
const wood: RGB = [0.36, 0.23, 0.13];
const iron: RGB = [0.09, 0.09, 0.1];
const lamp: RGB = [0.84, 0.65, 0.38];

/** Planks on a disc that two people push round, in a ring of paving. */
function turntable(g: GeoBuilder, f: LocalFrame) {
  g.cylinder(f, 0, 0, 5.6, 5.6, -0.6, 5.6, 5.6, 0.06, 40, [0.4, 0.39, 0.37], MAT_STONE, [0.4, 0.39, 0.37], MAT_STONE);
  g.cylinder(f, 0, 0, 4.9, 4.9, 0, 4.9, 4.9, 0.22, 40, iron, MAT_STEEL, [0.27, 0.19, 0.13], MAT_STONE);
  for (const y of [-0.53, 0.53]) g.box(f, 0, y, 9.6, 0.16, 0.22, 0.4, [0.5, 0.5, 0.5], MAT_STEEL);
}

function car(g: GeoBuilder, f: LocalFrame, long: number, both: boolean, up = 0) {
  const half = long / 2, z = (v: number) => v + up, side = 1.2;
  // A board seen from both sides, along the car or across it.
  const board = (x0: number, x1: number, y0: number, y1: number, low: number, high: number, color: RGB) =>
    g.panel(f, [x0, y0, z(low)], [x1, y1, z(low)], [x1, y1, z(high)], [x0, y0, z(high)], color, MAT_STONE);
  const world = (x: number, y: number, h: number): Vec3 => [...g.lngLatAt(f, x, y), z(h)];
  // Closed room: from the tail to the middle, or the middle third.
  const [r0, r1] = both ? [-1.75, 1.75] : [-half + 0.75, 0.25];
  g.box(f, 0, 0, long * 0.62, 1.64, z(0.12), z(0.55), iron, MAT_STEEL);
  g.box(f, 0, 0, long, 2.3, z(0.55), z(0.78), shade(maroon, 0.7), MAT_STONE, wood, MAT_STONE);
  g.box(f, (r0 + r1) / 2, 0, r1 - r0, side * 2, z(0.78), z(1.56), maroon, MAT_STONE);
  g.box(f, (r0 + r1) / 2, 0, r1 - r0 + 0.06, side * 2 + 0.08, z(1.56), z(1.72), cream, MAT_STONE);
  g.box(f, (r0 + r1) / 2, 0, r1 - r0 - 0.1, side * 2 - 0.12, z(1.72), z(2.5), lamp, MAT_EMISSIVE);
  const panes = Math.round((r1 - r0) / 0.62);
  for (let i = 0; i <= panes; i++) for (const s of [-1, 1])
    g.box(f, r0 + 0.05 + (i * (r1 - r0 - 0.1)) / panes, s * (side - 0.04), 0.11, 0.1, z(1.72), z(2.5), cream, MAT_STONE);
  for (const x of [r0, r1]) for (const y of [-1.12, -0.42, 0.42, 1.12]) g.box(f, x, y, 0.1, 0.12, z(1.72), z(2.5), cream, MAT_STONE);
  // The letter board under the roof runs the whole length.
  g.box(f, 0, 0, long - 0.3, side * 2 + 0.02, z(2.5), z(2.78), maroon, MAT_STONE);
  const eave = side + 0.16, roof = shade(cream, 0.92);
  for (const s of [-1, 1])
    g.panel(f, [-half, s * eave, z(2.78)], [half, s * eave, z(2.78)], [half - 0.3, s * 0.62, z(3.02)], [-half + 0.3, s * 0.62, z(3.02)], roof, MAT_STONE);
  for (const s of [-1, 1])
    g.panel(f, [s * half, -eave, z(2.78)], [s * half, eave, z(2.78)], [s * (half - 0.3), 0.62, z(3.02)], [s * (half - 0.3), -0.62, z(3.02)], roof, MAT_STONE);
  g.box(f, 0, 0, long - 0.9, 1.22, z(2.95), z(3.22), shade(lamp, 0.62), MAT_EMISSIVE);
  g.box(f, 0, 0, long - 0.7, 1.45, z(3.22), z(3.39), roof, MAT_STONE);
  // Open ends: posts, benches that face the street, the dash and its lamp.
  for (const e of both ? [-1, 1] : [1]) {
    const from = e > 0 ? r1 : -r0, to = half - 0.12;
    for (let i = 1; i <= 3; i++) for (const s of [-1, 1]) {
      const [x, y] = [e * (from + ((to - from) * i) / 3), s * (side - 0.08)];
      g.cylinder(f, x, y, 0.035, 0.035, z(0.78), 0.035, 0.035, z(2.5), 5, [0.6, 0.47, 0.24], MAT_STEEL);
    }
    const mid = (e * (from + to - 0.7)) / 2, deep = to - from - 1.3;
    for (const s of [-1, 1]) {
      g.box(f, mid, s * 0.72, deep, 0.46, z(0.95), z(1.18), wood, MAT_STONE);
      board(mid - deep / 2, mid + deep / 2, s * 0.46, s * 0.46, 1.18, 1.75, shade(wood, 1.2));
    }
    board(e * to, e * to, -1.05, 1.05, 0.78, 1.66, maroon);
    g.box(f, e * to, 0, 0.14, 2.16, z(1.66), z(1.74), cream, MAT_STONE);
    g.cylinder(f, e * (to + 0.12), 0, 0.15, 0.15, z(1.2), 0.15, 0.15, z(1.46), 8, lamp, MAT_EMISSIVE);
    g.strutLngLat(world(e * (to - 0.75), 0, 0.8), world(e * (to - 0.95), 0, 2.1), 0.04, iron, MAT_STEEL);
  }
  if (!both) {
    board(-half + 0.1, -half + 0.1, -1.05, 1.05, 0.78, 1.5, maroon);
    for (const s of [-1, 1]) g.cylinder(f, -half + 0.12, s * 1.05, 0.035, 0.035, z(1.5), 0.035, 0.035, z(2.5), 5, [0.6, 0.47, 0.24], MAT_STEEL);
  }
}
