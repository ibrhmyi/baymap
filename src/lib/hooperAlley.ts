import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * The alley between the two long buildings of 100 Hooper Street, by
 * Surfacedesign, 2018. Known: a pair of bridges, one over the other, joins the
 * buildings at their second and third floors (OpenStreetMap has where); linear
 * planters that take up the rain run down the middle as a spine, framed by
 * heavy benches of wood and concrete, with room beside them for delivery
 * trucks. Guesses: how many planters, what grows in them, the bridges' glazing.
 * https://www.sdisf.com/hooper-street
 * https://archello.com/project/100150-hooper
 */
export const hooperAlley: typeof LANDMARK_BUILDERS = [["100 Hooper alley", build]];

const concrete: RGB = [0.5, 0.49, 0.46], timber: RGB = [0.45, 0.31, 0.2], steel: RGB = [0.17, 0.18, 0.19], lit: RGB = [0.72, 0.6, 0.42], glass: RGB = [0.2, 0.26, 0.29], soil: RGB = [0.13, 0.2, 0.09];
/** Across the alley, from the near building's wall to the far one's. */
const NEAR = 13.75, FAR = 24.1;

function build(g: GeoBuilder) {
  // Along the alley from southwest to northeast.
  const f = g.frame(-122.399186, 37.768641, 45), mid = (NEAR + FAR) / 2;
  g.box(f, -0.5, mid, 156, FAR - NEAR - 0.1, -1, 0.14, concrete, MAT_STONE, [0.42, 0.41, 0.39], MAT_PAVING);

  for (const [lo, hi] of [[5.05, 8.45], [8.75, 12.15]]) {
    const x0 = -29.7, x1 = -24.7;
    g.box(f, (x0 + x1) / 2, mid, x1 - x0, FAR - NEAR, lo, lo + 0.4, steel, MAT_STEEL);
    g.box(f, (x0 + x1) / 2, mid, x1 - x0, FAR - NEAR, hi - 0.3, hi, steel, MAT_STEEL);
    for (const [x, side] of [[x0, -1], [x1, 1]] as const) {
      const at = (y: number, out: number, z: number): [number, number, number] => [x + side * out, y, z];
      const face = (a: number, b: number, out: number, z0: number, z1: number, color: RGB, material: number) => {
        const ring = [at(a, out, z0), at(b, out, z0), at(b, out, z1), at(a, out, z1)] as const;
        if (side > 0) g.panel(f, ring[0], ring[1], ring[2], ring[3], color, material);
        else g.panel(f, ring[1], ring[0], ring[3], ring[2], color, material);
      };
      for (let i = 0; i < 6; i++) {
        const a = NEAR + ((FAR - NEAR) * i) / 6, b = NEAR + ((FAR - NEAR) * (i + 1)) / 6;
        face(a, b, -0.4, lo + 0.4, hi - 0.3, i % 4 === 1 ? glass : lit, i % 4 === 1 ? MAT_STEEL : MAT_EMISSIVE);
        if (i) face(a - 0.06, a + 0.06, -0.17, lo + 0.4, hi - 0.3, steel, MAT_STEEL);
      }
      // A brace from corner to corner outside the glass.
      const [low, high] = lo < 6 ? [NEAR, FAR] : [FAR, NEAR], t = 0.13;
      const brace = [at(low, 0.06, lo + 0.4), at(high, 0.06, hi - 0.3 - t), at(high, 0.06, hi - 0.3), at(low, 0.06, lo + 0.4 + t)];
      if ((side > 0) !== (low < high)) brace.reverse();
      g.panel(f, brace[0], brace[1], brace[2], brace[3], steel, MAT_STEEL);
    }
  }

  // The spine: planters to one side of the middle, a bench along every other one.
  for (let i = 0; i < 11; i++) {
    const x = -70 + i * 13.4, y = mid + 1.6, long = 9.6;
    if (x > -36 && x < -18) continue;
    g.box(f, x, y, long, 2.2, 0, 0.5, concrete, MAT_STONE);
    g.box(f, x, y, long - 0.4, 1.8, 0.4, 0.73, soil, MAT_STONE, soil, MAT_FOLIAGE);
    for (let k = 0; k < 9; k++) {
      const n = Math.abs(Math.sin((i * 9 + k) * 12.9898) * 43758.5453) % 1;
      g.dome(f, x - long / 2 + 0.8 + k * 1, y + (n - 0.5) * 0.8, 0.45 + 0.25 * n, 0.45, 0.7, 0.4 + 0.75 * n, 2, 6, n > 0.6 ? [0.27, 0.31, 0.14] : [0.16, 0.25, 0.11], MAT_FOLIAGE);
    }
    if (i % 2) {
      g.box(f, x, y - 1.9, long * 0.62, 0.9, 0, 0.3, concrete, MAT_STONE);
      g.box(f, x, y - 1.9, long * 0.66, 1, 0.3, 0.52, timber, MAT_STEEL);
    }
    if (i % 3 !== 1) tree(g, f, [x + (i % 2 ? 2.4 : -2.2), y], i, 0.6, 0.6, 0.4);
  }
}
