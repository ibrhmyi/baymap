import type { Point } from "./catalog";
import { along, lamp, litGlass, shade, slab } from "./buildingKit";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The entrance of 221 Main. Documented by its makers, ESI Design: a ribbon of
 * lights 25 feet wide and 126 long climbs the back wall of the lobby, runs out
 * along its ceiling and the canopy over the door, and folds up onto the front
 * of the building, with scenes of the sea and the woods behind etched glass.
 * Guesses: where along Main Street the door is, how high the fold goes, the
 * piers and doors, and the picture shown.
 * https://esi.nbbj.com/work/221-main-street
 * https://www.detailedsolutions.com/projects/221-main-street
 */
export const main221: typeof LANDMARK_BUILDERS = [["221 Main entrance", build]];

const WIDE = 7.6, HEAD = 5.2, REACH = 3.2, FOLD = 3.9;
const stone: RGB = [0.62, 0.58, 0.51], steel: RGB = [0.24, 0.25, 0.26];

function build(g: GeoBuilder) {
  const f = g.frame(-122.39216815, 37.79038795);
  // Main Street's wall, from its northern end.
  const a: Point = [-38.7, -10.8], b: Point = [-9.1, -40.5];
  const { wall, span } = along(g, f, b, a), mid = span / 2, l = mid - WIDE / 2, r = mid + WIDE / 2;
  litGlass(g, wall, [l, r], 0.3, [0.05, HEAD - 0.1], 5, 2, shade(lamp, 1.05));
  for (const u of [l - 0.9, r]) slab(g, wall, u, u + 0.9, 0.05, 0.95, -1.2, HEAD + FOLD + 0.7, stone);
  for (let i = 1; i < 5; i++) slab(g, wall, l + (i * WIDE) / 5 - 0.08, l + (i * WIDE) / 5 + 0.08, 0.3, 0.62, 0.05, HEAD - 0.1, steel, MAT_STEEL);
  slab(g, wall, l, r, 0.3, 0.46, 2.5, 2.66, steel, MAT_STEEL, false, true);
  // The canopy: a thin frame, the lights on its underside and up the front.
  slab(g, wall, l + 0.2, r - 0.2, 0.05, REACH, HEAD + 0.12, HEAD + 0.5, steel, MAT_STEEL, true, true);
  slab(g, wall, l - 1.1, r + 1.1, 0.05, 1.15, HEAD + FOLD + 0.5, HEAD + FOLD + 0.95, stone, MAT_STONE, true, true);
  const cols = 38, rows = 18, step = WIDE / cols;
  const sea = (i: number, k: number): RGB => {
    // A swell under a pale sky: k runs from the edge of the canopy to the top of the fold.
    const crest = 0.5 + 0.09 * Math.sin(i * 0.33) + 0.05 * Math.sin(i * 0.81 + 1.7), t = k + 0.035 * Math.sin(i * 1.3 + k * 21);
    const foam = Math.max(0, 1 - Math.abs(t - crest) / 0.06);
    const base: RGB = t < crest ? [0.03 + 0.1 * t, 0.2 + 0.5 * t, 0.3 + 0.42 * t] : [0.36 + 0.3 * (t - crest), 0.5 + 0.1 * t, 0.6];
    return base.map((c) => c + (0.82 - c) * foam * 0.8) as RGB;
  };
  for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) {
    const x = l + i * step, z = HEAD + 0.5 + (k * FOLD) / rows, y = 0.22;
    g.panel(wall, [x, y, z], [x + step, y, z], [x + step, y, z + FOLD / rows], [x, y, z + FOLD / rows], sea(i, (k + 0.5) / rows), MAT_EMISSIVE);
  }
  for (let i = 2; i < cols - 2; i += 2)
    g.panel(wall, [l + i * step, 0.4, HEAD - 0.05], [l + (i + 2) * step, 0.4, HEAD - 0.05], [l + (i + 2) * step, REACH - 0.1, HEAD - 0.05], [l + i * step, REACH - 0.1, HEAD - 0.05], sea(i, 0.2), MAT_EMISSIVE);
}
