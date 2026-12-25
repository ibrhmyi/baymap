import { along, noise, shade } from "./buildingKit";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_FOLIAGE, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * The roof terraces of Foundry Square: STUDIOS with Jim Jennings, landscape by
 * SWA, 2003-14. Documented: each building draws its top floors back at the
 * eighth, and the setbacks are landscaped terraces. Guesses: the beds along the
 * edge, the small trees, the benches. No drawing of the planting was found.
 * https://studios.com/foundry-square.html
 * https://architizer.com/projects/foundry-square/
 */
export const foundryTerraces: typeof LANDMARK_BUILDERS = [["Foundry Square terraces", build]];

// Each building's middle, the height of its setback with the roof's cap, and
// the edges of the terraces, walked clockwise in metres east and north.
const terraces: [Point, number, [Point, Point][]][] = [
  [[-122.39585785, 37.78916185], 33.6, [
    [[-9.5, -29], [-23.8, -43]], [[-25.8, -40.4], [-34.2, -31.6]], [[-32.6, -27.6], [-45.3, -14.7]], [[-44.8, -12.8], [-31, 1.1]],
  ]],
  [[-122.3950686, 37.78854685], 30.6, [
    [[-9, -29.8], [-23.9, -44.3]], [[-25, -43.6], [-34, -34.5]], [[-34.4, -32.9], [-47.4, -19.8]], [[-51, -14.1], [-38, -1.3]],
    [[9.5, -44.1], [-6.4, -59.8]], [[-7.8, -59.8], [-18.2, -49.1]], [[-17.7, -47.2], [-4.6, -34.2]],
  ]],
  [[-122.39671555, 37.78849475], 33.3, [
    [[-1, 29.3], [6.1, 36.2]], [[7.5, 36.2], [20.6, 23.2]], [[23.9, 25.1], [34.4, 14.9]], [[33.9, 13], [27.8, 6.9]],
  ]],
  [[-122.39610565, 37.78795505], 32.1, [
    [[42.5, 10.7], [30, -1.9]], [[23.3, 31.5], [42.9, 12.6]], [[15.4, 24.9], [21.9, 31.5]], [[-1, 37.6], [12.8, 25.2]],
  ]],
];
const box: RGB = [0.5, 0.49, 0.46], leaf: RGB = [0.17, 0.27, 0.13], wood: RGB = [0.4, 0.28, 0.18];

function build(g: GeoBuilder) {
  terraces.forEach(([at, deck, edges], n) => {
    const f = g.frame(...at);
    edges.forEach(([a, b], k) => {
      const { wall, span } = along(g, f, a, b), beds = Math.max(1, Math.round((span - 2.4) / 6)), step = (span - 2.4) / beds;
      for (let i = 0; i < beds; i++) {
        const seed = 31 * n + 7 * k + i, l = 1.2 + i * step + 0.45, r = l + step - 0.9, mid = (l + r) / 2;
        g.box(wall, mid, -1.6, r - l, 1.3, deck - 0.2, deck + 0.75, box, MAT_STONE, [0.12, 0.1, 0.08], MAT_STONE);
        const tufts = Math.round((r - l) / 0.95);
        for (let j = 0; j < tufts; j++) {
          const wide = 0.42 + 0.18 * noise(seed, j);
          g.dome(wall, l + ((j + 0.5) * (r - l)) / tufts, -1.6 + 0.2 * (noise(j, seed) - 0.5), wide, wide, deck + 0.62, 0.55 + 0.4 * noise(seed + j), 3, 6, shade(leaf, 0.8 + 0.5 * noise(j + seed, 3)), MAT_FOLIAGE);
        }
        if ((i + k) % 2 === 0) tree(g, wall, [mid, -1.6], seed, 0.4, deck + 0.6, 0.5);
        else g.box(wall, mid, -2.75, Math.min(2.4, r - l), 0.5, deck + 0.05, deck + 0.46, wood);
      }
    });
  });
}
