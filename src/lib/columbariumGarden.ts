import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import { kerbs, lamp } from "./groundwork";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, noise, shade } from "./masonry";
import { MAT_FOLIAGE, MAT_STONE } from "./materials";
import { row, tree } from "./planting";

/**
 * The Columbarium's garden. From OpenStreetMap: the two lawns that curve round
 * the rotunda, the drive from Loraine Court and one tree; the slope is the
 * map's terrain. Guessed: the lawn west of the drive, hedges, flower beds,
 * urns, benches, lamps, the gate posts and all the other trees.
 */
export const columbariumGarden: typeof LANDMARK_BUILDERS = [["Columbarium garden", garden]];

const LAND = rolling(-50, -40, 10, [
  [68.5, 69.2, 69.9, 70.1, 70.2, 70, 70, 70.2, 70.4, 70.4],
  [69.2, 69.6, 70, 70, 70.2, 70.1, 70, 70.1, 70.1, 70.3],
  [69.4, 69.8, 69.9, 69.8, 70, 70, 70, 69.9, 69.9, 70.1],
  [69.3, 69.8, 69.9, 69.6, 69.8, 69.9, 69.9, 69.9, 69.8, 69.9],
  [66.2, 69.5, 69.9, 69.8, 69.9, 69.9, 69.9, 69.9, 69.9, 69.8],
  [63.9, 65.6, 68.2, 69.8, 69.9, 69.9, 69.9, 69.9, 69.9, 69.3],
  [63.3, 63.6, 66, 69.8, 69.8, 69.9, 69.9, 69.9, 69.9, 69.1],
  [63, 62.8, 65.7, 68.6, 69, 69.2, 69.3, 69.4, 69, 67.5],
  [63.6, 63.4, 64.7, 66.5, 67.6, 68.1, 68.2, 68, 67.1, 66.2],
]);
const BASE = 69.7;
const over = (up: number) => (x: number, y: number) => LAND(x, y) - BASE + 0.45 + up;

const EAST: Point[] = [[19.4, 5], [25.9, 4.6], [25.9, -0.3], [30.8, -1.7], [31.8, -18.3], [8.4, -22.8], [7.4, -8], [12.4, -6.1], [15.7, -2.8], [17.1, 1.7]];
const NORTH: Point[] = [[-21.5, 8.7], [-21.4, 20.2], [-9.4, 20], [-7.2, 21.7], [-4.6, 23.2], [-0.1, 24.5], [2.6, 24.8], [6, 24.6], [12.2, 22.2], [14.8, 19.8], [27, 20.5], [28, 19.1], [28.1, 14.3], [26.9, 14.2], [26.2, 9.7], [26.7, 7], [18.6, 7.2], [14.1, 15.4], [8, 18.1], [2.4, 20.5], [-2.5, 19.6], [-5.9, 16.4], [-10.1, 11.8], [-10.3, 8.6]];
const WEST: Point[] = [[-25, -12.6], [-9, -13.4], [-5.4, -16.4], [-0.9, -24], [-8, -26.6], [-26, -29.4]];
const DRIVE: Point[] = [[-25, 8.6], [-25, -12.6], [-9, -13.4], [-5.4, -16.4], [-0.9, -24], [8.4, -22.8], [7.4, -8], [12.4, -6.1], [15.7, -2.8], [17.1, 1.7], [19.4, 5], [25.9, 4.6], [26.7, 7], [18.6, 7.2], [14.1, 15.4], [8, 18.1], [2.4, 20.5], [-2.5, 19.6], [-5.9, 16.4], [-10.1, 11.8], [-10.3, 8.6]];
const grass: RGB = [0.12, 0.2, 0.085], hedge: RGB = [0.08, 0.145, 0.065], stone: RGB = [0.44, 0.42, 0.375];

function garden(g: GeoBuilder) {
  const f = g.frame(-122.4571, 37.7806, 0);
  drape(g, f, DRIVE, over(0), (x, y) => [shade([0.29, 0.28, 0.26], 0.94 + 0.12 * noise(Math.round(x / 4), Math.round(y / 4))), MAT_STONE], 4);
  for (const ring of [EAST, NORTH, WEST]) {
    drape(g, f, ring, over(0.2), grass, 4);
    kerbs(g, f, [...ring, ring[0]], over(0), 0.38, stone, 1, 0.14);
  }
  // Clipped hedges follow the curve of the lawns, open where one can step on to the grass.
  for (const line of [[[7.9, -21.5], [7.1, -9]], [[8.2, -7.1], [12.2, -5.4]], [[16.2, -1], [17.4, 2.8]], [[18, 9.4], [15, 14.6]], [[-6.6, 16.8], [-9.6, 13.4]], [[-11.6, 9.4], [-20.6, 9.5]], [[-24, -13.5], [-10, -14.2]], [[-6, -17.5], [-2.2, -23.4]]] as Point[][]) {
    const [a, b] = line, { wall, span } = along(g, f, a, b), z = over(0.2)((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    g.box(wall, span / 2, 0.9, span, 0.8, z - 0.8, z + 0.85, hedge, MAT_FOLIAGE);
    row(g, { ...wall, ...spot(g, wall, 0, 2) }, 0.3, span - 0.3, 0, z - 0.05, a[0] + b[1], 0.42);
  }
  // Beds of roses at the foot of the wall, between the four porches.
  for (let k = 0; k < 4; k++) for (const turn of [22, 45, 68]) {
    const a = ((k * 90 + turn) * Math.PI) / 180, bed = g.frame(...g.lngLatAt(f, 2 + 11.2 * Math.cos(a), 6.8 + 11.2 * Math.sin(a)), k * 90 + turn + 90);
    row(g, bed, -1.9, 1.9, 0, over(0)(2 + 11.2 * Math.cos(a), 6.8 + 11.2 * Math.sin(a)), k * 7 + turn, 0.5);
    for (let i = 0; i < 4; i++) { const x = -1.6 + i * 1.05; g.dome(bed, x, 0.5 * (noise(i, turn) - 0.5), 0.16, 0.16, over(0.8)(2 + 11.2 * Math.cos(a), 6.8 + 11.2 * Math.sin(a)), 0.26, 2, 6, ([[0.5, 0.12, 0.14], [0.6, 0.5, 0.42], [0.55, 0.28, 0.3]] as RGB[])[(i + k) % 3], MAT_FOLIAGE); }
  }
  for (const [i, [x, y, size]] of [[-7.7, -22.2, 0.9], [-18, -20, 1], [-21, -25, 0.8], [12, -12.5, 0.75], [19, -8.5, 1], [27, -7, 0.85], [25, -14.5, 1.05], [14.5, -18.4, 0.8], [21.5, 1, 0.7], [23, 11.8, 0.8], [22.5, 17, 0.9], [-17.5, 14.5, 0.95], [-12.6, 17, 0.7]].entries()) tree(g, f, [x, y], i, size, over(0.2)(x, y));
  // Urns either side of the way in, benches on the drive, and posts at the gate.
  for (const [x, y] of [[-4.6, -8.6], [8.4, -10], [-10.8, 5], [14, 10.8]]) {
    const z = over(0)(x, y);
    g.box(f, x, y, 0.8, 0.8, z - 0.5, z + 0.9, stone, MAT_STONE);
    g.cylinder(f, x, y, 0.22, 0.22, z + 0.85, 0.5, 0.5, z + 1.6, 10, shade(stone, 1.2), MAT_STONE, hedge, MAT_FOLIAGE);
    g.dome(f, x, y, 0.46, 0.46, z + 1.55, 0.5, 3, 8, [0.15, 0.24, 0.1], MAT_FOLIAGE);
  }
  for (const [x, y, turn] of [[-15, 7.2, 0], [-15, -11.4, 0], [-20.5, 7.2, 0]]) { const z = over(0)(x, y), b = g.frame(...g.lngLatAt(f, x, y), turn); g.box(b, 0, 0, 1.9, 0.6, z + 0.3, z + 0.5, [0.27, 0.2, 0.13], MAT_STONE); for (const s of [-0.7, 0.7]) g.box(b, s, 0, 0.24, 0.5, z - 0.3, z + 0.3, stone, MAT_STONE); }
  for (const [x, y] of [[-0.1, -23.4], [7.4, -22]]) { const z = over(0)(x, y); g.box(f, x, y, 0.9, 0.9, z - 1, z + 2.2, stone, MAT_STONE); g.box(f, x, y, 1.15, 1.15, z + 2.2, z + 2.45, shade(stone, 1.15), MAT_STONE); g.dome(f, x, y, 0.3, 0.3, z + 2.45, 0.5, 3, 8, stone, MAT_STONE); }
  for (const [x, y] of [[-4.8, -14.9], [8.6, -14], [-24, -4], [20.6, 8.4]]) lamp(g, f, x, y, over(0)(x, y), 3.2);
}

const spot = (g: GeoBuilder, f: Parameters<GeoBuilder["lngLatAt"]>[0], x: number, y: number) => { const [lng, lat] = g.lngLatAt(f, x, y); return { lng, lat }; };
