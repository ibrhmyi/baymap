import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { isCut, LAYERS } from "./layersPlan";
import { MAT_STONE } from "./materials";
import { row, tree } from "./planting";

/**
 * The gardens on the terraces of 1090 Dr. Maya Angelou Lane. Known: GLS
 * planted them leafy low down and with tough succulents higher up, where the
 * wind is. The plants one by one are guesses. layersFront.ts builds the
 * terraces.
 */
export const layersTerraces: typeof LANDMARK_BUILDERS = [["1090 Dr. Maya Angelou Lane terraces", build]];

const soil: RGB = [0.22, 0.18, 0.14];
const STREET = 5.4, STOREY = (36 - STREET) / 8;
/** Each front's left corner in metres from the middle, its length and heading. */
const FRONTS: [x: number, y: number, long: number, deg: number][] = [
  [24.81, 37.56, 56.55, -176.22],
  [30.68, -33.0, 70.81, 94.76],
  [-23.89, -38.3, 54.83, 5.54],
  [-31.61, 33.83, 72.54, -83.89],
];

function build(g: GeoBuilder) {
  const middle = g.frame(-122.389429, 37.774999);
  FRONTS.forEach(([x, y, long, deg], side) => {
    const f = g.frame(...g.lngLatAt(middle, x, y), deg + 180);
    let from = 0;
    LAYERS[side].forEach(({ to, steps }, block) => {
      steps.forEach(([floor, out], k) => {
        const above = steps[k + 1]?.[1];
        if (above === undefined || !isCut(above) || isCut(out)) return;
        const z = STREET + (floor - 1) * STOREY, round = out > 1 ? Math.min(6.5, 3.1 * out) - out : 0,
          a = from * long + (side === 1 && !from ? round : 0.5), b = to * long - (side === 2 && to === 1 ? round : 0.5), seed = side * 40 + block * 9 + k;
        g.box(f, -(a + b) / 2, out - 0.72, b - a, 0.62, z + 0.06, z + 0.86, soil, MAT_STONE);
        // Leafy below, low and grey green above.
        row(g, f, -a, -b, out - 0.5, z + 0.92, seed, floor < 5 ? 0.7 : 0.48);
        if (floor < 5 && out > 1.5) for (let u = a + 2, i = 0; u < b - 1; u += 4.2 + (i++ % 3))
          tree(g, f, [-u, out - 0.85], seed + i, 0.27 + 0.05 * (i % 3), z + 0.5, 0.4);
      });
      from = to;
    });
  });
}
