import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Gates E, F and G of the Downtown San Francisco Ferry Terminal behind the
 * Ferry Building, rebuilt by ROMA Design Group from 2018 to 2020. Known: floats
 * and gangways from OpenStreetMap; covered steel truss gangways 105 feet long
 * and 15 feet wide; two canopies with solar panels, 125 by 20 feet, along the
 * promenade between the gates; ferries of the Hydrus class, 135 feet long and
 * 38 feet wide, for 400 people. Guessed: heights, the trusses, the shelter on
 * each float, the boats' decks and paint, and which berths are taken.
 */
export const ferryGates: typeof LANDMARK_BUILDERS = [["Downtown Ferry Terminal", gates], ["Ferry at Gate F", (g) => ferry(g, 0)], ["Ferry at Gate G", (g) => ferry(g, 1)]];

const steel: RGB = [0.46, 0.49, 0.5];
const deck: RGB = [0.37, 0.36, 0.34];
const lamp: RGB = [0.95, 0.8, 0.56];
const white: RGB = [0.68, 0.69, 0.7];
const navy: RGB = [0.08, 0.15, 0.24];

const TURN = 36.2;
const floats: Point[] = [[79.45, 12.05], [108.55, -28.25], [138.5, -68.75]];
const shore: [Point, Point][] = [[[35.1, -20.3], [63.1, 0.3]], [[64.2, -60.9], [92.1, -40.5]], [[93.7, -101.5], [122, -80.7]]];

function gates(g: GeoBuilder) {
  const f = g.frame(-122.3925, 37.795, 0);
  const world = (w: LocalFrame, p: Vec3): Vec3 => [...g.lngLatAt(w, p[0], p[1]), p[2]];
  floats.forEach(([x, y], n) => {
    const o = g.frame(...g.lngLatAt(f, x, y), TURN);
    // The float, its fenders and the piles that hold it against the tide.
    g.box(o, 0, 0, 40.4, 13, -1, 1.35, shade(steel, 0.6), MAT_STONE, deck, MAT_STONE);
    for (const s of [-1, 1]) {
      g.box(o, 0, s * 6.92, 39, 0.5, 0.3, 1.15, [0.1, 0.1, 0.11], MAT_STONE);
      for (const px of [-15, 15.5]) {
        g.cylinder(o, px, s * 5.4, 0.5, 0.5, -3, 0.5, 0.5, 6.4, 12, shade(steel, 0.75), MAT_STEEL);
        g.cylinder(o, px, s * 5.4, 0.58, 0.58, 6.4, 0.05, 0.05, 7.1, 12, white, MAT_STEEL);
      }
      for (let i = 0; i < 9; i++) g.box(o, -18 + i * 4.5, s * 6.2, 0.35, 0.3, 1.35, 1.85, shade(steel, 0.5), MAT_STEEL);
    }
    // Gate E keeps the taller shelter that was measured before the rebuilding.
    const [wide, high] = n ? [5, 5.1] : [6.6, 7.7];
    for (const px of [-13, -6.5, 0, 6.5]) for (const s of [-1, 1]) g.cylinder(o, px, s * (wide / 2 - 0.35), 0.14, 0.14, 1.35, 0.14, 0.14, high, 8, steel, MAT_STEEL);
    g.box(o, -3.2, 0, 24, wide + 1, high, high + 0.3, white, MAT_STEEL);
    g.box(o, -3.2, 0, 22.5, 0.5, high - 0.14, high - 0.02, lamp, MAT_EMISSIVE);
    for (const s of [-1, 1]) {
      const y0 = s * (wide / 2 - 0.1);
      for (let i = 0; i < 6; i++) g.panel(o, [-14.3 + i * 3.75, y0, 1.9], [-10.8 + i * 3.75, y0, 1.9], [-10.8 + i * 3.75, y0, high - 0.5], [-14.3 + i * 3.75, y0, high - 0.5], [0.15, 0.19, 0.21], MAT_STONE);
    }

    // The gangway: a roofed truss that slopes down to the float.
    const { wall, span } = along(g, f, ...shore[n]);
    const [half, tall] = n ? [2.3, 3.3] : [2.75, 4.7], end = span + 1.5;
    const fall = (at: number) => 3.55 - (1.95 * at) / end;
    g.panel(wall, [0, -half, fall(0)], [end, -half, fall(end)], [end, half, fall(end)], [0, half, fall(0)], deck, MAT_STONE);
    g.panel(wall, [0, -half - 0.3, fall(0) + tall], [end, -half - 0.3, fall(end) + tall], [end, half + 0.3, fall(end) + tall], [0, half + 0.3, fall(0) + tall], white, MAT_STEEL);
    g.panel(wall, [1, -0.3, fall(1) + tall - 0.3], [end - 1, -0.3, fall(end - 1) + tall - 0.3], [end - 1, 0.3, fall(end - 1) + tall - 0.3], [1, 0.3, fall(1) + tall - 0.3], lamp, MAT_EMISSIVE);
    for (const s of [-1, 1]) {
      const at = (x0: number, up: number, inside = 0): Vec3 => world(wall, [x0, s * (half - inside), fall(x0) + up]);
      g.strutLngLat(at(0, 0), at(end, 0), 0.2, steel, MAT_STEEL);
      g.strutLngLat(at(0, tall - 0.15), at(end, tall - 0.15), 0.17, steel, MAT_STEEL);
      g.strutLngLat(at(0, 1.1), at(end, 1.1), 0.06, steel, MAT_STEEL);
      const bays = 11;
      for (let i = 0; i <= bays; i++) {
        const x0 = (i * end) / bays;
        g.strutLngLat(at(x0, 0), at(x0, tall - 0.15), 0.09, steel, MAT_STEEL);
        if (i < bays) g.strutLngLat(at(i % 2 ? x0 : x0 + end / bays, 0, 0.2), at(i % 2 ? x0 + end / bays : x0, tall - 0.15, 0.2), 0.115, steel, MAT_STEEL);
      }
    }
    // The gate itself, a frame with a light over the way in.
    for (const s of [-1, 1]) g.box(wall, -0.5, s * (half + 0.55), 0.6, 0.6, -0.5, 8.1, steel, MAT_STEEL);
    g.box(wall, -0.5, 0, 0.7, half * 2 + 1.9, 8.1, 8.8, steel, MAT_STEEL);
    g.panel(wall, [-0.92, -half + 0.3, 6.9], [-0.92, half - 0.3, 6.9], [-0.92, half - 0.3, 7.7], [-0.92, -half + 0.3, 7.7], lamp, MAT_EMISSIVE);
  });
  // The promenade on piles that joins the gates.
  const edge: Point[] = [
    [10, -14], [-8, -32], [30, -63], [64, -101], [51, -134], [78, -115.8], [84.7, -123], [89.7, -119.3], [85.9, -112.2], [96.5, -104.4], [92, -97.6], [81.4, -106.2],
    [58.3, -74.4], [66.7, -63], [62.3, -57], [51.6, -64.6], [28.3, -32], [37.3, -22.6], [33, -16.8], [21.8, -24.7],
  ];
  g.prism(f, edge, -0.4, 3.25, shade(deck, 0.7), MAT_STONE, deck, MAT_STONE);
  // Two canopies with solar panels shelter the queues on the promenade.
  for (const [a, b] of [[[52, -65], [29.4, -34]], [[59.4, -75.3], [82, -106]]] as [Point, Point][]) {
    const { wall, span } = along(g, f, a, b), depth = a[0] === 52 ? -2.55 : 2.55, low = 7;
    const tilt = (v: number) => low + 0.75 + 0.18 * v;
    g.panel(wall, [0, depth - 2.6, tilt(-2.6) - 0.22], [span, depth - 2.6, tilt(-2.6) - 0.22], [span, depth + 2.6, tilt(2.6) - 0.22], [0, depth + 2.6, tilt(2.6) - 0.22], white, MAT_STEEL);
    const cells = 19;
    for (let i = 0; i < cells; i++) for (const v of [-2.5, -0.8, 0.9]) {
      const [l, r] = [(i * span) / cells + 0.06, ((i + 1) * span) / cells - 0.06];
      g.panel(wall, [l, depth + v, tilt(v)], [r, depth + v, tilt(v)], [r, depth + v + 1.6, tilt(v + 1.6)], [l, depth + v + 1.6, tilt(v + 1.6)], shade([0.07, 0.1, 0.17], 0.8 + 0.4 * noise(i, v)), MAT_STEEL);
    }
    for (let i = 0; i < 7; i++) {
      const x = 1 + (i * (span - 2)) / 6;
      g.cylinder(wall, x, depth, 0.17, 0.17, 3.2, 0.13, 0.13, low + 0.5, 8, steel, MAT_STEEL);
      g.strutLngLat(world(wall, [x, depth, low - 1]), world(wall, [x, depth + 2.2, tilt(2.2) - 0.3]), 0.115, steel, MAT_STEEL);
      g.strutLngLat(world(wall, [x, depth, low - 1]), world(wall, [x, depth - 2.2, tilt(-2.2) - 0.3]), 0.115, steel, MAT_STEEL);
    }
  }
}

/** A catamaran of the Hydrus class, tied up along the far side of its float. */
function ferry(g: GeoBuilder, at: number) {
  const f = g.frame(-122.3925, 37.795, 0), float = g.frame(...g.lngLatAt(f, ...floats[at + 1]), TURN);
  const o = g.frame(...g.lngLatAt(float, at ? 3 : 1, at ? -13 : 13), at ? TURN + 180 : TURN);
  const glass: RGB = [0.1, 0.12, 0.14];
  for (const s of [-1, 1]) {
    const y = s * 4.1;
    g.prism(o, [[-20.4, y - 1.55], [12.5, y - 1.55], [17.4, y - 1], [20.6, y], [17.4, y + 1], [12.5, y + 1.55], [-20.4, y + 1.55]], -0.6, 1.25, navy, MAT_STONE, navy, MAT_STONE);
    g.prism(o, [[-20.6, y - 1.65], [12.6, y - 1.65], [17.6, y - 1.1], [21, y], [17.6, y + 1.1], [12.6, y + 1.65], [-20.6, y + 1.65]], 1.25, 2.3, white, MAT_STONE, white, MAT_STONE);
  }
  g.prism(o, [[-20.2, -5.5], [13, -5.5], [17.4, -4], [17.4, 4], [13, 5.5], [-20.2, 5.5]], 1.7, 2.5, shade(white, 0.92), MAT_STONE, [0.4, 0.42, 0.43], MAT_STONE);
  // Two decks of cabin, each a white wall with one long band of windows.
  const cabin = (x0: number, x1: number, y: number, z0: number, z1: number, rake: number) => {
    const wall = (z: number): Vec3[] => { const lean = (rake * (z - z0)) / (z1 - z0); return [[x0, -y, z], [x1 - lean, -y, z], [x1 + 1.4 - lean, 0, z], [x1 - lean, y, z], [x0, y, z]]; };
    const levels = [z0, z0 + 0.85, z1 - 0.45, z1].map(wall);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) {
      const [a, b] = [levels[k], levels[k + 1]], n = (i + 1) % 5;
      if (k !== 1) { g.panel(o, a[i], a[n], b[n], b[i], white, MAT_STONE); continue; }
      const long = Math.hypot(a[n][0] - a[i][0], a[n][1] - a[i][1]), parts = Math.max(1, Math.round(long / 1.9));
      const mix = (p: Vec3, q: Vec3, t: number) => p.map((v, j) => v + (q[j] - v) * t) as unknown as Vec3;
      for (let j = 0; j < parts; j++) {
        const [t, u] = [j / parts + 0.035, (j + 1) / parts - 0.035], v = noise(j + i * 7 + at * 3, z0);
        g.panel(o, mix(a[i], a[n], t), mix(a[i], a[n], u), mix(b[i], b[n], u), mix(b[i], b[n], t), v < 0.72 ? shade(lamp, 0.45 + 0.4 * v) : glass, v < 0.72 ? MAT_EMISSIVE : MAT_STONE);
        g.panel(o, mix(a[i], a[n], u), mix(a[i], a[n], Math.min(1, u + 0.07)), mix(b[i], b[n], Math.min(1, u + 0.07)), mix(b[i], b[n], u), white, MAT_STONE);
      }
    }
    g.flatPoly(o, wall(z1).map(([px, py]): Point => [px, py]), z1, white, MAT_STONE);
  };
  cabin(-14.5, 12.5, 5, 2.5, 5, 1.1);
  g.box(o, -4.4, 0, 31, 10.9, 5, 5.25, white, MAT_STONE, [0.42, 0.44, 0.45], MAT_STONE);
  cabin(-7, 7.8, 4.2, 5.25, 7.5, 1.6);
  g.box(o, -1.2, 0, 17, 9, 7.5, 7.72, white, MAT_STONE);
  cabin(1.4, 5.6, 2.5, 7.72, 9.7, 0.9);
  g.box(o, 3, 0, 6.2, 5.8, 9.7, 9.9, white, MAT_STONE);
  // Seats in the open on the upper deck, a rail, funnels and the mast.
  for (let i = 0; i < 4; i++) g.box(o, -17.4 + i * 2.5, 0, 0.7, 7.6, 5.25, 5.95, navy, MAT_STONE);
  const world = (p: Vec3): Vec3 => [...g.lngLatAt(o, p[0], p[1]), p[2]];
  for (const s of [-1, 1]) {
    g.strutLngLat(world([-19.6, s * 5.3, 6.3]), world([-7, s * 5.3, 6.3]), 0.05, white, MAT_STEEL);
    for (let i = 0; i <= 5; i++) g.strutLngLat(world([-19.6 + i * 2.52, s * 5.3, 5.2]), world([-19.6 + i * 2.52, s * 5.3, 6.3]), 0.04, white, MAT_STEEL);
    g.box(o, -10.2, s * 4.5, 2.4, 1.1, 5.25, 8.3, navy, MAT_STONE);
  }
  g.strutLngLat(world([-19.6, -5.3, 6.3]), world([-19.6, 5.3, 6.3]), 0.05, white, MAT_STEEL);
  g.cylinder(o, 1.6, 0, 0.16, 0.16, 9.9, 0.07, 0.07, 14.6, 6, white, MAT_STEEL);
  g.box(o, 1.6, 0, 0.3, 2.6, 12.2, 12.4, white, MAT_STEEL);
  g.box(o, 1.6, 0, 0.35, 0.35, 14.6, 14.95, lamp, MAT_EMISSIVE);
}
