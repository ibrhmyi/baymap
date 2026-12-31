import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import { car, kerbs, lamp, rect } from "./groundwork";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";
import { tree } from "./planting";

/**
 * The court between the Opera House and the Veterans Building, and the ground
 * round them and Davies Symphony Hall. From OpenStreetMap: the lawn with its
 * ring, hedges, walks and 48 trees, the drive that loops round it, the lay-bys
 * on Van Ness Avenue, the parking behind the houses and beside Davies Hall,
 * and that hall's covered walk on Grove Street. Slopes are the map's terrain.
 * Guessed: the fence and its lamps, the street lamps, the cars and their bays,
 * the walk's roof and columns, and the trees on Grove Street.
 */
export const memorialCourt: typeof LANDMARK_BUILDERS = [["War Memorial Court", court], ["War Memorial streets", streets]];

const LAND = rolling(-100, -170, 20, [
  [19, 19, 18.9, 18.7, 18.6, 18.5, 18.4, 18.1, 18.2, 18],
  [19.1, 19.1, 19, 18.8, 18.6, 18.5, 18.3, 18.2, 18.3, 18],
  [18.9, 19.2, 19.4, 19, 18.6, 18.5, 18.4, 18.2, 18.3, 18.1],
  [19.4, 19.3, 19.3, 18.6, 18.5, 18.4, 18.5, 18.4, 18.4, 18.2],
  [19.5, 19, 17.9, 18.2, 18.5, 18.5, 18.6, 18.5, 18.5, 18.3],
  [19.8, 19.1, 18.5, 18.7, 19, 19, 18.9, 18.6, 18.7, 18.4],
  [20, 19.9, 19.7, 19.5, 19.3, 19.1, 18.9, 18.7, 19, 18.8],
  [20.1, 20.1, 20.4, 20.3, 20.2, 19.7, 19.5, 18.9, 19, 18.8],
  [20.2, 20.3, 20.7, 20.6, 20.5, 20.3, 20.3, 19.1, 19.2, 19.7],
  [20.5, 20.5, 20.8, 20.6, 20.6, 20.6, 20.6, 19.4, 19.6, 19.6],
  [20.7, 20.6, 20.6, 20.6, 20.6, 20.7, 20.5, 19.8, 19.9, 19.6],
  [20.9, 20.8, 20.4, 20.2, 20.1, 20.4, 20.4, 20, 20.1, 19.1],
  [21, 20.9, 20.5, 20.4, 20.3, 20.5, 20.4, 20.1, 20.2, 19.6],
  [21.4, 21, 20.7, 20.8, 20.1, 20.8, 20.7, 20.4, 20.6, 20.1],
  [21.9, 21.1, 20.7, 20.4, 19, 20.6, 20.8, 20.6, 20.8, 20.4],
  [22.1, 21.3, 20.9, 19.6, 17.9, 20.1, 20.8, 20.9, 21.1, 21.2],
  [22.4, 22.2, 22.1, 21.8, 21.5, 21.5, 21.4, 21.3, 21.5, 21.1],
  [22.6, 22.5, 22.1, 21.8, 21.8, 22.4, 21.7, 21.4, 21.6, 21.2],
]);
const BASE = 20.2;
const over = (up: number) => (x: number, y: number) => LAND(x, y) - BASE + 0.15 + up;
const place = (g: GeoBuilder) => g.frame(-122.4206, 37.7786, 9.2);
const TREES: Point[] = [[-16.3, 45.6], [-19.8, 45.5], [-23.3, 45.6], [-26.6, 45.8], [-30.3, 45.8], [-34.6, 45.8], [-37.9, 45.8], [-41.5, 45.7], [-45.2, 45.9], [-48.8, 45.9], [-52.6, 46], [-16.4, 41.3], [-19.5, 41.5], [-23.8, 41.5], [-27.1, 41.6], [-30.6, 41.7], [-34.8, 41.7], [-38.1, 41.6], [-42, 41.6], [-45.6, 41.7], [-49.1, 41.6], [-52.4, 41.7], [-16.1, 65.9], [-19.3, 66.3], [-22.9, 66.1], [-26.6, 66.4], [-30.3, 66.3], [-33.9, 66.3], [-37.3, 66], [-41, 66.1], [-44.7, 66.2], [-48.1, 66.2], [-52.1, 66.3], [-56, 66.3], [-55.9, 70.3], [-52, 70.6], [-48.9, 70.3], [-44.9, 70.4], [-41, 70.5], [-37.4, 70.4], [-33.9, 70.3], [-30.5, 70.3], [-26.6, 70.4], [-23.1, 70.1], [-19.4, 70.3], [-15.7, 70.2], [-55.8, 45.9], [-55.6, 41.6]];

const granite: RGB = [0.535, 0.51, 0.46], gilt: RGB = [0.56, 0.42, 0.16], iron: RGB = [0.055, 0.06, 0.075];
const paving: RGB = [0.3, 0.29, 0.27], tar: RGB = [0.185, 0.185, 0.19], paint: RGB = [0.44, 0.43, 0.4];

function court(g: GeoBuilder) {
  const f = place(g), z = 0.85, flat = (up: number) => () => z + up, hedge: RGB = [0.075, 0.135, 0.06];
  // One level terrace fills the space between the two houses.
  g.prism(f, rect(-64, 21.4, 28.6, 84.2), -2, z, shade(paving, 0.8), MAT_STONE, paving, MAT_STONE);
  trails(g, f, [[[-75, 35.7], [-18.2, 35.6], [-13.5, 35.9], [-8.7, 37.3], [-4.5, 39.8], [-1.2, 43.6], [1.1, 47.5], [2.4, 51.4], [2.9, 55.2], [2.3, 59.8], [1, 63.5], [-1.4, 67.7], [-4.8, 71.1], [-9.1, 73.6], [-13.5, 75], [-18.3, 75.2], [-75, 75.2]]], 2.7, flat(0.17), tar, (x) => x < -63.8, 1);
  const [cx, cy] = [-13.2, 55.8], arc = (r: number, from: number, to: number, n: number) =>
    Array.from({ length: n + 1 }, (_, i): Point => [cx + r * Math.cos(from + ((to - from) * i) / n), cy + r * Math.sin(from + ((to - from) * i) / n)]);
  // The lawn stops at a ring round the memorial, and beds hold the double rows of trees.
  drape(g, f, [[-55.7, 47.4], [-14.3, 47.2], ...arc(8.4, -1.7, -4.58, 14), [-14.4, 64.3], [-55.7, 63.9]], flat(0.2), [0.1, 0.175, 0.075], 7);
  for (const [low, high] of [[40.5, 46.2], [65.4, 71.2]]) {
    drape(g, f, rect(-55.7, -14.2, low, high), flat(0.18), [0.085, 0.13, 0.06], 7);
    trails(g, f, [[[-55, (low + high) / 2], [-15, (low + high) / 2]]], 0.75, flat(0.36), shade(paving, 1.2), undefined, 0.8);
  }
  for (const line of [
    [[-55.3, 64.6], [-14.8, 64.9]], [[-55.3, 46.7], [-14.7, 46.5]], [[-55.1, 71.6], [-14.4, 71.4], [-9.5, 70], [-4.5, 66.4], [-2.6, 61]],
    [[-55.1, 40.1], [-14.2, 39.9], [-8.6, 41.8], [-3.6, 46.2], [-2.5, 50.6]], [[4.2, 72.9], [8.4, 65], [19.1, 63]], [[3.7, 39], [8.2, 46.7], [19, 48.2]],
    [[-2.6, 60.7], [-5.9, 64.3], [-10.6, 66.3]], [[-2.5, 50.6], [-5.9, 47.2], [-10.7, 45.2]],
  ] as Point[][]) for (let i = 0; i + 1 < line.length; i++) {
    const { wall, span } = along(g, f, line[i], line[i + 1]);
    g.box(wall, span / 2, 0, span, 0.9, z - 0.3, z + 0.98 - (i % 2) * 0.16, hedge, MAT_FOLIAGE);
  }
  // Two curved blocks of stone stand in a ring of still water.
  g.cylinder(f, cx, cy, 6.2, 6.2, z - 0.4, 6.2, 6.2, z + 0.35, 32, shade(granite, 0.8), MAT_STONE, shade(granite, 0.7), MAT_STONE);
  g.cylinder(f, cx, cy, 5.7, 5.7, z + 0.3, 5.7, 5.7, z + 0.52, 32, [0.05, 0.075, 0.085], MAT_WATER, [0.05, 0.075, 0.085], MAT_WATER);
  for (const from of [-1.25, 1.9]) {
    const ring = [...arc(4.6, from, from + 2.5, 9), ...arc(3.4, from, from + 2.5, 9).reverse()];
    g.prism(f, ring, z, z + 2.7, shade(granite, 0.92), MAT_STONE, shade(granite, 1.05), MAT_STONE);
  }
  TREES.forEach((at, i) => tree(g, f, at, i, 0.56 + 0.1 * noise(i, 3), z, 2));
  for (const x of [-50, -36, -22]) for (const y of [39.1, 72.6]) lamp(g, f, x, y, z, 3.2);
  // The fence between the two houses, its gate and its lamps.
  for (let y = 38.4; y < 73.4; y += 0.55) {
    if (Math.abs(y - 55.6) < 3.1) continue;
    g.cylinder(f, 20.4, y, 0.1, 0.1, z, 0.09, 0.09, z + 2.7, 5, iron, MAT_STEEL);
    g.cylinder(f, 20.4, y, 0.12, 0.12, z + 2.7, 0.01, 0.01, z + 3.15, 5, gilt, MAT_STEEL);
  }
  for (const [a, b] of [[38.2, 52.4], [58.8, 73.2]]) for (const up of [0.45, 2.35]) g.box(f, 20.4, (a + b) / 2, 0.3, b - a, z + up, z + up + 0.2, iron, MAT_STEEL);
  for (const y of [38, 45.2, 52.4, 58.8, 66, 73.2]) {
    const tall = z + (Math.abs(y - 55.6) < 4 ? 4.6 : 3.4);
    g.box(f, 20.4, y, 0.9, 0.9, -1, tall - 0.3, shade(iron, 1.6), MAT_STEEL);
    g.box(f, 20.4, y, 1.15, 1.15, tall - 0.3, tall, gilt, MAT_STEEL);
    g.cylinder(f, 20.4, y, 0.24, 0.24, tall, 0.36, 0.36, tall + 0.85, 6, [0.9, 0.7, 0.44], MAT_EMISSIVE, gilt, MAT_STEEL);
    g.cylinder(f, 20.4, y, 0.42, 0.42, tall + 0.85, 0.03, 0.03, tall + 1.4, 6, gilt, MAT_STEEL);
  }
}

/** Kerbs on the avenue bend in to a lay-by before each house. */
const AVENUE: Point[] = [[41.5, -40.5], [41.5, -31], [35.5, -18], [35.5, 17], [41.5, 34], [41.5, 79], [36, 91], [36, 128], [41.5, 141], [41.5, 150]];

function streets(g: GeoBuilder) {
  const f = place(g);
  const walk = (ring: Point[], edge: Point[]) => {
    drape(g, f, ring, over(0), (x, y) => [shade(paving, 0.94 + 0.12 * noise(Math.round(x / 6), Math.round(y / 6))), MAT_STONE], 6);
    kerbs(g, f, edge, over(0), 0.17, shade(paving, 1.25));
  };
  walk([[21.6, -40.5], ...AVENUE, [21.6, 150]], AVENUE);
  walk(rect(-82, 21.4, -40.5, -26.4), [[-82, -40.5], [-61, -40.5]]);
  walk(rect(-62, 21.4, 142, 150), [[-62, 150], [21.4, 150]]);
  walk(rect(-82, -2, -66, -58), [[-82, -58], [-2, -58]]);
  walk(rect(33, 40, -146, -96), [[40, -146], [40, -96]]);
  trails(g, f, [[[-3, -41], [-4.4, -38.2], [-10.1, -33.8], [-15.6, -32.6], [-47.4, -32.8], [-55, -36.3], [-58, -41]]], 2.4, over(0.2), tar, (_, y) => y < -40.4, 1);

  // Behind the houses and west of Davies Hall the ground is asphalt, with cars in marked bays.
  for (const ring of [[[-82, 28.4], [-64.2, 28.4], [-64.2, 150], [-82, 150]], [[-81, -104], [-46.5, -104], [-46.5, -68], [-63.5, -68], [-66, -66.2], [-81, -66.2]]] as Point[][]) drape(g, f, ring, over(0), tar, 7, MAT_STONE);
  const bays = (x: number, low: number, high: number, turn: number, full: number) => {
    const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)], step = 2.7 / Math.abs(c);
    for (let y = low, k = 0; y <= high; y += step, k++) {
      drape(g, f, ([[-2.3, -0.1], [2.3, -0.1], [2.3, 0.1], [-2.3, 0.1]] as Point[]).map(([u, v]): Point => [x + u * c - v * s, y + u * s + v * c]), over(0.18), paint, 6, MAT_STONE);
      if (y + step <= high && noise(k + 3 * x, 2) < full) car(g, f, x, y + step / 2, over(0.05)(x, y + step / 2), turn, k * 5 + x);
    }
  };
  bays(-69.6, 93, 144, -35, 0.6); bays(-79, 92, 143, 215, 0.55); bays(-69.6, 42, 65, -35, 0.6);
  bays(-78, -101, -69, 180, 0.6); bays(-62.6, -90, -71, 0, 0.6); bays(-57.6, -90, -71, 180, 0.5);

  // The covered walk to the hall's side door.
  for (let i = 0; i < 6; i++) g.cylinder(f, -49.6 + i * 4.4, -60.6, 0.22, 0.22, -1, 0.22, 0.22, 3.9, 8, granite, MAT_STONE);
  g.box(f, -38.6, -63.4, 24.4, 6.8, 3.8, 4.4, shade(granite, 0.9), MAT_STONE);
  for (let i = 0; i < 6; i++) tree(g, f, [-79 + i * 5.4, -59.4], i + 60, 0.8, over(0)(-79 + i * 5.4, -59.4), 2);
  for (let i = 0; i < 5; i++) tree(g, f, [-23 + i * 4.8, -59.4], i + 70, 0.8, over(0)(-23 + i * 4.8, -59.4), 2);
  for (const [x, y] of [[39.8, -34], [34, -9], [34, 9], [39.8, 38], [39.8, 74], [34.4, 96], [34.4, 122], [39.8, 146], [-26, -39.4], [-70, -39.4], [-52, 148.6], [-20, 148.6], [-65.4, 90], [-65.4, 120], [-28, -58.8], [38.6, -104], [38.6, -134]]) lamp(g, f, x, y, over(0)(x, y), 4.6);
}
