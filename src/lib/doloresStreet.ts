import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import { kerbs } from "./groundwork";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { noise } from "./masonry";
import { palm, row } from "./planting";

/**
 * Dolores Street in front of the mission, with the green strip down its middle.
 * From OpenStreetMap: the kerbs of the four islands either side of 16th Street.
 * The slope is the map's terrain. Guessed: where each palm and shrub stands.
 */
export const doloresStreet: typeof LANDMARK_BUILDERS = [["Dolores Street palms", street]];

const LAND = rolling(20, -90, 20, [
  [22.7, 22.8, 22.6], [23, 22.9, 22.8], [23.1, 23.1, 23], [23.9, 23.2, 23.1], [24.3, 23.4, 23.2], [24.6, 23.6, 23.4], [24.1, 23.8, 23.7],
  [23.9, 23.7, 23.7], [23.9, 23.5, 23.4], [24.4, 23.3, 23.1], [24.3, 23.1, 23], [23.1, 22.8, 22.6], [23, 22.6, 22.4], [22.1, 22.2, 22.1],
]);
const height = (x: number, y: number) => LAND(x, y) - 22.8 + 0.15;
const ISLANDS = [[-76.6, -39.6], [-27.3, 25.5], [56.5, 109.3], [123.4, 160.4]];
const [middle, half] = [46.85, 3.15];
const grass: RGB = [0.12, 0.19, 0.085], stone: RGB = [0.4, 0.385, 0.355];

function street(g: GeoBuilder) {
  const f = g.frame(-122.4269, 37.76425, 4.5);
  ISLANDS.forEach(([low, high], n) => {
    const end = (y: number, from: number) => Array.from({ length: 7 }, (_, i): Point => {
      const a = from + (i * Math.PI) / 6;
      return [middle + half * Math.cos(a), y + half * Math.sin(a)];
    });
    const ring = [...end(low + half, Math.PI), ...end(high - half, 0)];
    drape(g, f, ring, height, grass, 4);
    kerbs(g, f, [...ring, ring[0]], height, 0.3, stone);
    const count = Math.round((high - low - 7) / 8.5);
    for (let i = 0; i <= count; i++) {
      const y = low + 3.5 + ((high - low - 7) * i) / count, k = i + 9 * n;
      palm(g, f, [middle + 0.7 * (noise(k) - 0.5), y], k + 2, height(middle, y), 0.95 + 0.2 * noise(k, 3));
      if (i === count) break;
      const bed = g.frame(...g.lngLatAt(f, middle, y + 2.2), 94.5);
      row(g, bed, 0, 3.6, 0, height(middle, y + 4), k, 0.75);
    }
  });
}
