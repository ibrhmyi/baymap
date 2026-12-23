import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_GLASS_MOD, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * South Beach Harbor, the marina behind the ballpark's scoreboard. Known:
 * docks A to G, all their fingers, the walk along the shore, the breakwater and
 * the ballpark's ferry landing, from OpenStreetMap; about 700 slips for boats
 * from 26 feet (California State Parks). Guessed: which slips are taken, by a
 * sailing or a motor boat, the lamps, and the ferry waiting for the game to end.
 */
export const southBeachHarbor: typeof LANDMARK_BUILDERS = [["South Beach Harbor", build]];

/**
 * A dock's middle at its first and last finger, how many fingers it has, and
 * how far they reach to the north and to the south.
 */
const docks = [
  { x: [238.6, 472.1], y: [270.4, 267.3], fingers: 21, north: 15.4, south: 14.4 },
  { x: [236.9, 466.5], y: [217.4, 213.8], fingers: 23, north: 13.6, south: 13.2 },
  { x: [236.1, 466.1], y: [168.3, 164.8], fingers: 23, north: 12.6, south: 12.2 },
  { x: [234.4, 461.5], y: [124.8, 121.5], fingers: 26, north: 11.2, south: 11.4 },
  { x: [233.6, 461.2], y: [83.8, 80.5], fingers: 26, north: 10.8, south: 11.4 },
  { x: [233.1, 455.5], y: [44.2, 41], fingers: 27, north: 9.8, south: 9.9 },
  { x: [232.4, 420.7], y: [7.5, 5.1], fingers: 23, north: 9.6, south: 9.9 },
];
const walk: Point[] = [[222.4, -6.2], [222.7, 7.6], [223.4, 44.3], [223.3, 83.9], [224, 124.9], [224.7, 168.5], [225.4, 217.5], [226, 270.6], [226.6, 312.2]];
const breakwater: Point[] = [[412.5, -56.6], [498.1, 26.1], [502.4, 32.5], [504.4, 38.4], [505.1, 45.9], [508.2, 365.9]];

const planks: RGB = [0.44, 0.43, 0.41];
const pile: RGB = [0.27, 0.26, 0.25];
const lamp: RGB = [1, 0.82, 0.58];
const hulls: RGB[] = [[0.78, 0.79, 0.8], [0.74, 0.75, 0.75], [0.8, 0.79, 0.76], [0.13, 0.18, 0.3], [0.7, 0.72, 0.74], [0.2, 0.24, 0.27]];
const covers: RGB[] = [[0.13, 0.22, 0.42], [0.1, 0.28, 0.27], [0.4, 0.38, 0.34], [0.36, 0.1, 0.1]];

function build(g: GeoBuilder) {
  const f = g.frame(-122.389915, 37.778358, 5);
  const run = (a: Point, b: Point, wide: number, z0: number, z1: number, color = planks, top = color) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const r = g.frame(...g.lngLatAt(f, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), 5 + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
    g.box(r, 0, 0, length, wide, z0, z1, color, MAT_STONE, top);
  };
  for (let i = 1; i < walk.length; i++) run(walk[i - 1], walk[i], 2.4, -0.4, 0.62);
  // Rubble below, a level crest above.
  g.prism(f, along(breakwater, 3.25), -2, 0.9, [0.24, 0.24, 0.24], MAT_STONE, [0.24, 0.24, 0.24], MAT_STONE);
  g.prism(f, along(breakwater, 1.3), 0.95, 2.4, [0.34, 0.34, 0.33], MAT_STONE, [0.34, 0.34, 0.33], MAT_STONE);

  docks.forEach(({ x, y, fingers, north, south }, d) => {
    run([224.1 + y[0] / 85, y[0]], [x[1] + 1, y[1]], 2, -0.4, 0.6);
    for (let i = 0; i < fingers; i++) {
      const t = i / (fingers - 1), fx = x[0] + (x[1] - x[0]) * t, fy = y[0] + (y[1] - y[0]) * t;
      for (const [side, reach] of [[1, north], [-1, south]]) {
        run([fx, fy + side * 1.05], [fx, fy + side * reach], 1.1, -0.35, 0.4);
        g.cylinder(f, fx, fy + side * (reach + 0.45), 0.2, 0.2, -2, 0.2, 0.2, 2.9, 5, pile, MAT_STONE);
        for (const e of [-1, 1]) {
          // The last finger of a dock ends it: nothing ties up beyond.
          if (i === fingers - 1 && e > 0) continue;
          const n = hash(d * 997 + i * 4 + (side > 0 ? 2 : 0) + (e > 0 ? 1 : 0));
          if (n < 0.17) continue;
          const long = Math.min(reach + 0.4, 7.9 + (reach - 6) * (0.45 + 0.5 * hash(n * 991)));
          boat(g, f, fx + e * (0.85 + long * 0.155), fy + side * (1.5 + long / 2), side * (n > 0.6 ? 1 : -1), long, n);
        }
      }
      if (i % 3 === 1) {
        g.cylinder(f, fx, fy, 0.09, 0.09, 0.6, 0.09, 0.09, 1.5, 3, pile, MAT_STEEL);
        g.box(f, fx, fy, 0.28, 0.28, 1.5, 1.78, lamp, MAT_EMISSIVE);
      }
    }
  });
  ferry(g, f);
}

/** The outline of a strip that reaches `half` to either side of a line, mitred. */
function along(line: Point[], half: number): Point[] {
  const edge = (s: number) => line.map(([x, y], i): Point => {
    const way = [line[i - 1], line[i], line[i + 1]].filter(Boolean);
    const normals = way.slice(1).map(([u, v], k) => {
      const [dx, dy] = [u - way[k][0], v - way[k][1]], l = Math.hypot(dx, dy);
      return [dy / l, -dx / l];
    });
    const [nx, ny] = [0, 1].map((k) => normals.reduce((sum, n) => sum + n[k], 0));
    const m = (s * half * normals.length) / (nx * nx + ny * ny);
    return [x + nx * m, y + ny * m];
  });
  return [...edge(1), ...edge(-1).reverse()];
}

const hash = (n: number) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

/** A moored boat lying along y, its bow towards `bow`. */
function boat(g: GeoBuilder, f: LocalFrame, x: number, y: number, bow: number, long: number, n: number) {
  const wide = long * 0.145, sails = hash(n * 577) > 0.3;
  const color = hulls[Math.floor(hash(n * 311) * hulls.length)];
  const deck = sails ? 1.05 : 1.35;
  const at = (u: number, v: number): Point => [x + u * wide, y + v * bow * (long / 2)];
  g.prism(f, [at(-0.72, -1), at(0.72, -1), at(1, -0.1), at(0.72, 0.5), at(0, 1), at(-0.72, 0.5), at(-1, -0.1)], -0.2, deck, color, MAT_STONE, [0.62, 0.61, 0.58], MAT_STONE);
  if (!sails) {
    g.box(f, x, y - bow * long * 0.03, wide * 1.35, long * 0.42, deck, deck + 1.35, [0.72, 0.73, 0.74], MAT_GLASS_MOD, [0.76, 0.77, 0.77]);
    g.box(f, x, y - bow * long * 0.08, wide * 1.15, long * 0.24, deck + 1.35, deck + 2.3, [0.76, 0.77, 0.77]);
    return;
  }
  const mast = y + bow * long * 0.08, high = deck + long * (1.12 + 0.16 * hash(n * 71));
  g.box(f, x, y + bow * long * 0.04, wide * 0.95, long * 0.3, deck, deck + 0.5, [0.76, 0.76, 0.75], MAT_STONE);
  g.cylinder(f, x, mast, 0.1, 0.1, deck, 0.06, 0.06, high, 3, [0.74, 0.75, 0.76], MAT_STEEL);
  // The mainsail lies on the boom under its cover.
  const lay = (u: number, z: number): Vec3 => [...g.lngLatAt(f, x, mast - bow * long * u), z];
  g.strutLngLat(lay(0.02, deck + 1.35), lay(0.36, deck + 1.25), 0.17, covers[Math.floor(hash(n * 193) * covers.length)], MAT_STONE);
  const spread = wide * 0.62;
  g.box(f, x, mast, spread * 2, 0.24, deck + (high - deck) * 0.56, deck + (high - deck) * 0.56 + 0.22, [0.7, 0.71, 0.72], MAT_STEEL);
}

/** The game-day ferry at the ballpark's own float. */
function ferry(g: GeoBuilder, f: LocalFrame) {
  g.box(f, 242.7, -35.8, 19, 9, -0.5, 1.1, [0.36, 0.38, 0.4], MAT_STONE, planks);
  g.box(f, 242.7, -35.8, 12, 5.4, 4.1, 4.4, [0.5, 0.53, 0.55], MAT_STEEL);
  for (const x of [237.2, 248.2]) for (const y of [-38, -33.6]) g.cylinder(f, x, y, 0.13, 0.13, 1.1, 0.13, 0.13, 4.15, 6, pile, MAT_STEEL);
  for (const x of [235, 250.4]) g.cylinder(f, x, -41, 0.45, 0.45, -2, 0.45, 0.45, 5, 10, pile, MAT_STEEL);
  g.ramp(f, 208.2, 233.2, -36.2, 2.4, [3.2, 3.5], [1.15, 1.45], [0.5, 0.53, 0.55], MAT_STEEL);
  g.box(f, 203.5, -35.2, 9, 8, -1, 3.45, [0.42, 0.41, 0.4], MAT_STONE, planks);

  const white: RGB = [0.8, 0.81, 0.82];
  const o = g.frame(...g.lngLatAt(f, 243, -47.2), 5);
  for (const s of [-1, 1]) {
    const y = s * 3.9;
    g.prism(o, [[-21, y - 1.3], [15, y - 1.3], [22, y], [15, y + 1.3], [-21, y + 1.3]], -0.4, 1.5, [0.14, 0.24, 0.32], MAT_STONE, white, MAT_STONE);
  }
  g.prism(o, [[-20.6, -5.2], [14, -5.2], [19, -3], [19, 3], [14, 5.2], [-20.6, 5.2]], 1.72, 2.5, white, MAT_STONE, white, MAT_STONE);
  g.box(o, -3, 0, 31, 9.4, 2.5, 5, [0.74, 0.77, 0.8], MAT_GLASS_MOD, white);
  g.box(o, -3, 0, 33, 10.2, 5, 5.35, white);
  g.box(o, -1.6, 0, 22, 7.6, 5.35, 7.7, [0.74, 0.77, 0.8], MAT_GLASS_MOD, white);
  g.box(o, -1.6, 0, 24, 8.4, 7.7, 8, white);
  g.box(o, 7.2, 0, 4.4, 5, 8, 10.2, [0.6, 0.66, 0.72], MAT_GLASS_MOD, white);
  g.cylinder(o, 4, 0, 0.13, 0.13, 8, 0.07, 0.07, 14.4, 5, white, MAT_STEEL);
  for (const [z, w, l] of [[4.55, 9.8, 29], [7.25, 8, 20]]) for (const s of [-1, 1])
    g.panel(o, [-3 - l / 2, (s * w) / 2, z], [-3 + l / 2, (s * w) / 2, z], [-3 + l / 2, (s * w) / 2, z + 0.16], [-3 - l / 2, (s * w) / 2, z + 0.16], lamp, MAT_EMISSIVE);
}
