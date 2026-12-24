import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { along, bar, grow, noise, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { tree } from "./planting";

/**
 * Yerba Buena Gardens, opened in October 1993, and the Moscone Center as it
 * was rebuilt by SOM and Mark Cavagnero in 2019. Known: "Revelation", the
 * memorial to Martin Luther King Jr. (Houston Conwill, Estella Majoza, Joseph
 * De Pace), is a waterfall 50 feet wide and about 20 feet high with a walk
 * behind it, lit from its pool; the terrace above holds the Sister Cities
 * Garden. Moscone South is 95 feet high, a clear horizontal form floating over
 * a transparent ground floor, framed in white metal with fritted glass, its
 * back stepped down to 57 feet in terraces. Moscone North is about 54 feet.
 * The east bridge is closed, hung from its roof on rods; Keith Haring's "Three
 * Dancing Figures" (enamelled aluminium, 3.5 m) stands at Third and Howard.
 * Ponds, paths, terrace, stage and trees are where OpenStreetMap has them.
 * Moscone South stands on the outline of the listed building, so that both
 * are one. Guessed: the low halls' fronts, the bays of the glass, the figures' colours and poses, the planting.
 */
export const yerbaBuena: typeof LANDMARK_BUILDERS = [
  ["Yerba Buena Gardens", gardens],
  ["Moscone North", north],
  ["Moscone South", south],
  ["Moscone South", lowHalls],
  ["Three Dancing Figures", haring],
];

const frame = (g: GeoBuilder) => g.frame(-122.4023, 37.7848, 45);
const granite: RGB = [0.4, 0.385, 0.37];
const paving: RGB = [0.36, 0.35, 0.33];
const white: RGB = [0.74, 0.75, 0.76];
const water: RGB = [0.1, 0.17, 0.2];
const lamp: RGB = [0.95, 0.76, 0.5];
const TERRACE = 6.2;

// The ground every 10 m from (-80, -40), in metres over the garden's middle.
const ground = rolling(-80, -40, 10, [
  [0.2, 0.2, 0.4, 0, 0, -0.1, -0.1, -0.4, -0.2, 0.1, 0.4, 0.1, -0.2],
  [0.9, 0.5, 0.5, 0.5, -0.1, 0.1, -0.1, -0.1, 0.2, 0.5, 0.8, 0.5, -0.2],
  [1.9, 2, 0.8, 0.5, 0.5, 0.2, 0.1, 0.1, 0.2, 0.6, 1, 0.9, 0.5],
  [2.2, 2.9, 2.5, 1.2, 0.9, 0.5, 0.1, 0, 0.4, 0.4, 0.4, 0.4, -0.1],
  [2.5, 2.5, 2, 1.8, 0.8, 0.2, 0.1, 0, 0.4, 0.6, 0.6, 0.2, -0.1],
  [1.9, 2.2, 2.2, 1.9, 0.9, 0.1, 0, 0, 0.6, 0.9, 0.9, 0.5, -0.4],
  [1.8, 1.8, 2.4, 2, 0.9, 0.1, 0, 0.2, 0.2, 0.9, 1.4, 0.2, -0.1],
  [1.1, 1.8, 2, 1.9, 0.8, 0.1, 0, 0.2, 0.8, 0.9, 0.9, 0.5, -0.4],
  [1, 1, 1.6, 1.6, 0.9, 0.4, 0, 0.5, 1, 1, 0.9, 0.2, 0],
  [0.9, 1.1, 0.6, 1.1, 0.8, 0.4, 0.2, 0.5, 1.4, 0.9, 0.5, 0.5, -0.2],
  [0.6, 0.6, 0.6, 0, 0.6, 0.2, 0.2, 0.1, 0.8, 0.5, 0.5, -0.1, -0.2],
  [0.1, 0.1, -0.2, 0, 0, -0.1, -0.1, 0, 0.1, 0.4, 0.1, 0, -0.2],
  [-0.2, -0.6, -0.5, -0.8, -0.6, -0.9, -0.8, -1.1, -0.5, -1.2, -0.5, -0.6, -1],
]);
const height = (x: number, y: number) => ground(x, y) + 0.4;

/** The walk round the great lawn, and the smaller ring by the stage. */
const walk: Point[] = [
  [-69.6, 22.7], [-65.4, 13.1], [-60, 4.6], [-53.2, -1.4], [-45.2, -6.5], [-34.4, -10.2], [-21.2, -11.3], [-3.5, -10.8], [10.6, -8.9],
  [17.4, -0.6], [24.6, 10.1], [28.7, 16.9], [31.1, 28.9], [30.5, 39.3], [29.6, 44], [26.1, 50.8], [21.6, 56], [16.7, 60.7], [10.8, 64.6], [4.1, 67.3],
  [-9.6, 70.4], [-19, 71.1], [-35.4, 69.4], [-42.3, 67], [-49.9, 62.8], [-57.5, 56.5], [-64, 47.5], [-67.2, 40.3], [-69, 32.2],
];
const inner: Point[] = [[30.9, 33.1], [9.9, 33.9], [3.2, 32.9], [-0.7, 30.7], [-3.5, 27.7], [-5.4, 24.6], [-6, 21], [-5.4, 15.9], [-4, 12.7], [-0.3, 8.9], [3.1, 7], [9.5, 6], [14.6, 7.6], [20.8, 5.4]];
const lawn: Point[] = [
  [-67.4, 23], [-63.4, 14.2], [-58.2, 6.1], [-51.9, 0.5], [-44.3, -4.4], [-34, -8], [-21.1, -9.1], [-3.8, -8.6], [9.6, -6.9], [15.4, 0.4], [18.6, 4.3],
  [14, 5.5], [9.4, 4], [2.4, 5], [-1.6, 7.3], [-5.6, 11.4], [-7.3, 15.2], [-8, 21], [-7.3, 25.4], [-5.1, 29], [-1.9, 32.3], [2.6, 34.8], [9.9, 35.9], [28.9, 35.2],
  [27.6, 43.3], [24.4, 49.6], [20.2, 54.4], [15.5, 59], [9.8, 62.7], [3.5, 65.2], [-9.9, 68.2], [-19.1, 68.9], [-34.9, 67.2], [-41.3, 65], [-48.6, 61], [-55.9, 54.9], [-62.2, 46.3], [-65.2, 39.6], [-66.8, 31.9],
];
const court: Point[] = [[29.2, 31], [10, 31.8], [3.9, 30.9], [0.8, 29.1], [-1.7, 26.4], [-3.4, 23.6], [-3.9, 20.8], [-3.4, 16.6], [-2.2, 13.9], [1, 10.7], [3.9, 9.1], [9.3, 8.1], [14, 9.6], [18, 10], [22.8, 11.4], [26.7, 17.7]];
const trees: Point[] = [
  [-33.9, 64.8], [-41.1, 56], [-33.2, 49.6], [-41.5, 49.1], [-32.9, 42.8], [-44.5, 34.4], [-51.1, 45], [-59.5, 38.3], [-51.8, 37], [-46.9, 25.9],
  [-41.3, 22.7], [-52.4, 29.6], [-65.6, 31.4], [-49.3, 20.2], [-45.5, 14.8], [-56.4, 4.9], [-44.4, -11.9], [-38.4, -13.1], [35, 77.9], [26.2, 77.7],
  [-31.5, 77.3], [-40.4, 78.2], [39.8, 29], [39.7, 38.2], [15.3, 5.1], [22.3, 11.3], [19.5, 17.1], [23.7, 22.6], [15.3, 26.2], [24.7, 42.5],
  [1.3, 46.5], [15.1, 47.3], [10, 52.1], [-56.9, -28.1], [-64.7, -27.5], [-55.7, -2.4], [-49.5, -7], [-54.8, 22.7],
];
const terraceTrees: Point[] = [[6, -61.6], [0.5, -62.5], [-4.8, -62.3], [-17.9, -62], [-22.6, -62.1], [27.8, -50.3], [-39, -46], [-34, -38.5], [20, -40], [23.5, -47], [36.6, -47], [36.8, -35]];

/** A path between a line and the same line moved aside, on the ground. */
function path(g: GeoBuilder, f: LocalFrame, line: Point[], half: number, closed = true) {
  if (!closed)
    line = line.slice(1).reduce<Point[]>((all, b) => {
      const a = all.at(-1)!, steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4);
      for (let i = 1; i <= steps; i++) all.push([a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]);
      return all;
    }, [line[0]]);
  const n = line.length;
  const edge = (i: number, by: number): [number, number, number] => {
    const [a, b] = closed ? [line[(i + n - 1) % n], line[(i + 1) % n]] : [line[Math.max(0, i - 1)], line[Math.min(n - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = line[i % n];
    const [x, y] = [p[0] - ((b[1] - a[1]) / long) * by, p[1] + ((b[0] - a[0]) / long) * by];
    return [x, y, height(x, y) + (closed ? 0.2 : 0.4)];
  };
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const k = (i + 1) % n;
    g.panel(f, edge(i, half), edge(i, -half), edge(k, -half), edge(k, half), shade(paving, 0.94 + 0.12 * noise(i)), MAT_STONE);
  }
}

function gardens(g: GeoBuilder) {
  const f = frame(g);
  drape(g, f, lawn, height, [0.15, 0.25, 0.115], 6);
  drape(g, f, court, height, [0.17, 0.26, 0.12], 9);
  path(g, f, walk, 2.15);
  path(g, f, inner, 2);
  path(g, f, [[9.9, 34], [10.4, 48], [21.6, 56], [42.1, 71.5]], 1.3, false);
  path(g, f, [[-19, 71.1], [-18.8, 85.5]], 4, false);
  path(g, f, [[-49.9, 62.8], [-50.3, 84]], 1.6, false);
  g.cylinder(f, 9.6, 19.7, 6, 6, height(9.6, 19.7) - 1, 6, 6, height(9.6, 19.7) + 0.7, 24, granite, MAT_STONE, [0.5, 0.48, 0.45], MAT_STONE);
  trees.forEach((at, i) => tree(g, f, at, i, 0.86, height(...at) - 0.3));
  memorial(g, f);
}

function memorial(g: GeoBuilder, f: LocalFrame) {
  const [left, right] = [-28, -11.4];
  const stone = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, color = granite) =>
    g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, z0, z1, color, MAT_STONE, shade(color, 1.05), MAT_STONE);
  // The terrace: its front is broken by the walk behind the falling water.
  g.prism(f, [[-45.6, -57], [41.3, -57], [41.3, -25.5], [right + 1, -25.5], [right + 1, -29.4], [left - 1, -29.4], [left - 1, -25.5], [-45.6, -25.5]],
    -2.5, TERRACE, granite, MAT_STONE, shade(granite, 1.05), MAT_STONE);
  stone(left - 0.8, right + 0.8, -29.2, -25.2, TERRACE - 0.7, TERRACE, shade(granite, 0.9));
  // Rough piers of granite hold the fall on either side.
  for (const x of [left - 2.2, right + 0.2]) stone(x, x + 2, -26.4, -22.8, -1.5, TERRACE + 0.9, shade(granite, 1.1));
  // Glass panels with Dr. King's words shine along the walk.
  for (let i = 0; i < 12; i++) {
    const x = left + 0.9 + i * 1.28;
    g.panel(f, [x, -29.1, 1], [x + 1, -29.1, 1], [x + 1, -29.1, 3.6], [x, -29.1, 3.6], shade([0.62, 0.72, 0.7], 0.6 + 0.2 * noise(i)), MAT_EMISSIVE);
  }
  // The water: threads of white over dark, broken where the granite steps.
  const threads = 46, w = (right - left - 0.4) / threads;
  for (let i = 0; i < threads; i++) {
    const x = left + 0.2 + i * w, y = -24.7 + 0.22 * (i % 3);
    const steps = 5;
    for (let k = 0; k < steps; k++) {
      const [lo, hi] = [k, k + 1].map((n) => 0.4 + ((TERRACE - 0.35) * n) / steps);
      const y0 = y + (steps - k) * 0.06, y1 = y + (steps - k - 1) * 0.06;
      const bright = (0.34 + 0.4 * noise(i, k)) * (1.25 - k * 0.09);
      g.panel(f, [x, y0, lo], [x + w * 0.86, y0, lo], [x + w * 0.86, y1, hi], [x, y1, hi], [bright * 0.9, bright, bright * 1.06], MAT_EMISSIVE);
    }
    const foam = -24 + 0.5 * noise(i, 8);
    g.tri(f, [x - 0.2, foam, 0.4], [x + 0.6, foam + 0.1, 0.4], [x + 0.2, foam - 0.6 * noise(i, 4), 0.7 + 0.6 * noise(i, 9)], [0.6, 0.65, 0.68], MAT_EMISSIVE);
  }
  // The upper pool runs to the brink; three pools lie below.
  const brink = TERRACE + 0.25;
  g.flatPoly(f, [[25.1, -25.9], [-42.5, -25.9], [-33.7, -28.4], [-26.2, -30], [-16.1, -31], [-5, -31.3], [4.3, -30.3], [14.6, -28.3]].reverse() as Point[], brink, water, MAT_WATER);
  g.box(f, (left + right) / 2, -25.4, right - left, 1, TERRACE - 0.2, brink + 0.2, [0.5, 0.54, 0.56], MAT_STONE, water, MAT_WATER);
  const pool = (ring: Point[]) => g.prism(f, ring, -1.5, 0.42, shade(granite, 0.9), MAT_STONE, water, MAT_WATER);
  pool([[-28, -22.7], [-11.6, -22.7], [-11.2, -13], [-28, -13.1]]);
  pool([[-9.2, -15.6], [27.5, -15.2], [27.9, -8.4], [26.7, -8.3], [26.9, -12.3], [-9.2, -13.6]]);
  pool([[31.6, -16], [35.1, -16], [35.1, -10.7], [40.8, -10.7], [40.8, -7.2], [31.6, -7.1]]);
  // Steps from the lawn to the terrace at both ends.
  const down = g.frame(-122.4023, 37.7848, 225);
  stairs(g, down, [-41, -35.2], [18.2, 25.3], [0.2, TERRACE - 0.02], 20, granite);
  stairs(g, down, [46.4, 54.2], [35.6, 51], [0.5, TERRACE - 0.4], 24, granite);
  // The Sister Cities Garden: a long bench, beds and a roof to sit under.
  for (const [x0, x1, y0, y1] of [[-26.4, -11, -67.4, -58.7], [-7, 8.4, -69, -59.5], [15, 28, -51, -36], [-43.4, -29.5, -51, -34.5], [-24.6, -12, -51, -43.5], [-4, 9, -51, -43.5], [33.6, 40, -52, -30]])
    g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, TERRACE - 0.6, TERRACE + 0.5, granite, MAT_STONE, [0.17, 0.25, 0.13], MAT_FOLIAGE);
  for (let i = 0; i < 9; i++) {
    const x = -26 + i * 4.3, y = -40.6 - 1.6 * (1 - ((x + 8.8) / 17.8) ** 2);
    g.box(f, x, y, 3.9, 0.7, TERRACE - 0.1, TERRACE + 0.6, shade(granite, 1.15), MAT_STONE);
  }
  terraceTrees.forEach((at, i) => tree(g, f, at, i + 60, 0.62, TERRACE + 0.3));
  g.box(f, -4.2, -54.8, 109, 4.2, TERRACE + 4.2, TERRACE + 4.55, white, MAT_STEEL);
  for (let x = -56; x <= 48; x += 8) g.box(f, x, -54.8, 0.25, 0.25, x < -45 || x > 41 ? -1 : TERRACE - 0.2, TERRACE + 4.2, white, MAT_STEEL);
  for (const [x0, x1] of [[-60, -45.8], [41.5, 50.5]]) g.box(f, (x0 + x1) / 2, -54.9, x1 - x0, 3.6, TERRACE - 0.8, TERRACE - 0.1, white, MAT_STEEL, paving, MAT_STONE);
  for (let x = -44; x < 41; x += 1.7)
    if (x < left - 3 || x > right + 2.5) g.box(f, x, -25.7, 0.06, 0.06, TERRACE, TERRACE + 1.05, white, MAT_STEEL);
}

/** Glass in white metal: a pane for every bay and storey, some of them lit. */
function glazing(g: GeoBuilder, f: LocalFrame, a: Point, b: Point, z: number[], bay: number, bright: number, fritted = false) {
  const { wall, span } = along(g, f, a, b);
  const n = Math.max(1, Math.round(span / bay)), w = span / n;
  for (let i = 0; i < n; i++)
    for (let k = 0; k < z.length - 1; k++) {
      const v = noise(i + a[0], k + a[1]), on = v < bright;
      const tone: RGB = on ? shade(lamp, 0.42 + 0.3 * noise(k, i)) : fritted ? shade([0.42, 0.46, 0.5], 0.75 + 0.3 * v) : [0.15, 0.18, 0.21];
      g.panel(wall, [i * w + 0.08, 0, z[k] + 0.1], [(i + 1) * w - 0.08, 0, z[k] + 0.1], [(i + 1) * w - 0.08, 0, z[k + 1] - 0.1], [i * w + 0.08, 0, z[k + 1] - 0.1],
        tone, on ? MAT_EMISSIVE : MAT_STONE);
    }
  for (let i = 0; i <= n; i++) bar(g, wall, [i * w - 0.08, i * w + 0.08], [z[0], z.at(-1)!], 0.36, white, MAT_STEEL);
  for (const at of z) bar(g, wall, [0, span], [at - 0.12, at + 0.12], 0.2, white, MAT_STEEL);
}

function volume(g: GeoBuilder, f: LocalFrame, [x0, y0, x1, y1]: number[], z: number[], bay: number, bright: number, fritted = false) {
  const corners: Point[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 - 0.5, y1 - y0 - 0.5, z[0], z.at(-1)!, [0.12, 0.13, 0.14], MAT_STONE, [0.5, 0.51, 0.51], MAT_STONE);
  corners.forEach((p, i) => glazing(g, f, p, corners[(i + 1) % 4], z, bay, bright, fritted));
}

function north(g: GeoBuilder) {
  const f = frame(g), street = -1.2;
  // Cafes on the terrace, one at each end, and the hall on Howard Street.
  g.box(f, -8.6, -63.2, 74.4, 11.2, street - 2, 5.4, [0.5, 0.49, 0.47], MAT_STONE, paving, MAT_STONE);
  volume(g, f, [-45.5, -68.2, -26.9, -58.2], [5.7, 9.6], 2.6, 0.6);
  volume(g, f, [8.9, -68.2, 28.1, -58.2], [5.7, 9.6], 2.6, 0.6);
  volume(g, f, [-26.4, -76.4, 13.6, -69.7], [street - 0.4, 3.6, 9.4, 14.6], 3.3, 0.35);
  g.box(f, -6.4, -73.4, 43.5, 10.4, 14.75, 15.6, white, MAT_STEEL);
  volume(g, f, [25.9, -76.4, 40.1, -69.6], [street - 0.4, 3.6, 8.6], 3.4, 0.4);
}

function south(g: GeoBuilder) {
  const f = frame(g);
  // Heights are over the middle of the block, 2.2 m above Howard Street.
  const street = -2.2, top = 26.6, back = 15;
  volume(g, f, [-46.5, -148, 30, -116.5], [street - 0.6, 5.6], 4.2, 0.85);
  g.box(f, -8.2, -131.7, 82.4, 36.8, 5.7, 6.9, white, MAT_STEEL);
  volume(g, f, [-48.6, -150, 32.2, -114], [7.2, 14, 21, top], 3.4, 0.12, true);
  // The roof runs out over Howard Street and frames a terrace at the east end.
  g.box(f, -8.2, -131, 84, 40.6, top + 0.12, top + 1.1, white, MAT_STEEL, [0.56, 0.57, 0.57], MAT_STONE);
  g.box(f, -8.2, -111.4, 82, 0.35, top - 0.35, top, lamp, MAT_EMISSIVE);
  volume(g, f, [-48.6, -163.2, 32.2, -150.9], [1, 8, back - 0.6], 4, 0.12, true);
  g.box(f, -8.2, -156.8, 80, 11.6, back - 0.46, back + 0.1, white, MAT_STEEL, [0.4, 0.38, 0.34], MAT_STONE);
  for (let i = 0; i < 9; i++) g.box(f, -44 + i * 9, -160.2, 5.4, 1.6, back, back + 0.8, granite, MAT_STONE, [0.17, 0.25, 0.13], MAT_FOLIAGE);
  for (let i = 0; i < 4; i++) g.box(f, -36 + i * 18, -134, 9, 6, top + 1.1, top + 3, [0.48, 0.49, 0.5], MAT_STEEL);
  // The closed bridge to Moscone North hangs from a box girder on its roof.
  const [x0, x1, y0, y1] = [16.4, 21, -112.9, -77];
  g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 3.9, 4.5, white, MAT_STEEL);
  g.box(f, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + 1.2, y1 - y0, 8.1, 9.1, white, MAT_STEEL);
  glazing(g, f, [x0, y1], [x0, y0], [4.6, 8], 3, 0.8);
  glazing(g, f, [x1, y0], [x1, y1], [4.6, 8], 3, 0.8);
  // The open one, planted along its side, curves over to the children's garden.
  const way: Point[] = [[-67, -80], [-64.6, -92], [-61.8, -103], [-58, -115], [-55.6, -124]];
  const strip = (from: number, to: number, short = 0): Point[] => {
    const side = (by: number) => way.map((p, i): Point => {
      const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const back = i ? (i < way.length - 1 ? 0 : -short) : short;
      return [p[0] - ((b[1] - a[1]) * by - (b[0] - a[0]) * back) / long, p[1] + ((b[0] - a[0]) * by + (b[1] - a[1]) * back) / long];
    });
    return [...side(from), ...side(to).reverse()];
  };
  g.prism(f, strip(-2.8, 2.8), 4.3, 5.2, white, MAT_STEEL, paving, MAT_STONE);
  g.prism(f, strip(1.4, 2.5, 0.6), 5.1, 5.8, granite, MAT_STONE, [0.17, 0.26, 0.13], MAT_FOLIAGE);
  for (const by of [-2.8, 2.8]) {
    const rail = strip(by, by).slice(0, way.length);
    rail.slice(1).forEach((b, i) => {
      const a = rail[i];
      g.panel(f, [...a, 5.2], [...b, 5.2], [...b, 6.3], [...a, 6.3], [0.34, 0.39, 0.42], MAT_STEEL);
    });
  }
}

/**
 * The rest of Moscone South, over the measured outline and its 11.6 m: the
 * lobby along Howard Street, and the hall with the rounded glass end that
 * OpenStreetMap calls the ballroom. Their fronts are guesses that follow the
 * tall part: white metal, clear glass at the street, fritted glass above.
 */
function lowHalls(g: GeoBuilder) {
  // The ground under this model's middle is 3.5 m above that of the tall part.
  const f = frame(g), street = -5.7, first = street + 7.9, second = first + 1.4, deck = street + 11.6, dark: RGB = [0.12, 0.13, 0.14], pale: RGB = [0.5, 0.51, 0.51], z = [street - 0.6, first - 0.2];
  // The lobby carries the lines of the tall part on to Third Street.
  volume(g, f, [32.9, -161.7, 96.4, -127.6], z, 4.2, 0.7);
  g.box(f, 65, -145.1, 65, 38.4, first, first + 1.05, white, MAT_STEEL);
  g.box(f, 64.7, -145.1, 61.8, 33.4, first + 1.2, deck - 0.2, dark, MAT_STONE);
  for (const [a, b] of [[[33.4, -162], [96, -162]], [[96, -162], [96, -128.2]], [[96, -128.2], [33.4, -128.2]]] as [Point, Point][])
    glazing(g, f, a, b, [second, deck - 0.4], 3.4, 0.12, true);
  g.box(f, 65.4, -143.6, 66, 37, deck - 0.2, deck + 0.7, white, MAT_STEEL, pale, MAT_STONE);
  // The hall: outline from the north corner of its rounded end.
  const round: Point[] = [[93.4, -197.6], [96.6, -199.3], [99.8, -204.1], [101.8, -208.8], [103, -215.3], [102.7, -222.3], [100.4, -229.2], [95.8, -236.1], [93.4, -238.3]];
  const hall: Point[] = [[27.8, -274.6], [92.6, -274.6], [92.6, -238.3], ...round.slice(1, -1).reverse(), [92.6, -197.6], [92.6, -163.2], [47.8, -163.2], [47.8, -174], [27.8, -174]];
  g.prism(f, hall, street - 5, deck - 0.2, shade(white, 0.62), MAT_STONE, pale, MAT_STONE);
  const rim = grow(hall, 0.9);
  g.prism(f, rim, deck - 0.2, deck + 0.7, white, MAT_STEEL, pale, MAT_STONE);
  const drum = grow(hall, 0.35);
  drum.forEach((a, i) => {
    const b = drum[(i + 1) % drum.length], curve = i >= 2 && i < 2 + round.length - 1;
    if (curve) {
      glazing(g, f, a, b, z, 3.2, 0.8);
      glazing(g, f, a, b, [second, deck - 0.4], 3.2, 0.3, true);
    } else if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 15) {
      const { wall, span } = along(g, f, a, b);
      for (let x = 1.6; x < span; x += 3.2) bar(g, wall, [x - 0.09, x + 0.09], [street - 0.6, deck - 0.3], 0.42, white, MAT_STEEL);
      bar(g, wall, [0, span], [first, first + 0.8], 0.2, white, MAT_STEEL);
    }
  });
  // Skylights and plant, set back from the edge.
  for (let i = 0; i < 5; i++) {
    const y = -258 + i * 17;
    g.frustum(f, 60, y, 46, 4.6, deck + 0.7, 44, 2.6, deck + 2, white, MAT_STEEL, 0, [0.4, 0.46, 0.5]);
    if (i < 4) for (let k = 0; k < 3; k++) g.box(f, 42 + k * 15 + 4 * noise(i, k), y + 8.4, 6, 4, deck + 0.7, deck + 2.6 + noise(k, i), [0.46, 0.47, 0.48], MAT_STEEL);
  }
  for (let i = 0; i < 4; i++) g.box(f, 41 + i * 15, -158, 9.5, 2, deck + 0.7, deck + 1.4, granite, MAT_STONE, [0.17, 0.25, 0.13], MAT_FOLIAGE);
}

/** Three flat figures round one point, each with an arm and a leg up. */
function haring(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(frame(g), 103.5, -106.4), 20);
  g.cylinder(f, 0, 0, 3.1, 3.1, -0.6, 3.1, 3.1, 0.35, 24, [0.46, 0.46, 0.45], MAT_STONE, [0.5, 0.5, 0.49], MAT_STONE);
  const colors: RGB[] = [[0.62, 0.13, 0.11], [0.68, 0.53, 0.1], [0.11, 0.25, 0.52]];
  colors.forEach((color, i) => {
    const turn = (i * 2 * Math.PI) / 3, [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = (u: number, z: number, d: number): [number, number, number] => [...g.lngLatAt(f, u * c - (1.35 + d) * s, u * s + (1.35 + d) * c), z];
    const limb = (...points: Point[]) => points.slice(1).forEach((p, k) => g.strutLngLat(at(...points[k], k * 0.01), at(...p, k * 0.01), 0.2, color, MAT_STONE));
    limb([-0.55, 0.3], [-0.35, 1.1], [0, 1.75], [0.05, 2.6]);
    limb([0.9, 0.95], [0.75, 1.5], [0, 1.75]);
    limb([-1.05, 3.1], [-0.75, 2.45], [0.05, 2.55], [0.8, 2.75], [1.1, 3.35]);
    const head = g.frame(...g.lngLatAt(f, 0.1 * c - 1.35 * s, 0.1 * s + 1.35 * c), 20 + (turn * 180) / Math.PI);
    g.cylinder(head, 0, 0, 0.34, 0.2, 2.9, 0.34, 0.2, 3.55, 12, color, MAT_STONE, color, MAT_STONE);
  });
}
