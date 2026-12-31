import type { Point } from "./catalog";
import { noise, shade } from "./buildingKit";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_STEEL, MAT_STONE } from "./materials";
import { clay } from "./tileRoofs";
import { sides, type Side } from "./walls";

/**
 * The crown of 225 Bush, Standard Oil: George Kelham, 1922. Documented by the
 * firms that repaired it: terracotta cornices, a scroll block among them at
 * the 19th floor, and a hipped roof of clay tiles with copper gutters.
 * Guesses: every size and moulding, the pitch, and the shades. The survey has
 * a flat roof where the companies' logos lie, so the tiles stop short of it.
 * https://www.sgh.com/project/225-bush-street/
 * https://rainbow415.com/projects/225-bush-street/
 */
export const standardOil: typeof LANDMARK_BUILDERS = [["225 Bush crown", build]];

const TOP = 99.97, STOREY = TOP / 22;
const terracotta: RGB = [0.94, 0.88, 0.75], copper: RGB = [0.33, 0.47, 0.41];
const outline: Point[] = [
  [-2.3, 0.8], [4.7, -5.3], [10.3, -4.4], [14.4, 3.7], [19.3, 4.5], [23.2, -19.8], [42.7, -16.8],
  [35.7, 27.2], [-47.3, 13.7], [-48.7, 10.8], [-42, -30.8], [-21.5, -27.4], [-19.7, -25.2], [-23.3, -2.8],
];

function build(g: GeoBuilder) {
  const f = g.frame(-122.401243, 37.7908471);
  for (const side of sides(g, f, outline)) {
    cornice(g, f, side, 18 * STOREY, 0.85);
    cornice(g, f, side, TOP - 0.75, 1.35);
    tiles(g, side);
  }

  /** Clay tiles from the gutter up past the edge of the roof, and the back of the ridge. */
  function tiles(g: GeoBuilder, side: Side) {
    const edge: Point = [1.6, TOP + 0.1], ridge: Point = [-0.5, TOP + 1.7];
    const at = (t: number, k: number) => {
      const v = edge[0] + (ridge[0] - edge[0]) * k, [a, b] = [-side.left * v, side.long + side.right * v];
      return side.at(a + (b - a) * t, v, edge[1] + (ridge[1] - edge[1]) * k);
    };
    const n = Math.max(1, Math.round(side.long / 0.8)), rows = 4;
    for (let i = 0; i < n; i++) for (let k = 0; k < rows; k++)
      g.panel(f, at(i / n, k / rows), at((i + 1) / n, k / rows), at((i + 1) / n, (k + 1) / rows), at(i / n, (k + 1) / rows),
        shade(clay, 1 + 0.16 * noise(i + side.long, k)), MAT_STONE);
    const back = (t: number, z: number) => { const [x, y] = at(t, 1); return [x, y, z] as [number, number, number]; };
    g.panel(f, back(1, TOP + 1), back(0, TOP + 1), back(0, ridge[1]), back(1, ridge[1]), shade(terracotta, 0.6), MAT_STONE);
    course(g, f, side, 1.45, 1.75, TOP - 0.14, TOP + 0.12, copper, MAT_STEEL);
  }
}

/** A length of moulding, mitred with the ones next to it. */
function course(g: GeoBuilder, f: LocalFrame, side: Side, v0: number, v1: number, z0: number, z1: number, color: RGB, mat = MAT_STONE, lid = true) {
  const p = (v: number, z: number, far: boolean) => side.at(far ? side.long + side.right * v : -side.left * v, v, z);
  g.panel(f, p(v1, z0, false), p(v1, z0, true), p(v1, z1, true), p(v1, z1, false), color, mat);
  g.panel(f, p(v0, z0, false), p(v0, z0, true), p(v1, z0, true), p(v1, z0, false), color, mat);
  if (lid) g.panel(f, p(v1, z1, false), p(v1, z1, true), p(v0, z1, true), p(v0, z1, false), color, mat);
}

/** A frieze, scrolls under the shelf, and the shelf. */
function cornice(g: GeoBuilder, f: LocalFrame, side: Side, z: number, deep: number) {
  course(g, f, side, 0.1, 0.24, z - 1.25, z - 0.95, terracotta);
  course(g, f, side, 0.1, deep, z, z + 0.34, terracotta);
  course(g, f, side, 0.1, deep * 0.55, z - 0.25, z - 0.02, shade(terracotta, 0.92), MAT_STONE, false);
  const n = Math.floor(side.long / 1.25), from = (side.long - (n - 1) * 1.25) / 2;
  for (let i = 0; i < n && side.long > 2; i++) {
    const u = from + i * 1.25;
    side.fin(u - 0.2, u + 0.2, 0.1, deep * 0.8, z - 0.55, z - 0.27, shade(terracotta, 0.96));
    side.fin(u - 0.2, u + 0.2, 0.1, deep * 0.45, z - 0.9, z - 0.57, shade(terracotta, 0.9));
  }
}
