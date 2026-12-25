import type { Point } from "./catalog";
import { along, lamp, litGlass, shade, slab } from "./buildingKit";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The foot of 90 New Montgomery, 1988. Documented by its letting brochures: a
 * lobby two storeys high behind glass from floor to ceiling, and a shop on the
 * corner of Mission Street. Guesses: that the lobby looks to New Montgomery,
 * the bays and piers, the canopy, the other shops to Mission, every colour.
 * https://www.loopnet.com/Listing/90-New-Montgomery-St-San-Francisco-CA/4045647/
 */
export const newMontgomery90: typeof LANDMARK_BUILDERS = [["90 New Montgomery lobby", build]];

const stone: RGB = [0.66, 0.6, 0.55], steel: RGB = [0.4, 0.42, 0.43], dark: RGB = [0.16, 0.17, 0.18];
const storey = 4.06, HIGH = 2 * storey;

function build(g: GeoBuilder) {
  const f = g.frame(-122.4009262, 37.7874356);
  const walls: [Point, Point, boolean][] = [[[4.7, 21.4], [21.4, 4.5], true], [[21.4, 3.1], [-3.2, -21.4], false]];
  for (const [a, b, lobby] of walls) {
    const { wall, span } = along(g, f, a, b), bays = Math.round(span / 4.8), bay = span / bays, half = 0.42;
    for (let k = 0; k <= bays; k++) {
      const [l, r] = [k ? k * bay - half : 0, k < bays ? k * bay + half : span];
      slab(g, wall, l, r, 0.05, 0.72, 0.6, HIGH - 0.1, stone);
      slab(g, wall, l - 0.16, r + 0.16, 0.05, 0.92, -1.2, 0.6, shade(stone, 0.75));
    }
    for (let k = 0; k < bays; k++) {
      const [l, r] = [k * bay + half, (k + 1) * bay - half], w = r - l;
      // The corner shop takes the first two bays round into Mission.
      const tall = lobby || k < 1;
      const top = tall ? HIGH - 0.35 : storey - 0.5;
      litGlass(g, wall, [l, r], 0.14, [0.05, top], 3, tall ? 4 : 2, shade(lamp, lobby ? 0.85 : 0.72));
      for (const t of [1 / 3, 2 / 3]) slab(g, wall, l + t * w - 0.09, l + t * w + 0.09, 0.12, 0.52, 0, top + 0.25, steel, MAT_STEEL);
      if (tall) slab(g, wall, l, r, 0.12, 0.32, storey - 0.16, storey + 0.04, steel, MAT_STEEL, false, true);
      else {
        slab(g, wall, l, r, 0.05, 0.69, top, storey + 0.35, dark, MAT_STEEL, false, true);
        slab(g, wall, l, r, 0.05, 0.36, HIGH - 0.95, HIGH - 0.1, shade(stone, 0.9), MAT_STONE, false, true);
      }
    }
    slab(g, wall, -0.2, span + 0.2, 0.05, 0.94, HIGH - 0.35, HIGH + 0.2, stone, MAT_STONE, true, true);
    if (!lobby) continue;
    const mid = (Math.floor(bays / 2) + 0.5) * bay;
    slab(g, wall, mid - 2.6, mid + 2.6, 0.94, 3, 3.5, 3.74, steel, MAT_STEEL, true, true);
  }
}
