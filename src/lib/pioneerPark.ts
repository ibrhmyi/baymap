import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

// Metres from Coit Tower along its own axes, then height above the sea on
// the map's terrain. The first trees are mapped one by one; the rest fill
// the woodland OpenStreetMap outlines on the slope, clear of the paths.
const trees = [
  [-43, 75, 79], [-42, 61, 80], [-33, 36, 81], [-25, 15, 85], [-14, -47, 82], [-27, -23, 81],
  [22, 17, 85], [28, -32, 83], [15, -45, 84], [-25, 91, 78], [-36, 86, 79], [-6, 95, 79], [10,
  85, 75], [24, 79, 69], [32, 64, 76], [5, 104, 60], [30, 117, 31], [31, 91, 53], [80, 111, 32],
  [68, 90, 52], [105, 94, 19], [123, 78, 14], [101, 69, 36], [56, 116, 29], [47, 92, 52], [28,
  106, 40], [65, 105, 41], [-31, 74, 85], [-13, 90, 81], [-16, 20, 88], [-21, 7, 87], [-33, 4,
  80], [-41, 16, 76],
];
const woodland = [
  [12, 119, 41], [-47, 44, 75], [-29, 45, 85], [-38, 43, 80], [-16, 80, 86], [29, 42, 80], [20,
  47, 85], [5, 19, 89], [39, 119, 28], [14, 129, 35], [37, 102, 43], [-40, 24, 77], [40, 129,
  20], [-1, 126, 56], [-1, 85, 83], [36, 77, 67], [-36, 67, 84], [52, 128, 19], [11, 110, 47],
  [39, 23, 75], [28, 23, 82], [24, -40, 83], [-24, 37, 85], [-2, 116, 61], [-14, 104, 72], [39,
  -47, 79], [59, 96, 48], [32, 124, 26], [-29, -12, 81], [36, 14, 78], [22, 55, 84], [-17, -4,
  89], [19, 67, 84], [30, 51, 80], [18, -15, 87], [-12, -20, 89], [47, 106, 39], [25, 129, 25],
  [39, -15, 81], [-23, -35, 81], [-8, -53, 81], [-23, 82, 84], [-3, 109, 66], [43, 85, 59], [20,
  98, 47], [32, 32, 78], [-36, 57, 84], [-42, 53, 79], [12, 94, 60], [-25, 69, 87], [21, 86,
  62], [16, 77, 78], [-2, -42, 86], [58, 88, 55], [5, 79, 84], [-15, -28, 87], [41, 64, 72],
  [-49, 85, 75], [1, -49, 84], [38, -2, 80], [16, -1, 87], [19, 116, 36], [24, -25, 85], [12,
  11, 88], [23, 38, 84], [-46, 95, 72], [-54, 71, 74], [55, 76, 63], [-30, 104, 70], [-28, 61,
  87], [25, 71, 77], [48, 119, 27], [8, -55, 81], [40, 6, 78], [41, -22, 80], [8, -38, 88],
  [-19, 27, 87], [5, 94, 70], [56, 103, 41], [-60, 77, 71], [-47, 68, 77], [-10, -34, 87], [-29,
  23, 82], [-15, -12, 89], [-39, 101, 71], [-55, 60, 73], [19, 108, 40], [-20, 97, 75], [-30,
  -5, 82], [47, 78, 65], [6, 126, 47], [40, 95, 50], [39, 110, 36], [19, -8, 86], [29, 98, 46],
  [-7, 81, 86], [41, 57, 73], [20, -33, 86], [60, 122, 24], [-51, 50, 74],
];

export function buildPioneerPark(g: GeoBuilder) {
  const f = g.frame(-122.40583, 37.80238, 9.2);
  trees.forEach(([x, y, z], i) => tree(g, f, [x, y], i, 1.15, z));
  woodland.forEach(([x, y, z], i) => tree(g, f, [x, y], i + 40, 0.95, z));
  circle(g, f);
  stairs(g, f);
}

const concrete: RGB = [0.58, 0.56, 0.52], pale: RGB = [0.68, 0.66, 0.61], iron: RGB = [0.13, 0.14, 0.15];
const lamp: RGB = [1, 0.77, 0.43];
const FLOOR = 87.2;

/**
 * The end of Telegraph Hill Boulevard: a road around a flower bed, bays for
 * cars and a walk along the edge of the hill, as OpenStreetMap maps them. The
 * bronze Columbus left its pedestal in 2020, so it stands empty. The bays, the
 * parked cars and the lamps are guesses.
 */
function circle(g: GeoBuilder, f: LocalFrame) {
  const [cx, cy] = [-5.2, 54.2], tau = 2 * Math.PI;
  const at = (r: number, a: number): [number, number] => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  g.cylinder(f, cx, cy, 22, 23, 80, 19.6, 19.6, FLOOR, 64, concrete, MAT_STONE, [0.15, 0.155, 0.165]);
  // The boulevard comes in from the south-east.
  const gate = -0.93, open = 0.24, from = gate + open, to = gate + tau - open;
  g.arcBand(f, cx, cy, 19.4, 21.9, from, to, FLOOR - 3, FLOOR + 0.16, 72, concrete, MAT_STONE, pale);
  g.arcBand(f, cx, cy, 21.7, 22.1, from + 0.1, to - 0.75, FLOOR - 3, FLOOR + 1.05, 60, concrete, MAT_STONE, pale);
  // The middle: a kerb, flowers and the bare pedestal on its step.
  g.arcBand(f, cx, cy, 4.05, 4.4, 0, tau, FLOOR - 0.2, FLOOR + 0.42, 40, concrete, MAT_STONE, pale);
  g.cylinder(f, cx, cy, 4.22, 4.22, FLOOR - 0.2, 4.22, 4.22, FLOOR + 0.22, 40, concrete, MAT_FOLIAGE, [0.16, 0.25, 0.12]);
  for (let i = 0; i < 46; i++) {
    const [x, y] = at(2.2 + 1.5 * ((i * 0.618) % 1), i * 2.45);
    const color: RGB = [[0.62, 0.2, 0.16], [0.74, 0.55, 0.2], [0.22, 0.34, 0.15], [0.52, 0.28, 0.42]][i % 4] as RGB;
    g.cylinder(f, x, y, 0.3, 0.3, FLOOR + 0.22, 0.14, 0.14, FLOOR + 0.62, 5, color, MAT_FOLIAGE, color, MAT_FOLIAGE);
  }
  g.cylinder(f, cx, cy, 1.4, 1.4, FLOOR, 1.4, 1.4, FLOOR + 0.55, 24, concrete, MAT_STONE, pale);
  g.box(f, cx, cy, 1.5, 1.5, FLOOR + 0.5, FLOOR + 2.7, pale, MAT_STONE, concrete);
  g.box(f, cx, cy, 1.8, 1.8, FLOOR + 2.7, FLOOR + 2.95, pale, MAT_STONE, concrete);

  const bays = 34, first = from + 0.12, turn = (to - 0.12 - first) / bays;
  for (let i = 0; i <= bays; i++) {
    const a = first + i * turn, [c, s] = [Math.cos(a), Math.sin(a)];
    const p = (r: number, o: number): Vec3 => [cx + r * c - o * s, cy + r * s + o * c, FLOOR + 0.17];
    g.panel(f, p(14.4, -0.06), p(19.2, -0.06), p(19.2, 0.06), p(14.4, 0.06), [0.55, 0.56, 0.56], MAT_STONE);
    if (i < bays && (i * 7) % 11 < 6) car(g, f, at(16.9, a + turn / 2), a + turn / 2, i);
  }
  for (let i = 0; i < 6; i++) {
    const [x, y] = at(20.6, from + ((i + 0.5) / 6) * (to - from));
    g.cylinder(f, x, y, 0.13, 0.13, FLOOR + 0.1, 0.07, 0.07, FLOOR + 3.9, 6, iron, MAT_STEEL);
    g.cylinder(f, x, y, 0.16, 0.16, FLOOR + 3.9, 0.26, 0.26, FLOOR + 4.45, 8, lamp, MAT_EMISSIVE, iron, MAT_STEEL);
  }
  // A coin telescope at the view to the Golden Gate.
  g.cylinder(f, -25, 54, 0.07, 0.07, FLOOR, 0.07, 0.07, FLOOR + 1.35, 6, iron, MAT_STEEL);
  g.box(f, -25.1, 54, 0.5, 0.26, FLOOR + 1.35, FLOOR + 1.7, [0.3, 0.33, 0.36], MAT_STEEL);
}

function car(g: GeoBuilder, f: LocalFrame, spot: [number, number], angle: number, i: number) {
  const b = g.frame(...g.lngLatAt(f, ...spot), 9.2 + (angle * 180) / Math.PI);
  const paint = [[0.3, 0.31, 0.33], [0.44, 0.44, 0.42], [0.09, 0.1, 0.12], [0.3, 0.08, 0.07], [0.11, 0.17, 0.27]][i % 5] as RGB;
  g.box(b, 0, 0, 4.2, 1.7, FLOOR + 0.3, FLOOR + 0.85, paint, MAT_STEEL);
  g.frustum(b, -0.15, 0, 2.7, 1.6, FLOOR + 0.85, 1.7, 1.4, FLOOR + 1.45, [0.06, 0.07, 0.08], MAT_STEEL, 0, paint);
  for (const x of [-1.3, 1.3]) g.box(b, x, 0, 0.62, 2.04, FLOOR, FLOOR + 0.6, [0.03, 0.03, 0.03]);
}

/** From the terrace down to the circle: two short flights, then one to each side of a wall. */
function stairs(g: GeoBuilder, f: LocalFrame) {
  const x = -2.4, half = 2.2, rise = 0.23, tread = 0.42;
  let z = 92.9, y = 17.9;
  const tone = (i: number) => (i % 2 ? concrete : pale);
  const floor = (deep: number, i: number) => {
    g.panel(f, [x - half, y, z], [x + half, y, z], [x + half, y + deep, z], [x - half, y + deep, z], tone(i), MAT_STONE);
    y += deep;
  };
  const down = () => {
    g.panel(f, [x + half, y, z - rise], [x - half, y, z - rise], [x - half, y, z], [x + half, y, z], concrete, MAT_STONE);
    z -= rise;
  };
  for (const deep of [1.4, 2.6]) {
    floor(deep, 0);
    for (let i = 1; i < 8; i++) { down(); floor(tread, i); }
    down();
  }
  const low = y;
  floor(2.2, 0);
  for (const s of [-1, 1]) {
    // Two cheek walls, the upper one the higher, each with a lamp at its end.
    for (const [from, to, top] of [[17.7, 22.3, 93.8], [22.5, low, z + 1.4]]) {
      g.box(f, x + s * (half + 0.2), (from + to) / 2, 0.4, to - from, 84, top, concrete, MAT_STONE, pale);
      g.box(f, x + s * (half + 0.2), to - 0.4, 0.3, 0.3, top, top + 0.55, lamp, MAT_EMISSIVE, iron, MAT_STEEL);
    }
    for (let i = 0; i < 9; i++) {
      const top = z - rise * (i + 1), a = x + s * (half + tread * i), b = a + s * tread;
      g.panel(f, [a, low, top], [a, low + 2.2, top], [a, low + 2.2, top + rise], [a, low, top + rise], concrete, MAT_STONE);
      g.panel(f, [a, low, top], [b, low, top], [b, low + 2.2, top], [a, low + 2.2, top], tone(i + 1), MAT_STONE);
    }
  }
  g.box(f, x, low + 2.4, 11.8, 0.4, 84, z + 1.05, concrete, MAT_STONE, pale);
}
