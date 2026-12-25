import type { Point } from "./catalog";
import {
  CARNELIAN_SHAFT, CARNELIAN_SHOULDER, CARNELIAN_TOP,
  type GeoBuilder, type LANDMARK_BUILDERS, type RGB,
} from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_GALLERY, MAT_GLASS_MOD, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * A.P. Giannini Plaza, on the California Street side of 555 California. The
 * outline, the stairs, the gardens, the benches, the flagpoles and the
 * sculpture stand where OpenStreetMap maps them, in metres from the middle of
 * the tower and along its walls. Heights are above the sea: the plaza is level
 * with Kearny Street and stands a storey above the ground at its far end. The
 * arcade and the banking hall are documented as glass; where their doors and
 * lamps are is a guess.
 */
export const gianniniPlaza: typeof LANDMARK_BUILDERS = [
  ["Giannini Plaza", build],
  ["555 California roof", buildRoofs],
];

const FLOOR = 14.75;
const granite: RGB = [0.4, 0.262, 0.232];
const paving: RGB = [0.37, 0.265, 0.24];
const joint: RGB = [0.25, 0.175, 0.16];
const coping: RGB = [0.47, 0.32, 0.285];
const lamp: RGB = [1, 0.78, 0.5];
const bronze: RGB = [0.26, 0.2, 0.15];

function build(g: GeoBuilder) {
  const f = g.frame(-122.403779, 37.792112, 9);
  const box = (
    x: number, y: number, w: number, d: number, lo: number, hi: number,
    color: RGB, material = MAT_STONE, lid = color,
  ) => g.box(f, x, y, w, d, FLOOR + lo, FLOOR + hi, color, material, lid);

  const outline: Point[] = [[-36.4, -26], [46.8, -26], [46.8, 47.3], [10.9, 47.3], [10.9, 50.6], [-36.4, 50.6]];
  g.prism(f, outline, 2, FLOOR - 0.2, granite, MAT_STONE, joint, MAT_STONE);
  // Slabs on half the tower's own bay of 6.15 metres, with open joints.
  const slab = 6.15 / 2, gap = 0.06;
  for (let x = -36.4; x < 46.7; x += slab)
    for (let y = -26; y < 50.5; y += slab) {
      const right = Math.min(x + slab, 46.8), far = Math.min(y + slab, x < 10.8 ? 50.6 : 47.3);
      if (far - y < 0.3 || right - x < 0.3) continue;
      const shade = 0.95 + 0.1 * (Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1);
      g.flatPoly(f, [[x + gap, y + gap], [right - gap, y + gap], [right - gap, far - gap], [x + gap, far - gap]],
        FLOOR, paving.map((c) => c * shade) as RGB);
    }

  // A parapet along the drop to the garage, and the stairs down to the streets.
  box(28.65, 46.9, 35.5, 0.45, -1, 1.02, granite, MAT_STONE, coping);
  box(46.4, 34.1, 0.45, 25.7, -1, 1.2, granite, MAT_STONE, coping);
  const flight = (at: (along: number, across: number, z: number) => [number, number, number], half: number, steps: number) => {
    for (let i = 0; i < steps; i++) {
      const [near, far, z] = [0.33 * i, 0.33 * (i + 1), FLOOR - 0.17 * (i + 1)];
      g.panel(f, at(near, -half, z), at(near, half, z), at(far, half, z), at(far, -half, z), i % 2 ? paving : coping, MAT_STONE);
      g.panel(f, at(far, half, z - 0.17), at(far, -half, z - 0.17), at(far, -half, z), at(far, half, z), granite, MAT_STONE);
    }
  };
  flight((u, v, z) => [-11.4 + v, 50.6 + u, z], 21.6, 15);
  flight((u, v, z) => [46.8 + u, 14.4 - v, z], 3.5, 34);
  box(-33.6, 52.95, 0.5, 5.4, -8, 0.5, granite, MAT_STONE, coping);
  box(10.4, 52.95, 0.5, 5.4, -8, 0.5, granite, MAT_STONE, coping);
  for (const x of [-18.6, -4]) {
    for (const y of [50.9, 55]) g.cylinder(f, x, y, 0.04, 0.04, FLOOR - 3, 0.04, 0.04, FLOOR + (y > 52 ? -1.4 : 0.9), 5, [0.6, 0.58, 0.54], MAT_STEEL);
    g.panel(f, [x - 0.04, 50.9, FLOOR + 0.92], [x + 0.04, 50.9, FLOOR + 0.92], [x + 0.04, 55, FLOOR - 1.38], [x - 0.04, 55, FLOOR - 1.38], [0.6, 0.58, 0.54], MAT_STEEL);
  }

  hall();
  lobby();

  heart(g, -11.6, 38.9);

  // Bamboo in three raised beds, with a bench along each side.
  for (const [x, y, w, d] of [[-21.4, 37.3, 11, 10.9], [14.1, 37.2, 8.9, 8.5], [27.1, 37.4, 8.9, 8.5]]) {
    box(x, y, w, d, 0, 0.6, granite, MAT_STONE, coping);
    box(x, y, w - 0.8, d - 0.8, 0, 0.8, [0.12, 0.1, 0.08]);
    for (const side of [-1, 1]) {
      // Light under the seats is what shows the plaza at dusk.
      box(x + side * (w / 2 + 0.55), y, 0.5, d * 0.62, 0.36, 0.48, [0.44, 0.3, 0.19]);
      box(x + side * (w / 2 + 0.55), y, 0.18, d * 0.57, 0.05, 0.3, lamp, MAT_EMISSIVE);
      box(x, y + side * (d / 2 + 0.55), w * 0.62, 0.5, 0.36, 0.48, [0.44, 0.3, 0.19]);
      box(x, y + side * (d / 2 + 0.55), w * 0.57, 0.18, 0.05, 0.3, lamp, MAT_EMISSIVE);
    }
    for (let i = 0; i < 25; i++) bamboo(g, x, y, w - 1.6, d - 1.6, i);
  }

  // The flags at the head of the stairs.
  const cloth = (x: number, y: number, u: [number, number], v: [number, number], color: RGB) => {
    const wave = (k: number) => 0.16 * Math.sin(k * 2.1);
    g.panel(f, [x + u[0], y + wave(u[0]), FLOOR + v[0]], [x + u[1], y + wave(u[1]), FLOOR + v[0]],
      [x + u[1], y + wave(u[1]), FLOOR + v[1]], [x + u[0], y + wave(u[0]), FLOOR + v[1]], color, MAT_STONE);
  };
  for (const [x, y, state] of [[-33, 50, 0], [-25.1, 50, 1]]) {
    g.cylinder(f, x, y, 0.09, 0.09, FLOOR, 0.05, 0.05, FLOOR + 12.4, 8, [0.72, 0.73, 0.75], MAT_STEEL);
    g.dome(f, x, y, 0.13, 0.13, FLOOR + 12.4, 0.16, 3, 8, [0.85, 0.66, 0.3], MAT_STEEL);
    for (let k = 0; k < 5; k++) {
      const u: [number, number] = [0.08 + k * 0.52, 0.08 + (k + 1) * 0.52];
      if (state) {
        cloth(x, y, u, [10.86, 12.2], [0.8, 0.79, 0.75]);
        cloth(x, y, u, [10.6, 10.86], [0.62, 0.13, 0.12]);
        continue;
      }
      for (let s = 0; s < 7; s++) {
        const low = 10.6 + (s * 1.6) / 7;
        if (k < 2 && s > 2) cloth(x, y, u, [low, low + 1.6 / 7], [0.11, 0.15, 0.32]);
        else cloth(x, y, u, [low, low + 1.6 / 7], s % 2 ? [0.82, 0.81, 0.79] : [0.62, 0.11, 0.13]);
      }
    }
  }

  /** Tall lit glass along one line, between bronze mullions. */
  function glazing([ax, ay]: Point, [bx, by]: Point, lo: number, hi: number, bay: number) {
    const long = Math.hypot(bx - ax, by - ay), [ux, uy] = [(bx - ax) / long, (by - ay) / long], n = Math.round(long / bay);
    const s = g.frame(...g.lngLatAt(f, (ax + bx) / 2, (ay + by) / 2), 9 + (Math.atan2(uy, ux) * 180) / Math.PI);
    g.facet(s, [-long / 2, 0], [long / 2, 0], FLOOR + lo, FLOOR + hi, [0.9, 0.8, 0.66], MAT_GALLERY);
    for (let i = 1; i < n; i++) g.box(s, -long / 2 + (long * i) / n, 0, 0.17, 0.74, FLOOR + lo, FLOOR + hi, bronze, MAT_STEEL);
    g.box(s, 0, 0, long - 1.3, 0.44, FLOOR + lo, FLOOR + lo + 0.3, bronze, MAT_STEEL);
    return s;
  }

  /** A pair of doors under a lit bronze canopy, in the middle of a line of glass. */
  function doors(s: ReturnType<typeof g.frame>, x: number, z: number) {
    g.box(s, x, -0.95, 5.6, 1.5, z + 3, z + 3.3, bronze, MAT_STEEL);
    g.box(s, x, -0.95, 4.8, 1, z + 2.82, z + 2.97, lamp, MAT_EMISSIVE);
    for (const v of [-2.6, 2.6]) g.box(s, x + v, -0.55, 0.24, 0.24, z, z + 3, bronze, MAT_STEEL);
    for (const v of [-0.36, 0.36]) g.cylinder(s, x + v, -0.6, 0.08, 0.08, z + 0.7, 0.08, 0.08, z + 1.6, 6, coping, MAT_STEEL);
  }

  /** The glass-enclosed banking hall, one tall storey on the Kearny Street side. */
  function hall() {
    const [w, e, s, n] = [37.7, 46.1, -22.2, 20.4];
    box(41.9, -0.9, 8.4, 42.6, -6, 0.25, granite);
    glazing([e, s], [e, n], 0.25, 4.6, 3.075);
    glazing([w, s], [e, s], 0.25, 4.6, 2.8);
    glazing([w, n], [w, s], 0.25, 4.6, 3.075);
    doors(glazing([e, n], [w, n], 0.25, 4.6, 2.8), 0, FLOOR);
    for (const x of [w, e]) for (const y of [s, n]) box(x, y, 0.6, 0.6, 0.25, 4.6, bronze, MAT_STEEL);
    box(41.9, -0.9, 9.6, 43.8, 4.6, 5.6, granite, MAT_STONE, coping);
    for (let y = -18; y <= 17; y += 7) box(41.9, y, 3.4, 3.4, 5.6, 6.1, [0.86, 0.76, 0.6], MAT_GLASS_MOD);
  }

  /** The tower's entrance arcade: lit glass set back behind the granite piers. */
  function lobby() {
    const [w, d, top] = [32.7, 17.15, 11.1];
    glazing([w, -d], [w, d], 0, top, 3.075);
    glazing([-w, d], [-w, -d], 0, top, 3.075);
    const street = glazing([-w, -d], [w, -d], 0, top, 3.075), plaza = glazing([w, d], [-w, d], 0, top, 3.075);
    for (const x of [-12.3, 0, 12.3]) doors(plaza, x, FLOOR);
    doors(street, 0, FLOOR);
    for (const x of [-w, w]) for (const y of [-d, d]) box(x, y, 0.9, 0.9, 0, top, bronze, MAT_STEEL);
    // The soffit the bays come down on, with small lamps in it.
    g.prism(f, CARNELIAN_SHAFT.map(([x, y]): Point => [x * 0.985, y * 0.975]), FLOOR + top, FLOOR + top + 0.25, coping, MAT_STONE, coping, MAT_STONE);
    for (let x = -30.75; x <= 31; x += 6.15) for (const y of [-18.6, 18.6]) box(x, y, 0.4, 0.4, top - 0.2, top - 0.02, lamp, MAT_EMISSIVE);
    for (let y = -12.3; y <= 13; y += 6.15) for (const x of [-34.2, 34.2]) box(x, y, 0.4, 0.4, top - 0.2, top - 0.02, lamp, MAT_EMISSIVE);
  }

  /** Slender canes that lean out as they rise, in clumps. */
  function bamboo(g: GeoBuilder, x: number, y: number, w: number, d: number, i: number) {
    const noise = (k: number) => Math.abs(Math.sin((i + x) * 12.9898 + k * 78.233) * 43758.5453) % 1;
    // One to each square of a loose five by five, so no two canes touch.
    const cx = x + (((i % 5) + 0.2 + 0.6 * noise(1)) / 5 - 0.5) * w, cy = y + ((Math.floor(i / 5) + 0.2 + 0.6 * noise(2)) / 5 - 0.5) * d;
    const high = 5.2 + 3.4 * noise(3), wide = 0.5 + 0.35 * noise(4);
    const leaf: RGB = [0.2 + 0.07 * noise(5), 0.32 + 0.08 * noise(6), 0.13];
    g.cylinder(f, cx, cy, 0.12, 0.12, FLOOR + 0.7, 0.04, 0.04, FLOOR + high * 0.5, 3, [0.42, 0.44, 0.2]);
    const rings = [[0.3, 0.22], [0.85, 0.42], [1, 0.62], [0.6, 0.84], [0, 1]];
    const lean = [(noise(7) - 0.5) * 0.9, (noise(8) - 0.5) * 0.9], sides = 6, spin = noise(9) * 6;
    const at = (ring: number, k: number): [number, number, number] => {
      const [r, h] = rings[ring];
      const a = spin + ((k + ring * 0.5) / sides) * Math.PI * 2;
      const out = wide * r * (0.75 + 0.5 * noise(10 + ring * sides + (k % sides)));
      return [cx + lean[0] * h * h + Math.cos(a) * out, cy + lean[1] * h * h + Math.sin(a) * out, FLOOR + high * h];
    };
    for (let ring = 0; ring < rings.length - 1; ring++)
      for (let k = 0; k < sides; k++) g.panel(f, at(ring, k), at(ring, k + 1), at(ring + 1, k + 1), at(ring + 1, k), leaf, MAT_FOLIAGE);
  }

  /**
   * Masayuki Nagare, "Transcendence", 1969: 200 tons of polished black Swedish
   * granite, 4 m high on a plan of 5.9 by 7.7 m. The city calls it the Banker's
   * Heart.
   */
  function heart(g: GeoBuilder, x: number, y: number) {
    const around = 44, up = 16;
    const at = (i: number, k: number): [number, number, number] => {
      const a = (i / around) * Math.PI * 2, t = k / up;
      // Undercut at the foot, fullest a third of the way up, then rolled over.
      const swell = t < 0.34 ? 0.8 + 0.2 * Math.sin((t / 0.34) * Math.PI / 2) : Math.cos(((t - 0.34) / 0.66) * Math.PI / 2) ** 0.62;
      // One lobe is broad and high, the other low, with a fold between them.
      const lobe = 1 + 0.1 * Math.cos(a) - 0.17 * Math.exp(-(((a - 4.4) / 0.42) ** 2)) + 0.05 * Math.cos(3 * a + 0.8);
      const lean = 0.7 * t * t;
      const u = Math.cos(a) * 3.55 * lobe * swell + lean, v = Math.sin(a) * 2.95 * lobe * swell;
      const rise = 3.96 * t * (0.86 + 0.14 * Math.cos(a - 0.3) * (1 - t) + 0.14 * t);
      return [x + u * 0.94 - v * 0.34, y + u * 0.34 + v * 0.94, FLOOR + rise];
    };
    for (let k = 0; k < up; k++)
      for (let i = 0; i < around; i++)
        g.panel(f, at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), [0.075, 0.078, 0.095], MAT_STEEL);
  }
}

/**
 * What the tower's three roofs carry: a parapet that ends each tier, and the
 * plant on the ledges. Its layout is typical, not surveyed, and mirrored so
 * that the group stands on the same ground as the tower.
 */
function buildRoofs(g: GeoBuilder) {
  const f = g.frame(-122.403779, 37.792112, 9);
  const steel: RGB = [0.42, 0.42, 0.43];
  const dark: RGB = [0.1, 0.1, 0.11];
  const onWall = ([x, y]: Point, ring: Point[]) => ring.some(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(ax + dx * t - x, ay + dy * t - y) < 0.4;
  });
  const parapet = (ring: Point[], z: number, above?: Point[]) => {
    const area = ring.reduce((n, [x, y], i) => n + x * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * y, 0);
    // Each corner moves out along the line that halves it.
    const corner = (i: number, out: number, h: number): [number, number, number] => {
      const n = ring.length, p = ring[i % n];
      const [m, q] = [ring[(i + n - 1) % n], p, ring[(i + 1) % n]].map((to, k, all) => {
        const from = k ? p : all[1], [x, y] = k ? [to[0] - from[0], to[1] - from[1]] : [from[0] - to[0], from[1] - to[1]];
        const turn = Math.sign(area) / (Math.hypot(x, y) || 1);
        return [y * turn, -x * turn];
      }).filter((_, k) => k !== 1);
      const reach = out / (1 + m[0] * q[0] + m[1] * q[1]);
      return [p[0] + (m[0] + q[0]) * reach, p[1] + (m[1] + q[1]) * reach, z + h];
    };
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      if (above && onWall([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], above)) return;
      const [front, back] = [0.2, -0.35];
      const wall = (out: number, lo: number, over: number, hi: number, color: RGB) =>
        g.panel(f, corner(i, out, lo), corner(i + 1, out, lo), corner(i + 1, over, hi), corner(i, over, hi), color, MAT_STONE);
      wall(front, -0.9, front, 1.15, granite);
      wall(back, -0.2, back, 1.15, granite);
      wall(front, 1.15, back, 1.15, coping);
    });
  };
  parapet(CARNELIAN_SHAFT, 176.5, CARNELIAN_SHOULDER);
  parapet(CARNELIAN_SHOULDER, 226.7, CARNELIAN_TOP);
  parapet(CARNELIAN_TOP, 237.7);
  for (const sx of [-1, 1]) {
    // Cooling towers on the two end ledges, fans up.
    for (const y of [-5.4, 0, 5.4]) {
      g.box(f, sx * 28.5, y, 3, 4.2, 226.5, 229.6, steel, MAT_STEEL);
      g.cylinder(f, sx * 28.5, y, 1.2, 1.2, 229.4, 1.2, 1.2, 230, 14, steel, MAT_STEEL, dark);
    }
    for (const sy of [-1, 1]) {
      g.box(f, sx * 31, sy * 15.8, 3.4, 2.6, 226.5, 229, granite, MAT_STONE, coping);
      for (const x of [4.6, 10.8, 17]) g.box(f, sx * x, sy * 12.7, 2.2, 1.2, 226.5, 227.9, steel, MAT_STEEL);
      // The window-washing crane parks at the corner with its arm along the wall.
      g.box(f, sx * 22.4, sy * 15.6, 1.8, 1.6, 226.5, 228.6, [0.5, 0.36, 0.16], MAT_STEEL);
      g.box(f, sx * 18.6, sy * 15.6, 7.4, 0.35, 228.9, 229.25, [0.5, 0.36, 0.16], MAT_STEEL);
    }
  }
}
