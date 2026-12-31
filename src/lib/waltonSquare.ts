import type { Point } from "./catalog";
import { rolling } from "./drape";
import { layOut, scatter } from "./gardenPlan";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";

/**
 * Sydney G. Walton Square between the Golden Gateway towers. From
 * OpenStreetMap: the edge, walks and steps, the eight trees in square seats on
 * the south side, and the places of the arch that is left of the Colombo
 * Market, of the Fountain of Four Seasons (Francois Stahly) in the ring of the
 * walks, and of two sculptures, George Rickey's Two Open Rectangles and Joan
 * Brown's Pine Tree Obelisk. The ground is the map's terrain. Guessed: all the
 * other trees, and how the arch, the fountain and the sculptures look.
 */
export const waltonSquare: typeof LANDMARK_BUILDERS = [["Sydney Walton Square", square]];

const LAND = rolling(-95, -25, 10, [
  [3.4, 3.3, 3.2, 3.4, 3.4, 3.4, 3.4, 3.4, 3.4, 3.3, 3.7],
  [3.5, 3.4, 3.5, 3.3, 3.4, 3.5, 3.4, 3.4, 3.5, 3.7, 2.9],
  [3.5, 3.6, 3.7, 3.9, 3.8, 3.7, 4, 4.1, 4.3, 3.9, 2.8],
  [3.6, 4.2, 4.2, 4.2, 4.2, 4.2, 4.3, 4.6, 4.5, 4, 2.8],
  [3.7, 4.6, 4.4, 4.2, 4.2, 4, 4.1, 4.2, 4.4, 4.6, 2.5],
  [3.8, 4.3, 4.4, 4.3, 4.2, 4, 4.1, 4.3, 4.2, 4.2, 2.9],
  [3.9, 4.6, 5.5, 4.1, 4.1, 4.1, 4.3, 4.1, 4.2, 4.3, 2.5],
  [4, 4.5, 4.7, 4.1, 4.1, 4.9, 4.3, 4.6, 4.3, 3.5, 3.4],
  [4.1, 4.2, 5.1, 4.7, 4.3, 5.4, 4.3, 4.2, 4.9, 3.9, 2.7],
  [4.2, 4.4, 4.9, 4.9, 4.5, 4.7, 4, 3.8, 4.2, 3.9, 2.8],
  [4.3, 4.3, 4, 3.7, 3.8, 3.8, 3.5, 3.5, 3.5, 3.4, 3.3],
  [4.2, 4.4, 3.5, 3.3, 3.2, 3.2, 3.3, 3.3, 3.3, 3.4, 3.4],
]);
const BASE = 4.1;
const over = (up: number) => (x: number, y: number) => LAND(x, y) - BASE + 0.35 + up;

const PARK: Point[] = [[-83.7, 77.5], [-83.9, -15.1], [0.5, -15.3], [0.7, 77.3]];
const WALKS: Point[][] = [
  [[-86, 46.4], [-78.8, 46.4], [-71.3, 44.8], [-64.5, 41.3], [-58, 34.4]],
  [[-22.2, 6.7], [-29.7, 0.4], [-27.3, -16]],
  [[-25.5, 78.4], [-25.3, 65.2], [-27.3, 60.4], [-28.2, 55.9], [-26.9, 39]],
  [[-25, 26.1], [-23.4, 18.6], [-22.2, 6.7]],
  [[-26.9, 25.8], [-23.1, 27], [-21.7, 28.4], [-20.4, 32.3], [-21.4, 35.8], [-23, 37.7], [-26.9, 39], [-31.1, 37.5], [-32.6, 35.9], [-33.5, 31.5], [-32, 28.1], [-28.8, 26]],
  [[-29.7, 0.4], [-35.2, 1.6]],
  [[-42.2, 1.7], [-54.2, 1.8]],
  [[-48, 1.7], [-48, -7.7]],
  [[-65.9, -15.7], [-66, -9.9], [-63.3, 1.5], [-67.9, 11.3], [-69.4, 17.4], [-68.4, 21.2], [-64.7, 27.2], [-58, 34.4], [-36.6, 32.9], [-33.5, 31.5]],
  [[-60.2, 1.8], [-63.3, 1.5]],
  [[-21.4, 35.8], [-0, 42.9]],
  [[-22.2, 6.7], [-18, 3.4], [-12.5, 1.2], [-6.3, 0.1], [-0.5, 1.1]],
  [[0.3, 78.3], [-86.1, 79.9]],
  [[-42.4, 80.5], [-42.9, 69.4]],
  [[-42.9, 67.7], [-42.8, 73.4]],
  [[-42.8, 73.4], [-42.7, 78.8]],
  [[-42.9, 67.2], [-42.9, 67.7]],
];
const STEPS: Point[][] = [
  [[-54.2, 1.8], [-60.2, 1.8]],
  [[-48, -7.7], [-48.1, -14]],
  [[-35.2, 1.6], [-42.2, 1.7]],
  [[-42.9, 69.4], [-37.7, 69.3], [-37.7, 67.1], [-42.9, 67.2]],
  [[-42.9, 67.2], [-48.1, 67.3], [-48.1, 69.5], [-42.9, 69.4]],
];
const BENCHWAYS: Point[][] = [
  [[-75.9, -10.9], [-75.8, -13.4], [-73.6, -13.3], [-73.6, -10.8]],
  [[-21.3, -11.2], [-21.2, -13.7], [-19, -13.6], [-19, -11.1]],
  [[-26.8, -11.2], [-26.7, -13.7], [-24.5, -13.7], [-24.5, -11.2]],
  [[-32.8, -11.3], [-32.7, -13.8], [-30.5, -13.7], [-30.6, -11.2]],
  [[-40, -11.2], [-40, -13.7], [-37.7, -13.7], [-37.8, -11.2]],
  [[-70.5, -10.9], [-70.4, -13.4], [-68.2, -13.3], [-68.3, -10.8]],
  [[-64.3, -10.9], [-64.2, -13.4], [-62, -13.4], [-62.1, -10.9]],
  [[-58.1, -11.1], [-58.1, -13.6], [-55.9, -13.5], [-55.9, -11]],
];
const TREES: Point[] = [[-74.8, -11.9], [-20.2, -12.3], [-25.7, -12.3], [-31.8, -12.4], [-39, -12.3], [-69.5, -12], [-63.3, -12], [-57.1, -12.1]];

function square(g: GeoBuilder) {
  const f = g.frame(-122.3985, 37.7973, 9.5), arch: Point = [-79, 47.8], brick: RGB = [0.33, 0.14, 0.095], stone: RGB = [0.44, 0.42, 0.38];
  const clear: Point[][] = [[[-54, -8], [-42, -8], [-42, 5], [-54, 5]], [[-84, 42], [-74, 42], [-74, 54], [-84, 54]]];
  const planted = scatter(PARK, [...WALKS, [[-68, 58], [-68, 58.1]], [[-66, 1], [-66, 1.1]]], [...clear, [[-34, 26], [-20, 26], [-20, 39], [-34, 39]]], 420, 8.4, 2.8, 14).filter((_, i) => noise(i, 9) < 0.86);
  layOut(g, f, { park: [PARK], walks: WALKS, steps: STEPS, seats: BENCHWAYS, trees: [...TREES, ...planted], fine: 6, size: 1.05 }, over);

  // The market's arch: two brick piers, a round head and a stone course.
  const [ax, ay] = arch, z = over(0)(ax, ay);
  for (const s of [-1, 1]) g.box(f, ax, ay + s * 3.1, 1.3, 2, z - 1, z + 4.2, brick, MAT_STONE);
  for (let i = 0; i < 10; i++) {
    const point = (r: number, k: number): Point => [ay + r * Math.cos((k / 10) * Math.PI), z + 4.2 + r * Math.sin((k / 10) * Math.PI)];
    const [a, b, c, d] = [point(2.1, i), point(4.1, i), point(4.1, i + 1), point(2.1, i + 1)], tint = shade(brick, i % 2 ? 0.92 : 1.08);
    for (const [s, order] of [[0.65, [a, b, c, d]], [-0.65, [d, c, b, a]]] as [number, Point[]][]) {
      const [p, q, r, t] = order.map(([y, h]): [number, number, number] => [ax + s, y, h]);
      g.panel(f, p, q, r, t, tint, MAT_STONE);
    }
    g.panel(f, [ax - 0.65, ...b], [ax + 0.65, ...b], [ax + 0.65, ...c], [ax - 0.65, ...c], tint, MAT_STONE);
    g.panel(f, [ax + 0.65, ...a], [ax - 0.65, ...a], [ax - 0.65, ...d], [ax + 0.65, ...d], shade(tint, 0.8), MAT_STONE);
  }
  for (const s of [-1, 1]) g.box(f, ax, ay + s * 3.1, 1.6, 2.3, z + 3.8, z + 4.25, stone, MAT_STONE);

  // Four tall stones stand in the round pool.
  const [px, py] = [-27.1, 32.4], pool = over(0)(px, py);
  g.cylinder(f, px, py, 4.6, 4.6, pool - 1, 4.6, 4.6, pool + 0.7, 24, stone, MAT_STONE, shade(stone, 1.05), MAT_STONE);
  g.cylinder(f, px, py, 4.1, 4.1, pool + 0.6, 4.1, 4.1, pool + 0.88, 24, [0.05, 0.1, 0.13], MAT_WATER, [0.05, 0.1, 0.13], MAT_WATER);
  for (let i = 0; i < 4; i++) {
    const t = i * 1.57 + 0.5, high = 3.2 + 0.8 * noise(i, 4), [x, y] = [px + 1.5 * Math.cos(t), py + 1.5 * Math.sin(t)];
    g.frustum(f, x, y, 1, 0.7, pool + 0.6, 0.7, 0.9, pool + high * 0.6, shade(stone, 0.85), MAT_STONE);
    g.frustum(f, x, y, 1.15, 1, pool + high * 0.6, 0.5, 0.45, pool + high, shade(stone, 0.92), MAT_STONE);
  }

  // Two steel frames on one mast, and an obelisk in blue and white.
  const steel: RGB = [0.5, 0.51, 0.52], [rx, ry] = [-68, 58], rz = over(0)(rx, ry);
  g.cylinder(f, rx, ry, 0.16, 0.16, rz - 1, 0.13, 0.13, rz + 5.2, 8, steel, MAT_STEEL);
  for (const [dx, up, turn] of [[-1.3, 5.3, 20], [1.3, 5.3, -25]]) {
    const b = g.frame(...g.lngLatAt(f, rx + dx, ry), 9.5 + turn);
    for (const s of [-1, 1]) g.box(b, s * 1, 0, 0.24, 0.24, rz + up - 2, rz + up + 1.6, steel, MAT_STEEL);
    for (const h of [-2.2, 1.6]) g.box(b, 0, 0, 2.24, 0.24, rz + up + h, rz + up + h + 0.24, steel, MAT_STEEL);
  }
  g.strutLngLat([...g.lngLatAt(f, rx - 1.3, ry), rz + 5.1], [...g.lngLatAt(f, rx + 1.3, ry), rz + 5.1], 0.13, steel, MAT_STEEL);
  const [ox, oy] = [-67.4, 0.6], oz = over(0)(ox, oy);
  g.box(f, ox, oy, 1.8, 1.8, oz - 1, oz + 0.5, stone, MAT_STONE);
  for (let i = 0; i < 6; i++) g.frustum(f, ox, oy, 1.3 - i * 0.16, 1.3 - i * 0.16, oz + 0.5 + i * 0.7, 1.14 - i * 0.16, 1.14 - i * 0.16, oz + 1.2 + i * 0.7, i % 2 ? [0.5, 0.49, 0.44] : [0.12, 0.26, 0.36], MAT_STONE);
}
