import { along, noise, shade, slab } from "./buildingKit";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_FOLIAGE, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * The terraces of 201 Mission Street, Primiani Weaver, 1981. Documented: open
 * terraces off the lower floors, with planting. Guesses: that they lie on the
 * roof of the low wing along its long side, the beds and the trees.
 * https://www.loopnet.com/Listing/201-Mission-St-San-Francisco-CA/4045609/
 */
export const mission201: typeof LANDMARK_BUILDERS = [["201 Mission terraces", build]];

const cast: RGB = [0.55, 0.5, 0.42], leaf: RGB = [0.16, 0.26, 0.13];

function build(g: GeoBuilder) {
  const f = g.frame(-122.3948881, 37.7911853), deck = 15;
  const { wall, span } = along(g, f, [-16.6, 40], [51.8, -32.6]);
  const beds = 9, step = (span - 14) / beds;
  for (let i = 0; i < beds; i++) {
    const a = 7 + i * step, b = a + step - 1.8;
    // Both long sides show: one to the street, one to the terrace.
    slab(g, wall, a, b, -3, -1.6, deck, deck + 1.5, cast);
    g.panel(wall, [a, -3, deck], [b, -3, deck], [b, -3, deck + 1.5], [a, -3, deck + 1.5], shade(cast, 0.85), MAT_STONE);
    for (let k = 0; k < 5; k++) {
      const x = a + ((k + 0.5) * (b - a)) / 5, r = 0.5 + 0.2 * noise(i, k);
      g.dome(wall, x, -2.3, r, r, deck + 1.35, 0.7 + 0.35 * noise(k, i), 3, 7, shade(leaf, 0.85 + 0.4 * noise(i + k)), MAT_FOLIAGE);
    }
    tree(g, wall, [a + (0.3 + 0.4 * noise(i)) * (b - a), -2.3], i, 0.42, deck + 1.3, 0.6);
  }
}
