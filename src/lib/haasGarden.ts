import type { Point } from "./catalog";
import { drape, rolling, trails } from "./drape";
import { kerbs } from "./groundwork";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { row, tree } from "./planting";

/**
 * The garden south of the Haas-Lilienthal House. Its bounds are the outlines
 * of the house and of the buildings south and west of it (OpenStreetMap), and
 * the slope is the map's terrain. Guessed: the lawn, the path, the hedges, the
 * beds, the bench, the trees and the look of the fence on Franklin Street.
 */
export const haasGarden: typeof LANDMARK_BUILDERS = [["Haas-Lilienthal garden", garden]];

const LAND = rolling(-30, -30, 10, [
  [77.6, 74.7, 73.4, 73.7, 73, 71.5, 71.4],
  [77.9, 74, 73.1, 73, 72.4, 71, 71],
  [76.6, 73.8, 73, 72.6, 72.1, 70.7, 70.7],
  [75.4, 73.2, 72.7, 72, 71.5, 70.4, 70.3],
  [74.1, 72.6, 72.1, 71.3, 70.8, 70, 70],
  [73.8, 71.8, 71.3, 70.6, 69.8, 69.6, 69.6],
  [72.3, 71.5, 70.8, 70, 69.6, 69.3, 69.3],
]);
const BASE = 72.2;
const over = (up: number) => (x: number, y: number) => LAND(x, y) - BASE + 0.45 + up;
const FRONT = 16.4;
const green: RGB = [0.115, 0.19, 0.08], hedge: RGB = [0.08, 0.14, 0.06], brick: RGB = [0.27, 0.165, 0.125], stone: RGB = [0.36, 0.345, 0.31], iron: RGB = [0.1, 0.105, 0.1];

function garden(g: GeoBuilder) {
  const f = g.frame(-122.424922, 37.793327, 9.6);
  drape(g, f, [[-8.4, -22.6], [FRONT, -22.6], [FRONT, 0.2], [9, 0.2], [9, -5], [-8.4, -5]], over(0), green, 3);
  // A brick path from the pavement to the back rooms, with a round for the bench.
  trails(g, f, [[[FRONT, -10.4], [9, -11.2], [2, -11.4], [-4, -12.2], [-8.2, -12.2]]], 0.75, over(0.2), brick, undefined, 1);
  drape(g, f, Array.from({ length: 14 }, (_, i): Point => [3 + 2.3 * Math.cos((i / 7) * Math.PI), -14.6 + 2.3 * Math.sin((i / 7) * Math.PI)]), over(0.32), () => [brick, MAT_STONE], 3);
  const z = over(0.32)(3, -15.4);
  g.box(f, 3, -15.7, 1.8, 0.55, z + 0.34, z + 0.52, [0.28, 0.2, 0.13], MAT_STONE);
  g.box(f, 3, -16.1, 1.8, 0.24, z + 0.52, z + 1, [0.28, 0.2, 0.13], MAT_STONE);
  for (const x of [2.3, 3.7]) g.box(f, x, -15.7, 0.24, 0.45, z - 0.4, z + 0.34, iron, MAT_STEEL);
  // Hedges against the neighbours, and shrubs at the foot of the house.
  for (let x = -7; x < 14; x += 3) g.box(f, x + 0.5, -21.9, 2.84, 1.1, over(-1)(x, -21.9), over(1.5)(x, -21.9), shade(hedge, 0.9 + 0.2 * noise(x, 2)), MAT_FOLIAGE);
  row(g, f, -7, 14, -20.7, over(0)(4, -20.7), 3, 0.6);
  row(g, f, -8, -5.4, -7.5, over(0)(-6, -7.5), 5, 0.6);
  row(g, f, -4.4, 1.6, -8.7, over(0)(-1, -8.7), 7, 0.6);
  row(g, f, 2.4, 8.6, -6.4, over(0)(5, -6.4), 9, 0.6);
  row(g, f, 9.4, 14.6, -7.6, over(0)(12, -7.6), 11, 0.55);
  for (const [i, [x, y, size]] of [[-5.4, -17.4, 0.95], [9, -17.2, 0.8], [13.4, -14.6, 0.7], [-2, -19.2, 0.6], [14, -19.6, 0.6]].entries()) tree(g, f, [x, y], i, size, over(0)(x, y), 1);
  // The fence on Franklin Street: iron between stone posts on a low wall, with a gate at the path and a gap at the steps.
  for (const [a, b] of [[-22.6, -11.5], [-9.3, 0.4], [4.85, 7]]) {
    kerbs(g, f, [[FRONT + 0.25, a], [FRONT + 0.25, b]], over(0), 0.45, stone, 1.6, 0.1);
    const n = Math.max(1, Math.round((b - a) / 3)), x = FRONT + 0.25;
    for (let i = 0; i <= n; i++) { const y = a + ((b - a) * i) / n, t = over(0)(x, y); g.box(f, x, y, 0.56, 0.56, t - 1.6, t + 1.5, stone, MAT_STONE); g.box(f, x, y, 0.9, 0.9, t + 1.5, t + 1.66, shade(stone, 1.2), MAT_STONE); }
    for (const up of [0.6, 1.25]) g.panel(f, [x, a, over(up)(x, a)], [x, b, over(up)(x, b)], [x, b, over(up + 0.08)(x, b)], [x, a, over(up + 0.08)(x, a)], iron, MAT_STEEL);
    for (let y = a + 0.4; y < b; y += 0.28) { const t = over(0)(x, y); g.panel(f, [x, y, t + 0.44], [x, y + 0.05, t + 0.44], [x, y + 0.05, t + 1.42], [x, y, t + 1.42], iron, MAT_STEEL); }
  }
}
