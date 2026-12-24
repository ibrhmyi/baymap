import { along, litGlass, shade, slab } from "./buildingKit";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_MEADOW, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * One Maritime Plaza, once the Alcoa Building, Skidmore, Owings & Merrill,
 * 1967: 25 storeys over a garage of three levels, braced from outside.
 * Documented: the bracing stands 18 inches clear of the curtain wall and is
 * clad in aluminum before brown glass; its main columns are 50 feet apart, and
 * they alone come down to the ground; the diagonals meet the floors at every
 * third one, and hangers between the columns at every sixth; the bracing ends
 * above the entrance floor. The outline divides into 50-foot bays, four by
 * two. Round it on the garage's roof is a public garden by Sasaki, Walker,
 * also 1967, crossed by the paths OpenStreetMap maps. Guesses: how thick the members are, the shade of the aluminum, how
 * the two floors at the top are finished, and what grows where in the garden.
 * https://www.som.com/projects/one-maritime-plaza/
 * https://en.wikipedia.org/wiki/One_Maritime_Plaza
 */
export const maritimePlaza: typeof LANDMARK_BUILDERS = [["One Maritime Plaza bracing", build], ["Maritime Plaza garden", garden]];

const aluminum: RGB = [0.43, 0.385, 0.34], pale: RGB = [0.5, 0.45, 0.4], stone: RGB = [0.5, 0.47, 0.43];
const STOREY = 120.4 / 30;
/** The garage's roof, the garden the tower stands in, and the braced floors. */
const GARDEN = 8.6, FOOT = 4 * STOREY, HEAD = 28 * STOREY, TOP = 120.4;
/** Eighteen inches clear of the glass. */
const CLEAR = 0.46;

function build(g: GeoBuilder) {
  const f = g.frame(-122.39924, 37.79562);
  const corners: Point[] = [[-22.1, 29.1], [10.4, 34.3], [20.3, -29.4], [-12.2, -34.6]];
  corners.forEach((corner, i) => {
    const { wall, span } = along(g, f, corner, corners[(i + 1) % 4]);
    const bays = Math.round(span / 15.24), bay = span / bays;
    for (let k = 1; k < bays; k++) slab(g, wall, k * bay - 0.5, k * bay + 0.5, CLEAR, 1.3, 2, TOP + 0.6, aluminum, MAT_STEEL);
    // A column to each corner, clear of both walls.
    g.box(wall, -CLEAR - 0.42, CLEAR + 0.42, 1, 1, 2, TOP + 0.6, aluminum, MAT_STEEL, pale, MAT_STEEL);
    for (let k = 0; k < bays; k++) {
      const [l, r] = [k * bay, (k + 1) * bay];
      const rise = 6 * STOREY;
      for (let z = FOOT; z < HEAD - 1; z += rise) {
        const [end, slope] = [0.55, rise / bay];
        // They stop at the columns, which stand further out.
        beam(g, wall, [l + end, z + end * slope], [r - end, z + rise - end * slope]);
        // The other one passes in two halves, so that the faces never meet.
        const cut = 0.502 + (0.42 * Math.hypot(bay, rise)) / (rise * bay);
        const at = (t: number): Point => [r - bay * t, z + rise * t];
        beam(g, wall, at(end / bay), at(1 - cut));
        beam(g, wall, at(cut), at(1 - end / bay));
        // A plate where they cross.
        const [u, y, m] = [(l + r) / 2, 1.12, z + rise / 2];
        g.panel(wall, [u - 0.95, y, m], [u, y, m - 1.45], [u + 0.95, y, m], [u, y, m + 1.45], aluminum, MAT_STEEL);
      }
      // The hanger halfway between the columns.
      slab(g, wall, (l + r) / 2 - 0.14, (l + r) / 2 + 0.14, CLEAR, 0.74, FOOT, HEAD, shade(aluminum, 0.9), MAT_STEEL, false);
      // The entrance floor is glass between the columns, set in under the tower.
      litGlass(g, wall, [l + 0.6, r - 0.6], 0.06, [GARDEN + 0.3, FOOT - 1.4], 8, 3);
      for (let i = 0; i <= 8; i++) slab(g, wall, l + 0.6 + (i * (bay - 1.2)) / 8 - 0.08, l + 0.6 + (i * (bay - 1.2)) / 8 + 0.08, 0.06, 0.24, GARDEN, FOOT - 1.4, shade(aluminum, 0.7), MAT_STEEL, false);
    }
    slab(g, wall, -1.12, span, 0, 1.12, FOOT - 1.4, FOOT - 0.35, aluminum, MAT_STEEL, "left", true);
    slab(g, wall, -1.12, span, 0, 1.12, HEAD - 0.4, HEAD + 0.4, aluminum, MAT_STEEL, "left", true);
    slab(g, wall, -1.12, span, 0, 1.12, TOP - 0.9, TOP + 0.4, aluminum, MAT_STEEL, "left", true);
    // Paving round it, at the level of the garden.
    slab(g, wall, -6, span, 0.02, 6, GARDEN - 1, GARDEN + 0.25, stone, MAT_STONE);
  });
}

/** Lawns and trees either side of the tower, a path between each two. */
function garden(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(-122.39924, 37.79562), -0.9, -0.1), 9.1);
  const floor = GARDEN + 0.45, lawn: RGB = [0.17, 0.27, 0.13], curb: RGB = [0.6, 0.57, 0.52];
  for (const side of [-1, 1]) {
    g.box(f, side * 34.6, 0, 23, 58, GARDEN - 0.5, floor, stone, MAT_STONE, stone, MAT_PAVING);
    for (const [i, y] of [-19.4, 0, 19.4].entries()) {
      g.box(f, side * 34.6, y, 17, 14.6, floor - 0.2, floor + 0.5, curb, MAT_STONE);
      g.box(f, side * 34.6, y, 16.2, 13.8, floor + 0.2, floor + 0.7, curb, MAT_STONE, lawn, MAT_MEADOW);
      for (const [k, [dx, dy]] of [[-5.4, -4], [5.2, -4.4], [-0.4, 0.6], [-5, 4.4], [5.6, 4]].entries())
        if (k !== 2 || i !== 1) tree(g, f, [side * 34.6 + dx, y + dy], i * 5 + k + (side + 1) * 9, 0.62 + 0.1 * (k % 3), floor + 0.6, 0.3);
      // Benches along the path.
      if (i) for (const x of [-4.5, 4.5]) g.box(f, side * 34.6 + x, y - 9.7, 2.4, 0.55, floor, floor + 0.45, curb, MAT_STONE);
    }
  }
}

/** A diagonal in the plane of the bracing, from a to b. */
function beam(g: GeoBuilder, wall: LocalFrame, a: Point, b: Point) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  // How far its edges are from its middle, straight up.
  const half = (0.42 * length) / Math.abs(b[0] - a[0]);
  const [back, front] = [CLEAR, 0.94];
  g.panel(wall, [a[0], front, a[1] - half], [b[0], front, b[1] - half], [b[0], front, b[1] + half], [a[0], front, a[1] + half], aluminum, MAT_STEEL);
  for (const side of [half, -half])
    g.panel(wall, [a[0], back, a[1] + side], [b[0], back, b[1] + side], [b[0], front, b[1] + side], [a[0], front, a[1] + side], side > 0 ? pale : shade(aluminum, 0.75), MAT_STEEL);
}
