import { along, lamp, slab } from "./buildingKit";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL } from "./materials";

/**
 * The entrance of the Hamm's Building, 1550 Bryant Street: a brewery of 1915,
 * offices since the 1980s. Documented: a steel canopy in the style of the old
 * works, put up with the new steel windows in 2012-13. Guesses: that it is at
 * the middle of the Bryant Street front, its size, and the rods that hold it.
 * https://sf.uli.org/event/sneak-peek-at-1550-bryant-hamms-brewery-building/
 * http://hillhouseconstruction.com/project/hamms-building-san-francisco/
 */
export const hammsBuilding: typeof LANDMARK_BUILDERS = [["Hamm's Building canopy", build]];

const steel: RGB = [0.16, 0.17, 0.18];

function build(g: GeoBuilder) {
  const f = g.frame(-122.4111618, 37.7675461);
  const { wall, span } = along(g, f, [30, 21.4], [32.8, -16.7]);
  const mid = span / 2, half = 4.6, out = 3, low = 3.7;
  // A deep channel all round, and a thin deck of steel over it.
  slab(g, wall, mid - half, mid + half, 0.4, out, low, low + 0.42, steel, MAT_STEEL, true, true);
  for (const u of [-3, -1, 1, 3]) g.flatPoly(wall, [[mid + u - 0.12, 1.5], [mid + u + 0.12, 1.5], [mid + u + 0.12, 1.9], [mid + u - 0.12, 1.9]], low - 0.22, lamp, MAT_EMISSIVE);
  // Rods from the wall above down to the front edge.
  for (const side of [-1, 1]) {
    const u = mid + side * (half - 0.7);
    g.panel(wall, [u - 0.05, 0.45, 7.1], [u + 0.05, 0.45, 7.1], [u + 0.05, out - 0.2, low + 0.42], [u - 0.05, out - 0.2, low + 0.42], steel, MAT_STEEL);
    g.panel(wall, [u, 0.45, 7.05], [u, 0.45, 7.17], [u, out - 0.2, low + 0.5], [u, out - 0.2, low + 0.4], steel, MAT_STEEL);
  }
}
