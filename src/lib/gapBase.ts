import { along, lamp, litGlass, shade, slab } from "./buildingKit";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Two Folsom, Gap's headquarters, Robert A.M. Stern with Gensler, 2001.
 * Documented: red brick with large windows for six storeys, after the
 * warehouses around it, the lowest two of them faced in tawny French limestone
 * and "a good 30 feet" high, and a tower of the same limestone set back over
 * them. The walls above are in character.ts; this is the limestone base.
 * Guesses: how its bays, piers and ledges are set out, and every shade.
 * https://www.ramsa.com/expertise/project/gap-inc-offices
 * https://www.sfgate.com/news/article/Fall-into-Gap-of-mediocrity-Chain-headquarters-3314988.php
 */
export const gapBase: typeof LANDMARK_BUILDERS = [["Two Folsom base", build]];

const limestone: RGB = [0.7, 0.62, 0.49], pale: RGB = [0.78, 0.7, 0.57], metal: RGB = [0.13, 0.14, 0.14];
const HIGH = 9.2, FIRST = 4.7;
const outline: Point[] = [
  [-57.2, -1.5], [-34.1, 22], [-31.3, 19.7], [-21.9, 29.1], [-24.2, 31.4], [-1.1, 54.5], [53.5, -0.1], [30, -23.2],
  [27.6, -20.9], [18.2, -30.8], [20.5, -32.7], [-3, -56.2], [-5.9, -53.4], [-9.2, -56.2], [-57.7, -7.7], [-54.4, -4.4],
];

function build(g: GeoBuilder) {
  const f = g.frame(-122.39096, 37.7908);
  outline.forEach((corner, i) => {
    const { wall, span } = along(g, f, corner, outline[(i + 1) % outline.length]);
    if (span < 8) {
      slab(g, wall, 0, span, -0.2, 0.4, -1.5, HIGH + (i % 2 ? 0.1 : 0.3), limestone);
      return;
    }
    const bays = Math.round(span / 6.1), bay = span / bays;
    slab(g, wall, 0, span, 0, 0.75, -1.5, 0.75, shade(limestone, 0.8));
    for (let k = 0; k <= bays; k++) {
      const [l, r] = [Math.max(0, k * bay - 0.75), Math.min(span, k * bay + 0.75)];
      slab(g, wall, l, r, 0, 0.5, 0.75, HIGH - 0.26, limestone);
      // Courses cut into the piers.
      for (let z = 1.45; z < HIGH - 1.2; z += 0.74) slab(g, wall, k ? l - 0.17 : l, k < bays ? r + 0.17 : r, 0.5, 0.72, z, z + 0.62, limestone);
    }
    for (let k = 0; k < bays; k++) {
      const [l, r] = [k * bay + 0.75, (k + 1) * bay - 0.75], third = (r - l) / 3;
      litGlass(g, wall, [l, r], 0.1, [0.75, HIGH - 0.45], 3, 4, shade(lamp, 0.9));
      for (const u of [l + third, r - third]) slab(g, wall, u - 0.08, u + 0.08, 0.1, 0.3, 0.75, HIGH - 0.45, metal, MAT_STEEL, false);
      slab(g, wall, l, r, 0.1, 0.48, FIRST - 0.35, FIRST + 0.35, limestone, MAT_STONE, false, true);
    }
    slab(g, wall, 0, span, 0, 0.92, HIGH - 0.45, HIGH - 0.1, pale, MAT_STONE, true, true);
    slab(g, wall, 0, span, 0, 0.6, HIGH - 0.1, HIGH + 0.3, limestone);
  });
}
