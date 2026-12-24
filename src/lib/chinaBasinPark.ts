import type { Point } from "./catalog";
import { BEDS, BENCHES, DECK, DOGS, GRASS, LAWN, PARK, PAVING, RIDE, SAND, TERRACES, TRAIL, TREES, WOOD } from "./chinaBasinPlan";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";
import { sides, turned, wider } from "./walls";

/**
 * China Basin Park: SCAPE for the Giants and Tishman Speyer, opened in April
 * 2024. Known: a sculpted lawn that slopes down to the bay as a natural
 * amphitheatre, over a pavilion with the restrooms; a sand beach, tidal
 * shelves, a grove, a plaza under strings of lights, a dog run, a garden that
 * takes in the rain, and the Bay Trail round the edge. (The statue of Willie
 * McCovey is in willieMaysPlaza.ts.) OpenStreetMap maps every outline, tree
 * and bench (chinaBasinPlan.ts), the ramp and the walls. Guesses: how high the
 * lawn is, the lamps, where the strings of lights hang, and the shrubs.
 */
export const chinaBasinPark: typeof LANDMARK_BUILDERS = [["China Basin Park", build]];

const concrete: RGB = [0.5, 0.48, 0.45], asphalt: RGB = [0.27, 0.27, 0.28], wood: RGB = [0.42, 0.32, 0.23], sand: RGB = [0.6, 0.53, 0.4];
const grass: RGB = [0.155, 0.24, 0.105], soil: RGB = [0.25, 0.24, 0.16], wall: RGB = [0.56, 0.53, 0.48], tan: RGB = [0.55, 0.46, 0.33];
const steel: RGB = [0.42, 0.44, 0.45], glow: RGB = [1, 0.82, 0.55], line: RGB = [0.72, 0.7, 0.62];
/** The lowest ground, clear of the rise in the terrain, the paths, and the deck over the pavilion. */
const LOW = 1, FLAT = LOW + 0.16, TOP = 5;
/** The ramp up to the deck over the restrooms, from the plaza. */
const RAMP: Point[] = [[0, 39.2], [12, 41.2], [24, 44.6], [36, 49.4], [42, 52], [41.4, 54.6], [38.5, 55.2], [31, 54], [23.6, 53.1], [20, 52.6]];

const inside = ([x, y]: Point, ring: Point[]) => ring.reduce((hit, [ax, ay], i) => {
  const [bx, by] = ring[(i + 1) % ring.length];
  return ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay) ? !hit : hit;
}, false);
const along = (path: Point[]) => {
  let far = 0;
  return path.map((p, i) => (far += i ? Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0));
};

function build(g: GeoBuilder) {
  const f = g.frame(-122.388674, 37.775769);
  const noise = (k: number) => Math.abs(Math.sin(k * 78.233 + 2.3) * 43758.5453) % 1;

  // The ground rises between what is known to be low and what is known to be high.
  const climb = along(RAMP), rise = climb.map((d) => FLAT + 0.2 + (TOP - FLAT - 0.2) * Math.min(1, (d / climb[climb.length - 1]) * 1.04));
  const fixed: Vec3[] = [
    ...TRAIL.map(([x, y]): Vec3 => [x, y, LOW + 0.5]),
    ...DECK.map(([x, y]): Vec3 => [x, y, TOP]),
    ...RAMP.map(([x, y], i): Vec3 => [x, y, rise[i]]),
    ...([[20, 35], [30, 33], [40, 32], [46, 39], [56, 41], [64, 43], [72, 50], [79, 57], [81, 58], [88, 63], [98, 70], [50, 40], [60, 90], [80, 93], [102, 80], [60, 60], [75, 72]] as Point[]).map(([x, y]): Vec3 => [x, y, LOW + (x === 60 && y === 60 ? 1.5 : x === 75 && y === 72 ? 0.9 : x > 78 && x < 82 && y < 60 ? 0.05 : 0.3)]),
  ];
  const ground = (x: number, y: number) => {
    let sum = 0, all = 0;
    for (const [px, py, z] of fixed) {
      const weight = 1 / ((x - px) ** 2 + (y - py) ** 2 + 0.3) ** 1.6;
      sum += weight * z;
      all += weight;
    }
    return sum / all;
  };
  const flat = (ring: Point[], z: number, col: RGB, mat: number) => g.deck(f, ring, z, col, mat);
  /** A little in from its edge, so that a kerb of the ground below shows. */
  const raised = (ring: Point[], z: number, col: RGB, mat: number, side = wall) => g.prism(f, wider(ring, -0.24), LOW - 0.1, LOW + z, side, MAT_STONE, col, mat);
  /** A shaped piece of ground: cut small enough for its slopes to read. */
  const shaped = (outline: Point[], col: RGB, mat: number) => {
    const ring = turned(outline), rows = 4.5, xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y);
    const cut = (piece: Point[], axis: 0 | 1, at: number, keep: 1 | -1) => piece.flatMap((p, i) => {
      const q = piece[(i + 1) % piece.length], [a, b] = [(p[axis] - at) * keep, (q[axis] - at) * keep];
      const meet = (): Point => { const t = a / (a - b); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
      return a >= 0 ? (b >= 0 ? [p] : [p, meet()]) : b > 0 ? [meet()] : [];
    });
    for (let x = Math.min(...xs); x < Math.max(...xs); x += rows) {
      const strip = cut(cut(ring, 0, x, 1), 0, x + rows, -1);
      for (let y = Math.min(...ys); y < Math.max(...ys); y += rows) {
        const cell = cut(cut(strip, 1, y, 1), 1, y + rows, -1);
        for (let i = 2; i < cell.length; i++) {
          const [a, b, c] = [cell[0], cell[i - 1], cell[i]];
          if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 0.02)
            g.tri(f, [...a, ground(...a)], [...b, ground(...b)], [...c, ground(...c)], col, mat);
        }
      }
    }
  };

  g.prism(f, turned(PARK), -3, LOW, wall, MAT_STONE, concrete, MAT_PAVING);
  for (const ring of PAVING) flat(ring, FLAT, concrete, MAT_PAVING);
  flat(TRAIL, LOW + 0.33, asphalt, MAT_STONE);
  raised(WOOD, 0.53, wood, MAT_STONE, wood);
  GRASS.forEach((ring, i) => flat(ring, LOW + (i ? 0.36 : 0.72), grass, MAT_FOLIAGE));
  raised(DOGS, 0.53, tan, MAT_STONE);
  for (const ring of TERRACES) raised(ring, 0.53, tan, MAT_PAVING);
  shaped(LAWN, grass, MAT_FOLIAGE);

  // The beach falls to the water, with rocks along its foot.
  flat(SAND, LOW + 0.32, sand, MAT_STONE);
  const shore: Point[] = [[-71, 88.3], [-62, 89.4], [-40, 91.6], [-22, 95], [-6, 96], [10, 98], [17, 99], [22, 98]];
  const shoreAt = along(shore);
  for (let i = 0, d = 0; d < shoreAt[shoreAt.length - 1]; d += 0.9 + noise(i), i++) {
    const k = Math.max(1, shoreAt.findIndex((s) => s >= d)), t = (d - shoreAt[k - 1]) / (shoreAt[k] - shoreAt[k - 1]);
    const [x, y] = [0, 1].map((n) => shore[k - 1][n] + (shore[k][n] - shore[k - 1][n]) * t);
    boulder(g, f, x, y + 1.2 * noise(i + 40) - 0.4, 0.5 + 0.7 * noise(i + 80), i);
  }

  // Dashes down the middle of the Bay Trail.
  const ride = along(RIDE);
  const spot = (path: Point[], far: number[], d: number, off = 0): Point => {
    const k = Math.max(1, far.findIndex((s) => s >= d)), t = (d - far[k - 1]) / (far[k] - far[k - 1]), [a, b] = [path[k - 1], path[k]], long = far[k] - far[k - 1];
    return [a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / long) * off, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / long) * off];
  };
  const end = ride[ride.length - 1];
  for (let d = 1; d < end - 3; d += 5) {
    const [a, b, c, e] = [spot(RIDE, ride, d, 0.07), spot(RIDE, ride, d, -0.07), spot(RIDE, ride, d + 2, -0.07), spot(RIDE, ride, d + 2, 0.07)];
    if (inside(a, TRAIL)) g.panel(f, [...a, LOW + 0.51], [...b, LOW + 0.51], [...c, LOW + 0.51], [...e, LOW + 0.51], line, MAT_STONE);
  }
  for (let d = 6; d < end - 3; d += 17) {
    // By the edge of the trail that has more ground beside it.
    const by = [3, -3].map((off) => spot(RIDE, ride, d, off)).find((p) => inside(p, TRAIL));
    if (by) lamp(by, LOW + 5.2);
  }
  function lamp([x, y]: Point, high: number) {
    g.cylinder(f, x, y, 0.09, 0.09, -0.2, 0.06, 0.06, high, 5, steel);
    g.box(f, x, y, 0.5, 0.5, high, high + 0.17, glow, MAT_EMISSIVE, steel, MAT_STEEL);
  }

  // The pavilion, its deck, and the ramp that curls up to it.
  g.prism(f, turned(DECK), -0.5, TOP + 0.05, wall, MAT_STONE, wood, MAT_STONE);
  const house: Point[] = [[8.3, 47.3], [13, 49.2], [12, 61.2], [11.8, 63.9], [7.3, 61.4]];
  g.prism(f, wider(house, -0.2), -0.5, TOP + 0.05, wood, MAT_STONE, wood, MAT_STONE);
  sides(g, f, house).forEach((s) => {
    if (s.long < 3) return;
    // Slats of wood, and a door between lamps every few metres.
    for (let u = 0.2; u < s.long - 0.2; u += 0.42) s.fin(u, u + 0.16, 0.02, 0.24, 0.1, TOP - 0.2, u % 1.2 < 0.6 ? wood : tan);
    if (s.long > 10) for (let u = 2; u < s.long - 2; u += 3.4) s.rect(u, u + 1.1, 0.42, FLAT, LOW + 2.4, glow, MAT_EMISSIVE);
    for (let u = 0; u < s.long; u += 1.5) s.rect(u, u + 0.06, -0.2, TOP, TOP + 1.05, steel, MAT_STEEL);
    s.rect(0, s.long, -0.17, TOP + 1.05, TOP + 1.12, steel, MAT_STEEL);
  });
  RAMP.slice(1).forEach((b, i) => {
    const a = RAMP[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const edge = (p: Point, k: number, side: number): Vec3 => {
      const before = RAMP[Math.max(0, k - 1)], after = RAMP[Math.min(RAMP.length - 1, k + 1)], l = Math.hypot(after[0] - before[0], after[1] - before[1]);
      return [p[0] - ((after[1] - before[1]) / l) * 1.35 * side, p[1] + ((after[0] - before[0]) / l) * 1.35 * side, rise[k] + 0.42];
    };
    const [p, q, r, s] = [edge(a, i, 1), edge(a, i, -1), edge(b, i + 1, -1), edge(b, i + 1, 1)];
    if (long > 0.5) g.panel(f, p, q, r, s, concrete, MAT_PAVING);
    for (const [m, n] of [[p, s], [q, r]]) g.panel(f, [m[0], m[1], -0.3], [n[0], n[1], -0.3], n, m, wall, MAT_STONE);
  });

  // Planting beds: the one beside the ramp climbs with it.
  let seed = 0;
  BEDS.forEach((ring, k) => {
    const high = ring.some(([x, y]) => Math.hypot(x + 1.4, y - 43.5) < 1.5) || ring.some(([x, y]) => Math.hypot(x - 24, y - 40.8) < 0.5);
    if (high) shaped(ring, soil, MAT_FOLIAGE);
    else raised(ring, 0.53, soil, MAT_FOLIAGE);
    const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y);
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 2.1) for (let y = Math.min(...ys); y < Math.max(...ys); y += 2.1) {
      const p: Point = [x + 1.6 * noise(++seed), y + 1.6 * noise(seed + 0.4)];
      if (inside(p, ring)) tuft(g, f, p, high ? ground(...p) : LOW + 0.45, 0.55 + 0.6 * noise(seed + 0.7), seed, k);
    }
  });
  TREES.forEach((p, i) => {
    const [x, y] = p, onLawn = inside(p, LAWN) || BEDS.some((ring) => inside(p, ring));
    // Cypresses frame the lawn; the grove by the plaza is lower and rounder.
    if (x > 30) cypress(g, f, p, i, ground(x, y));
    else tree(g, f, p, i, x < -20 ? 0.72 : 0.62, onLawn ? ground(x, y) - 0.1 : FLAT);
  });
  BENCHES.forEach(([x, y], i) => {
    const at = g.frame(...g.lngLatAt(f, x, y), i > 2 ? -10 : 65);
    g.box(at, 0, 0, 2.2, 0.55, LOW, LOW + 0.75, wood, MAT_STONE);
  });
  for (const [x, y] of [[121.4, 55], [125, 53], [129, 51.8], [133, 50.5]]) {
    const at = g.frame(...g.lngLatAt(f, x, y), 80);
    g.box(at, 0, 0, 1.9, 0.75, LOW + 0.75, LOW + 0.95, wood, MAT_STONE);
    g.box(at, 0, 0, 0.2, 0.5, LOW, LOW + 0.75, steel, MAT_STEEL);
    for (const side of [-0.85, 0.85]) g.box(at, 0, side, 1.9, 0.32, LOW, LOW + 0.5, wood, MAT_STONE);
  }

  // The dog run's fence.
  sides(g, f, DOGS).forEach((s) => {
    for (let u = 0; u < s.long; u += 0.9) s.rect(u, u + 0.07, 0.05, LOW + 0.3, LOW + 1.5, steel, MAT_STEEL);
    s.rect(0, s.long, 0.08, LOW + 1.5, LOW + 1.58, steel, MAT_STEEL);
  });

  // Strings of lights over the plaza.
  const masts: Point[] = [[-22, 62], [-19, 43], [-2, 64], [1, 46.5]];
  for (const p of masts) g.cylinder(f, ...p, 0.14, 0.14, -0.2, 0.08, 0.08, 8.6, 6, steel);
  for (const [i, j] of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]) {
    const [a, b] = [masts[i], masts[j]], bulbs = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.25);
    for (let k = 1; k < bulbs; k++) {
      const t = k / bulbs, z = 8.4 - 6.4 * t * (1 - t) - (i + j) * 0.05;
      const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      for (const turn of [0, 1]) g.panel(f, [x - 0.11 * (1 - turn), y - 0.11 * turn, z], [x + 0.11 * (1 - turn), y + 0.11 * turn, z], [x + 0.11 * (1 - turn), y + 0.11 * turn, z + 0.24], [x - 0.11 * (1 - turn), y - 0.11 * turn, z + 0.24], glow, MAT_EMISSIVE);
    }
  }
}

type Frame = ReturnType<GeoBuilder["frame"]>;

/** A clump of grasses or low scrub; each bed has its own green. */
function tuft(g: GeoBuilder, f: Frame, [x, y]: Point, z: number, size: number, seed: number, bed: number) {
  const n = (k: number) => Math.abs(Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1, sides_ = 5;
  const col: RGB = [0.16 + 0.12 * n(1) + (bed % 3) * 0.04, 0.24 + 0.08 * n(2), 0.11 + 0.06 * n(3)], h = size * (0.7 + 0.8 * n(4));
  const at = (ring: number, k: number): Vec3 => {
    const t = ((k + ring * 0.5) / sides_) * 2 * Math.PI, r = size * [0.75, 0.95][ring] * (0.75 + 0.5 * n(5 + ring * 5 + (k % sides_)));
    return [x + Math.cos(t) * r, y + Math.sin(t) * r, z + h * [0, 0.5][ring]];
  };
  for (let k = 0; k < sides_; k++) {
    g.panel(f, at(0, k), at(0, k + 1), at(1, k + 1), at(1, k), col, MAT_FOLIAGE);
    g.tri(f, at(1, k), at(1, k + 1), [x, y, z + h], col, MAT_FOLIAGE);
  }
}

/** A Monterey cypress: a dark trunk that leans, and flat clouds of leaf. */
function cypress(g: GeoBuilder, f: Frame, [x, y]: Point, i: number, ground: number) {
  const n = (k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233 + x) * 43758.5453) % 1, high = 6.5 + 3.5 * n(1), bend = 0.8 * (n(2) - 0.2);
  g.cylinder(f, x, y, 0.3, 0.3, ground - 1, 0.14, 0.14, ground + high * 0.75, 5, [0.27, 0.23, 0.19]);
  for (let c = 0; c < 4; c++) {
    const a = c * 2.3 + 6 * n(3), away = c === 3 ? 0 : 1.1 + 0.8 * n(4 + c), cx = x + Math.cos(a) * away + bend, cy = y + Math.sin(a) * away;
    const z = ground + high * (0.45 + 0.17 * c), r = (2.3 - 0.35 * c) * (0.85 + 0.3 * n(9 + c)), col: RGB = [0.1 + 0.03 * n(14 + c), 0.19 + 0.05 * n(18 + c), 0.12];
    const at = (ring: number, k: number): Vec3 => {
      const t = (k / 7) * 2 * Math.PI + ring, w = r * [0.45, 1, 0.7][ring] * (0.8 + 0.4 * n(20 + c * 21 + ring * 7 + (k % 7)));
      return [cx + Math.cos(t) * w, cy + Math.sin(t) * w, z + r * [-0.18, 0.05, 0.4][ring]];
    };
    for (let k = 0; k < 7; k++) {
      for (let ring = 0; ring < 2; ring++) g.panel(f, at(ring, k), at(ring, k + 1), at(ring + 1, k + 1), at(ring + 1, k), col, MAT_FOLIAGE);
      g.tri(f, at(2, k), at(2, k + 1), [cx, cy, z + r * 0.56], col, MAT_FOLIAGE);
    }
  }
}

function boulder(g: GeoBuilder, f: Frame, x: number, y: number, size: number, seed: number) {
  const n = (k: number) => Math.abs(Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1, tone = 0.34 + 0.16 * n(1), col: RGB = [tone, tone * 0.98, tone * 0.93];
  const at = (ring: number, k: number): Vec3 => {
    const t = ((k + ring * 0.4) / 5) * 2 * Math.PI, r = size * [1, 0.62][ring] * (0.7 + 0.5 * n(3 + ring * 5 + (k % 5)));
    return [x + Math.cos(t) * r, y + Math.sin(t) * r, ring ? LOW + 0.1 + size * (0.6 + 0.2 * n(12 + (k % 5))) : -0.4];
  };
  for (let k = 0; k < 5; k++) {
    g.panel(f, at(0, k), at(0, k + 1), at(1, k + 1), at(1, k), col, MAT_STONE);
    g.tri(f, at(1, k), at(1, k + 1), [x, y, LOW + 0.15 + size * 0.85], col, MAT_STONE);
  }
}
