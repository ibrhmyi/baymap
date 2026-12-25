import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { drape } from "./drape";
import { palm } from "./planting";

/**
 * Around the ballpark. Twenty-four palms, for the number he wore, stand round
 * the nine-foot bronze of Willie Mays at the main gate; each is where
 * OpenStreetMap maps it, as are the plaza, the statue, and Willie McCovey's across the
 * cove. A game is on in the model, so the kayaks and small boats that wait in
 * McCovey Cove for a home run are out too. Guessed: the paving's pattern, the pedestals, the lights
 * at the foot of the palms and where each boat drifts.
 */
export const willieMaysPlaza: typeof LANDMARK_BUILDERS = [["Willie Mays Plaza", plaza], ["McCovey Cove", cove]];

const palms: Point[] = [
  [-110.9, -6.1], [-115.3, -9.7], [-119.5, -12.6], [-122.6, -15.7], [-105.3, -16.1], [-110.2, -18], [-116.2, -20.2], [-120, -21],
  [-122.6, -21.5], [-124.7, -22], [-127.4, -22.5], [-125.6, -17.6], [-128.7, -19.5], [-114.5, -27.3], [-116.6, -33.7], [-119.3, -26.3],
  [-120.7, -31.8], [-123.1, -26.2], [-125.8, -29.8], [-126.5, -25.5], [-128.2, -29.1], [-129.8, -31.6], [-127.3, -34], [-124.3, -36.9],
];
const bronze: RGB = [0.36, 0.27, 0.17];
const granite: RGB = [0.42, 0.41, 0.4];

/** The paving climbs by a metre towards King Street, high enough to clear the uneven ground. */
const rise = (y: number) => 0.0105 * (y + 60) + 0.05;

function plaza(g: GeoBuilder) {
  const f = g.frame(-122.389915, 37.778358, 5);
  pave(g, f);
  palms.forEach((at, i) => {
    const z = rise(at[1]);
    palm(g, f, at, i, z, 0.86);
    g.cylinder(f, at[0], at[1], 0.8, 0.8, -1, 0.8, 0.8, z + 0.4, 10, granite, MAT_STONE, [0.12, 0.1, 0.08]);
    g.cylinder(f, at[0], at[1], 0.56, 0.56, z + 0.39, 0.5, 0.5, z + 0.62, 10, [1, 0.78, 0.5], MAT_EMISSIVE, [0.2, 0.16, 0.1], MAT_STONE);
  });
  hitter(g, f, [-131.6, -24.5], 158, 0.6);
}

/** The plaza's concrete, along King Street, with a band of brick at every fourth joint. */
function pave(g: GeoBuilder, f: LocalFrame) {
  const outline: Point[] = [
    [-83.1, 2.2], [-92.3, 12.2], [-97.1, 18.1], [-143.6, -19.2], [-145.4, -21.3], [-146.4, -23.9], [-146, -25.9], [-139, -35], [-123.3, -54.2],
    [-119.9, -50.9], [-116, -49.5], [-97.9, -27.8], [-80.9, -7.4], [-84.5, -3.4], [-81.4, 0.3],
  ];
  drape(g, f, outline, (_, y) => rise(y) + 0.04, [0.3, 0.3, 0.3], 200, MAT_STONE);
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    g.panel(f, [...a, -1.6], [...b, -1.6], [...b, rise(b[1]) + 0.04], [...a, rise(a[1]) + 0.04], granite, MAT_STONE);
  });
  const inside = ([x, y]: Point) => outline.reduce((hit, [ax, ay], i) => {
    const [bx, by] = outline[(i + 1) % outline.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !hit : hit;
  }, false);
  const turn = 38.7 * Math.PI / 180, [c, s] = [Math.cos(turn), Math.sin(turn)], size = 2.2;
  const at = (u: number, v: number): Point => [-112 + u * c - v * s, -18 + u * s + v * c];
  for (let i = -24; i < 24; i++)
    for (let k = -24; k < 24; k++) {
      const [u, v] = [i * size, k * size], [a, b] = [0.04, size - 0.04];
      const slab = [at(u + a, v + a), at(u + b, v + a), at(u + b, v + b), at(u + a, v + b)];
      if (!slab.every(inside)) continue;
      const shade = 0.92 + 0.16 * (Math.abs(Math.sin(i * 12.9 + k * 78.2) * 437.5) % 1);
      const tone: RGB = i % 5 === 0 || k % 5 === 0 ? [0.42, 0.24, 0.18] : [0.46, 0.45, 0.43];
      const corner = slab.map(([x, y]): Vec3 => [x, y, rise(y) + 0.2]);
      g.panel(f, corner[0], corner[1], corner[2], corner[3], tone.map((n) => n * shade) as RGB, MAT_STONE);
    }
}

/** Bat round, weight on the front foot, eyes on a ball that is long gone. */
function hitter(g: GeoBuilder, field: LocalFrame, [x, y]: Point, turn: number, z = 0) {
  const f = g.frame(...g.lngLatAt(field, x, y), 5 + turn);
  g.box(f, 0, 0, 3.4, 3.4, z - 1, z + 0.35, granite, MAT_STONE);
  g.box(f, 0, 0, 2.3, 2.3, z + 0.35, z + 1.55, granite, MAT_STONE);
  const foot = z + 1.55, k = 1.5;
  const limb = (a: Vec3, b: Vec3, r: number) =>
    g.strutLngLat([...g.lngLatAt(f, a[0] * k, a[1] * k), foot + a[2] * k], [...g.lngLatAt(f, b[0] * k, b[1] * k), foot + b[2] * k], r * k, bronze, MAT_STEEL);
  limb([0.42, 0.05, 0.05], [0.3, 0.04, 0.5], 0.09);
  limb([0.3, 0.04, 0.5], [0.05, 0.06, 0.95], 0.11);
  limb([-0.5, -0.05, 0.08], [-0.24, 0, 0.46], 0.09);
  limb([-0.24, 0, 0.46], [-0.03, -0.06, 0.95], 0.11);
  limb([0, 0, 0.88], [-0.06, 0, 1.46], 0.2);
  limb([-0.05, 0, 1.44], [-0.03, 0, 1.76], 0.12);
  limb([0.02, 0, 1.7], [0.18, 0, 1.69], 0.05);
  for (const s of [-1, 1]) {
    limb([-0.06, s * 0.2, 1.4], [0.1, 0.34 + s * 0.1, 1.24], 0.075);
    limb([0.1, 0.34 + s * 0.1, 1.24], [-0.04, 0.52, 1.44], 0.065);
  }
  limb([-0.04, 0.52, 1.44], [-0.72, 0.2, 1.78], 0.045);
}

function cove(g: GeoBuilder) {
  const base = g.frame(-122.389915, 37.778358, 5);
  // Along the wall and out from it.
  const f = g.frame(base.lng, base.lat, 25.6);
  const colors: RGB[] = [[0.78, 0.36, 0.12], [0.7, 0.62, 0.2], [0.22, 0.42, 0.55], [0.62, 0.14, 0.12], [0.3, 0.46, 0.26]];
  for (let i = 0; i < 19; i++) {
    const n = (k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
    const x = 6 + i * 4.9 + 2.4 * (n(1) - 0.5), y = -107 - 24 * n(2) ** 1.3;
    kayak(g, g.frame(...g.lngLatAt(f, x, y), 25.6 + 200 * n(3)), colors[i % 5], i % 4 === 0);
  }
  for (const [x, y, turn] of [[34, -142, 12], [71, -146, 170], [98, -137, -20]]) launch(g, g.frame(...g.lngLatAt(f, x, y), 25.6 + turn));
  hitter(g, base, [111, -209.9], 95, 3.7);
}

function kayak(g: GeoBuilder, f: LocalFrame, color: RGB, pair: boolean) {
  const half = pair ? 2.4 : 1.9, wide = 0.38;
  for (const s of [-1, 1])
    for (const e of [-1, 1]) {
      const tip: Vec3 = [e * half, 0, 0.42], keel: Vec3 = [0, 0, -0.1], edge: Vec3 = [0, s * wide, 0.3], ridge: Vec3 = [0, 0, 0.4];
      if (s * e > 0) { g.tri(f, tip, edge, ridge, color, MAT_STONE); g.tri(f, edge, tip, keel, color, MAT_STONE); }
      else { g.tri(f, edge, tip, ridge, color, MAT_STONE); g.tri(f, tip, edge, keel, color, MAT_STONE); }
    }
  for (const x of pair ? [-0.75, 0.75] : [-0.1]) {
    g.cylinder(f, x, 0, 0.21, 0.24, 0.25, 0.15, 0.2, 0.88, 6, [0.72, 0.3, 0.1], MAT_STONE);
    g.dome(f, x, 0, 0.13, 0.13, 0.9, 0.24, 2, 6, [0.5, 0.34, 0.25]);
    g.strutLngLat([...g.lngLatAt(f, x + 0.35, -1.05), 0.45], [...g.lngLatAt(f, x + 0.35, 1.05), 0.95], 0.12 / 2, [0.75, 0.74, 0.7], MAT_STONE);
  }
}

/** An open launch with a small console, riding lights on. */
function launch(g: GeoBuilder, f: LocalFrame) {
  const hull: RGB = [0.74, 0.75, 0.76];
  const plan: Point[] = [[-3.3, -1.15], [1.4, -1.2], [3.5, 0], [1.4, 1.2], [-3.3, 1.15]];
  g.prism(f, plan, -0.4, 0.75, hull, MAT_STONE, [0.4, 0.33, 0.26], MAT_STONE);
  g.box(f, -0.3, 0, 0.9, 1, 0.75, 1.7, hull);
  g.box(f, -0.5, 0, 1.8, 1.7, 2.6, 2.8, [0.2, 0.24, 0.3]);
  for (const s of [-1, 1]) g.cylinder(f, 0.2, s * 0.7, 0.05, 0.05, 0.7, 0.05, 0.05, 2.62, 3, hull, MAT_STEEL);
  g.box(f, -3, 0, 0.25, 0.25, 0.8, 1.5, [1, 0.94, 0.82], MAT_EMISSIVE);
  for (const [x, y] of [[-1.9, 0.4], [1.2, -0.3]]) {
    g.cylinder(f, x, y, 0.24, 0.24, 0.72, 0.18, 0.2, 1.75, 6, [0.16, 0.17, 0.2], MAT_STONE);
    g.dome(f, x, y, 0.14, 0.14, 1.8, 0.26, 2, 6, [0.5, 0.34, 0.25]);
  }
}
