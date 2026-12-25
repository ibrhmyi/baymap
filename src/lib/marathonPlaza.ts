import { along, litGlass, slab as slabOn } from "./buildingKit";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_MEADOW, MAT_PAVING, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { tree } from "./planting";

/**
 * Marathon Plaza, before the two towers of 303 Second Street. OpenStreetMap
 * maps its paths, steps, lawns, trees, both ends of the sculpture and the three
 * waters: a half round basin that spills down a channel to a round fountain.
 * Known: Jon Krawczyk's bronze "The Kilroy Three" (2010), three pieces, 75 feet
 * long, looping over the watercourse (SFGate); landscape pyramids cut down and
 * topped with small meadows, terraced grass, benches, a wooden trellis and
 * glass canopies at the lobbies (SFGate, Gensler). Guesses: how high each level
 * stands, the turns of the bronze, where the trellis and canopies are, and
 * how the lobbies behind them, reglazed in 2010 (Gensler), divide their glass.
 */
export const marathonPlaza: typeof LANDMARK_BUILDERS = [["Marathon Plaza", build]];

const paving: RGB = [0.5, 0.48, 0.45], kerb: RGB = [0.6, 0.58, 0.54], dark: RGB = [0.36, 0.35, 0.33];
const grass: RGB = [0.19, 0.3, 0.13], meadow: RGB = [0.3, 0.36, 0.17], leaf: RGB = [0.15, 0.25, 0.12];
const water: RGB = [0.1, 0.2, 0.25], foam: RGB = [0.72, 0.8, 0.84];
const wood: RGB = [0.42, 0.29, 0.19], bronze: RGB = [0.4, 0.31, 0.19], steel: RGB = [0.62, 0.64, 0.65];
const glow: RGB = [1, 0.8, 0.55], glass: RGB = [0.62, 0.77, 0.84];

/** Street, stage, terrace and the walk along the north shops. */
const STREET = 0.15, STAGE = 0.65, TERRACE = 1.15, WALK = 1.65;
const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function build(g: GeoBuilder) {
  // Metres east and north of the point the outline was read from.
  const f = g.frame(-122.395551, 37.785196);
  const slab = (ring: Point[], z: number, top = paving, mat = MAT_PAVING) =>
    g.prism(f, ring, -2.5, z, kerb, MAT_STONE, top, mat);
  slab([[-44.6, -1.6], [-44.6, 18.4], [-26.7, 18.4], [-26.7, -14.8], [1.9, -14.8], [1.9, -19.4], [11.4, -19.4], [11.4, -38.2], [-8, -38.2]], STREET);
  slab([[-24, -14.4], [1.8, -14.4], [1.8, 0], [-24, 0]], STAGE);
  slab([[-26, 0.3], [-24.9, 0.3], [-24.9, 1.36], [-9, 1.36], [-9, 2], [-3.2, 2], [-3.2, 12.75], [-26, 12.75]], TERRACE);
  slab(rect(-26, 13, 1.8, 18.4), WALK);

  steps(g, f, [-26.2, -13], [-24, -13], 2.2, STREET, STAGE);
  steps(g, f, [-26.2, -1.2], [-24, -1.2], 1.7, STREET, STAGE);
  steps(g, f, [-7.1, 0], [-7.1, 2], 1.7, STAGE, TERRACE);
  // Ramps: up the shop fronts from the street, and down the east side.
  const slope = (a: Vec3, b: Vec3, c: Vec3, d: Vec3) => g.panel(f, a, b, c, d, paving, MAT_PAVING);
  slope([-38, 15.7, STREET + 0.02], [-26, 15.7, WALK], [-26, 18.4, WALK], [-38, 18.4, STREET + 0.02]);
  g.panel(f, [-38, 15.7, -0.5], [-26, 15.7, -0.5], [-26, 15.7, WALK], [-38, 15.7, STREET + 0.02], kerb, MAT_STONE);
  slope([-0.6, 0, STAGE], [1.8, 0, STAGE], [1.8, 13, WALK], [-0.6, 13, WALK]);
  g.panel(f, [-0.6, 0, -0.5], [-0.6, 13, -0.5], [-0.6, 13, WALK], [-0.6, 0, STAGE], kerb, MAT_STONE);

  waters(g, f);

  // Two of the old pyramids, cut low: battered walls, a bench round the foot,
  // a meadow on top.
  mound(g, f, [[-37.2, -7.7], [-32.1, -13], [-27, -13], [-27, -2.5], [-37.2, -2.5]], STREET, 1.35);
  mound(g, f, rect(-23.2, -11.2, -19.6, -2.5), STAGE, 1.75);
  mound(g, f, rect(-14.4, -11.6, -2.4, -2.6), STAGE, 1.95);
  // Clipped beds round the edges.
  const bed = (ring: Point[], z: number, high = 0.55) => {
    g.prism(f, ring, z - 0.3, z + 0.42, kerb, MAT_STONE, dark, MAT_STONE);
    g.prism(f, inset(ring, 0.22), z + 0.3, z + 0.42 + high, leaf, MAT_FOLIAGE, leaf, MAT_FOLIAGE);
  };
  bed(rect(-23.8, 13.3, -4, 15.1), WALK - 0.1);
  bed(rect(-37.4, 0.4, -30.2, 14.9), STREET, 0.7);
  bed(rect(-6.7, -28.9, -2.9, -24.7), STREET, 0.35);
  bed(rect(-1.8, -29, 2.1, -24.8), STREET, 0.35);
  const trees: [Point, number, number][] = [
    [[-41.2, 14.7], 0.62, 0], [[-41.1, 9.8], 0.66, 0], [[-41.1, 4.9], 0.6, 0], [[-4.9, -27.1], 0.72, 0.5], [[0.1, -27.1], 0.7, 0.5],
    [[-34, 4], 0.6, 0.5], [[-33.6, 11.5], 0.68, 0.5],
  ];
  for (const [i, [at, size, ground]] of trees.entries()) tree(g, f, at, i, size, ground);

  sculpture(g, f);
  trellis(g, f);

  // Benches face the lawns.
  for (const [x, y, w, d, z] of [[-13.3, -13, 9, 0.5, STAGE], [-28.6, -0.9, 4, 0.5, STREET], [-20, 12.2, 8, 0.5, TERRACE], [-10, 12.2, 6, 0.5, TERRACE], [-3, -33, 7, 0.5, STREET]]) {
    g.box(f, x, y, w, d, z + 0.3, z + 0.46, wood);
    for (const [y0, k] of [[y - 0.17, 0], [y + 0.17, 1]]) {
      const face = (z0: number, z1: number, by: number, color: RGB, mat: number) =>
        g.panel(f, [x - w / 2 + by, y0, z0], [x + w / 2 - by, y0, z0], [x + w / 2 - by, y0, z1], [x - w / 2 + by, y0, z1], color, mat);
      face(z - 0.1, z + 0.22, 0.3, dark, MAT_STONE);
      if (!k) face(z + 0.22, z + 0.3, 0.3, glow, MAT_EMISSIVE);
    }
  }

  // The two lobbies, lit behind their glass.
  for (const [a, b, z] of [[[-7.3, 17.95], [-16.7, 17.95], WALK], [[1.3, -14.2], [1.3, -5.8], STAGE]] as [Point, Point, number][]) {
    const { wall, span } = along(g, f, a, b), n = 6, high = z + 2.7;
    litGlass(g, wall, [0, span], 0.55, [z + 0.02, high], n, 2);
    for (let k = 0; k <= n; k++) {
      const u = (k * span) / n;
      slabOn(g, wall, u - 0.09, u + 0.09, 0.05, 0.8, z, high - 0.2, steel, MAT_STEEL);
    }
    slabOn(g, wall, -0.3, span + 0.3, 0.05, 1, high, high + 0.22, steel, MAT_STEEL, true, true);
  }

  // The canopies are clear, so they come last.
  for (const [x, y, w, d, z] of [[-12, 17.2, 9, 2.7, WALK + 3.4], [0.6, -10, 2.7, 8, STAGE + 3.4]]) {
    const long = w > d;
    for (const t of [-0.42, 0, 0.42])
      g.box(f, long ? x + w * t : x, long ? y : y + d * t, long ? 0.22 : w - 0.5, long ? d - 0.5 : 0.22, z - 0.3, z - 0.06, steel, MAT_STEEL);
    g.box(f, x, y, w, d, z + 0.12, z + 0.2, glass, MAT_STEEL, glass, MAT_STEEL, 0.4);
  }
}

/** A flight of treads that run on into what they climb to, out of sight. */
function steps(g: GeoBuilder, f: LocalFrame, from: Point, to: Point, wide: number, z0: number, z1: number) {
  const along = to[0] !== from[0] ? 0 : 1, long = to[along] - from[along], n = 3;
  for (let k = 0; k < n - 1; k++) {
    const [a, b] = [from[along] + (long * (k + 0.6)) / n, to[along] + 0.3 + 0.3 * k];
    const mid: Point = [from[0], from[1]];
    mid[along] = (a + b) / 2;
    g.box(f, ...mid, along ? wide - 0.42 * k : b - a, along ? b - a : wide - 0.42 * k, z0 - 0.5 - 0.2 * k, z0 + ((z1 - z0) * (k + 1)) / n, kerb);
  }
}

/** Moves every side of a convex ring inward. */
function inset(ring: Point[], by: number): Point[] {
  const middle = [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
  return ring.map(([x, y], i) => {
    const line = (a: Point, b: Point) => {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let [nx, ny] = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
      if ((middle[0] - a[0]) * nx + (middle[1] - a[1]) * ny < 0) [nx, ny] = [-nx, -ny];
      return [nx, ny, nx * a[0] + ny * a[1] + by];
    };
    const [a, b, c] = line(ring[(i + ring.length - 1) % ring.length], [x, y]);
    const [d, e, h] = line([x, y], ring[(i + 1) % ring.length]);
    const det = a * e - b * d;
    return [(c * e - b * h) / det, (a * h - c * d) / det];
  });
}

function mound(g: GeoBuilder, f: LocalFrame, ring: Point[], z0: number, z1: number) {
  const top = inset(ring, 0.85);
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    g.panel(f, [...ring[i], z0 - 0.1], [...ring[j], z0 - 0.1], [...top[j], z1], [...top[i], z1], kerb, MAT_STONE);
  }
  // The meadow swells a little toward its middle.
  const crown = inset(ring, 1.7);
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    g.panel(f, [...top[i], z1], [...top[j], z1], [...crown[j], z1 + 0.22], [...crown[i], z1 + 0.22], meadow, MAT_MEADOW);
  }
  g.flatPoly(f, crown, z1 + 0.22, meadow, MAT_MEADOW);
}

function waters(g: GeoBuilder, f: LocalFrame) {
  // The half round basin and the grass that steps up around it.
  const [cx, cy] = [-16.7, 1.1], half = (r: number, n = 18): Point[] =>
    Array.from({ length: n + 1 }, (_, k) => [cx + Math.cos((k / n) * Math.PI) * r, cy + Math.sin((k / n) * Math.PI) * r * 0.88]);
  g.arcBand(f, cx, cy, 7.2, 7.6, 0, Math.PI, 0.2, TERRACE + 0.5, 18, kerb, MAT_STONE, kerb, MAT_STONE, kerb, MAT_STONE, 1, 0.88);
  g.flatPoly(f, half(7.2), TERRACE + 0.26, water, MAT_WATER);
  const bank = (r0: number, z0: number, r1: number, z1: number, color: RGB, mat: number) => {
    const [a, b] = [half(r0), half(r1)];
    for (let k = 1; k < a.length; k++)
      g.panel(f, [...a[k - 1], z0], [...a[k], z0], [...b[k], z1], [...b[k - 1], z1], color, mat);
  };
  bank(7.62, TERRACE + 0.5, 8.4, TERRACE + 0.56, grass, MAT_FOLIAGE);
  bank(8.4, TERRACE + 0.56, 8.4, TERRACE + 0.82, kerb, MAT_STONE);
  bank(8.4, TERRACE + 0.82, 9.4, TERRACE + 0.88, grass, MAT_FOLIAGE);
  bank(9.4, TERRACE - 0.1, 9.4, TERRACE + 0.88, kerb, MAT_STONE);
  // Its straight side is a weir over the head of the channel.
  g.box(f, cx, 0.5, 15.2, 0.6, 0.2, TERRACE + 0.5, kerb);
  g.panel(f, [-18.2, 0.05, STAGE + 0.3], [-15.6, 0.05, STAGE + 0.3], [-15.6, 0.18, TERRACE + 0.54], [-18.2, 0.18, TERRACE + 0.54], foam, MAT_WATER);
  // The channel runs down past the stage in three shallow falls.
  const x = -16.9;
  for (const side of [-1, 1]) g.box(f, x + side * 1.12, -7.42, 0.3, 14.4, 0.2, STAGE + 0.75, kerb);
  for (const [y0, y1, z] of [[-4.2, 0.1, 0.56], [-8.4, -4.2, 0.4], [-14.6, -8.4, 0.24]]) {
    const top = STAGE + z;
    g.panel(f, [x - 0.96, y0, top], [x + 0.96, y0, top], [x + 0.96, y1, top], [x - 0.96, y1, top], water, MAT_WATER);
    g.panel(f, [x - 0.96, y0 - 0.12, top - 0.16], [x + 0.96, y0 - 0.12, top - 0.16], [x + 0.96, y0, top + 0.02], [x - 0.96, y0, top + 0.02], foam, MAT_WATER);
  }
  // The round fountain it feeds, with a low ring of jets.
  const [rx, ry] = [-16.9, -20.5];
  g.arcBand(f, rx, ry, 4.05, 4.45, 0, Math.PI * 2, -0.3, STREET + 0.5, 28, kerb, MAT_STONE, kerb, MAT_STONE, kerb, MAT_STONE);
  const pool = Array.from({ length: 28 }, (_, k): Point => [rx + Math.cos((k / 28) * Math.PI * 2) * 4.05, ry + Math.sin((k / 28) * Math.PI * 2) * 4.05]);
  g.flatPoly(f, pool, STREET + 0.3, water, MAT_WATER);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, [px, py] = [rx + Math.cos(a) * 2.3, ry + Math.sin(a) * 2.3];
    g.cylinder(f, px, py, 0.09, 0.09, STREET + 0.25, 0.03, 0.03, STREET + 1.35, 5, foam, MAT_WATER);
  }
  g.cylinder(f, rx, ry, 0.2, 0.2, STREET + 0.25, 0.05, 0.05, STREET + 2.3, 7, foam, MAT_WATER);
}

/** Three bronze bars that rise, loop over and twist as they go. */
function sculpture(g: GeoBuilder, f: LocalFrame) {
  const pieces = [
    { x0: -28.3, x1: -21.4, y: -6, high: 5, loop: 1.7, turn: 1.1, side: 1 },
    { x0: -20.9, x1: -12.4, y: -6.6, high: 6.7, loop: 2.3, turn: 1.5, side: -1 },
    { x0: -11.8, x1: -5.4, y: -6.1, high: 4.6, loop: 1.6, turn: 1.1, side: 1 },
  ];
  const n = 40;
  for (const { x0, x1, y, high, loop, turn, side } of pieces) {
    const at = (t: number): Vec3 => [
      x0 + (x1 - x0) * t + loop * Math.sin(2 * Math.PI * t),
      y + side * 1.15 * Math.cos(Math.PI * t),
      0.3 + high * Math.sin(Math.PI * t) ** 0.85,
    ];
    const unit = (v: Vec3): Vec3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
    const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const ring = (k: number) => {
      const t = k / n, e = 0.004, [p, q] = [at(Math.max(0, t - e)), at(Math.min(1, t + e))];
      const along = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
      const u = unit(cross(along, [0, 1, 0])), v = cross(along, u), c = at(t);
      const thick = 0.42 - 0.16 * Math.sin(Math.PI * t);
      return Array.from({ length: 4 }, (_, s): Vec3 => {
        const a = turn * Math.PI * t + (s * Math.PI) / 2, [cu, cv] = [Math.cos(a) * thick, Math.sin(a) * thick];
        return [c[0] + u[0] * cu + v[0] * cv, c[1] + u[1] * cu + v[1] * cv, c[2] + u[2] * cu + v[2] * cv];
      });
    };
    let last = ring(0);
    for (let k = 1; k <= n; k++) {
      const next = ring(k);
      for (let s = 0; s < 4; s++) {
        const r = (s + 1) % 4;
        g.panel(f, last[s], last[r], next[r], next[s], bronze, MAT_STEEL);
      }
      last = next;
    }
  }
}

/** Slats of wood on steel over the seats by the shops. */
function trellis(g: GeoBuilder, f: LocalFrame) {
  const [x0, x1, y0, y1, z] = [-25.2, -17.6, 9.9, 12.7, TERRACE + 2.9];
  for (const x of [x0 + 0.3, (x0 + x1) / 2, x1 - 0.3]) for (const y of [y0 + 0.2, y1 - 0.2])
    g.cylinder(f, x, y, 0.08, 0.08, TERRACE - 0.2, 0.08, 0.08, z, 5, steel, MAT_STEEL);
  for (const y of [y0 + 0.2, y1 - 0.2]) g.box(f, (x0 + x1) / 2, y, x1 - x0 - 0.5, 0.21, z + 0.02, z + 0.2, steel, MAT_STEEL);
  for (let x = x0 + 0.15; x < x1; x += 0.56) g.box(f, x, (y0 + y1) / 2, 0.22, y1 - y0, z + 0.22, z + 0.4, wood);
}
