import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_STONE } from "./materials";
import { row, tree } from "./planting";
import { VISA_BLOCKS } from "./visaPlan";

/**
 * What grows on 300 Toni Stone Crossing: its terraces are known to be planted,
 * from the second floor to the fifth and round the top. The plants themselves
 * are guesses. visaFront.ts builds the ledges they stand on.
 */
export const visaTerraces: typeof LANDMARK_BUILDERS = [["300 Toni Stone Crossing terraces", build]];

const soil: RGB = [0.2, 0.165, 0.13];
const STREET = 6.4, STOREY = (64.008 - STREET) / 12, EDGE = 0.3, ROOF = 64.6;
/** Each front's left corner in metres from the middle, its length and heading. */
const FRONTS: [x: number, y: number, long: number, deg: number, planted: boolean][] = [
  [26.71, 25.03, 58.72, 175.16, true], // the park
  [31.51, -25.01, 50.28, 95.45, true], // the bay
  [-26.32, -29.99, 58.04, 4.92, false], // Toni Stone Crossing
  [-31.8, 29.99, 60.24, -84.56, false], // Bridgeview Way
];

function build(g: GeoBuilder) {
  const middle = g.frame(-122.388674, 37.775769);
  FRONTS.forEach(([x, y, long, deg, planted], side) => {
    // x runs along the front as seen from the street, and out is minus y.
    const f = g.frame(...g.lngLatAt(middle, x, y), deg + 180);
    const at = (u: number) => -u;
    let from = 0;
    VISA_BLOCKS[side].forEach(({ to, steps }, block) => {
      steps.forEach(([top, out], k) => {
        if (k === steps.length - 1 || top > 5) return;
        const back = steps[k + 1][1], z = STREET + (top - 1) * STOREY, edge = out + EDGE;
        const a = from * long + 0.45, b = to * long - 0.45, bed = Math.min(1.1, edge - back - 0.25);
        g.box(f, (at(a) + at(b)) / 2, edge - bed / 2, b - a, bed - 0.05, z + 0.06, z + 0.75, soil, MAT_STONE);
        row(g, f, at(a), at(b), edge - 0.35, z + 0.78, side * 40 + block * 9 + k, 0.7);
        // Small trees where a ledge is deep enough to stand on.
        if (edge - back > 1.5) for (let u = a + 1.6, i = 0; u < b - 1; u += 3.1 + (i++ % 3) * 0.7)
          tree(g, f, [at(u), edge - 0.75], side * 31 + block * 7 + i, 0.3 + 0.06 * (i % 3), z + 0.4, 0.3);
      });
      from = to;
    });
    if (!planted) return;
    // Round the top, inside the parapet.
    g.box(f, at(long / 2), -1.05, long - 4, 1.1, ROOF - 0.5, ROOF + 0.75, soil, MAT_STONE);
    row(g, f, at(2.5), at(long - 2.5), -0.95, ROOF + 0.7, side + 200, 0.75);
    for (let u = 4, i = 0; u < long - 3; u += 5.3 + (i++ % 4) * 1.3) tree(g, f, [at(u), -1.1], i + side * 17, 0.32 + 0.05 * (i % 3), ROOF + 0.5, 0.5);
  });
}
