import { along, lamp, noise, shade, slab } from "./buildingKit";
import { DECK, notches } from "./carve";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * Park Tower, 250 Howard Street, Goettsch Partners, 2018: three slabs of glass
 * of different heights with 14 sky decks cut out of their corners, "parks in
 * the sky". Documented: the slabs (OpenStreetMap), the number of decks, that
 * each is three storeys tall, that they are stacked in the northwest and
 * southeast corners, the lower ones towards the transit center's roof park,
 * and that the tower cantilevers over them. Guesses: how many are in each
 * stack, how deep they go, and what grows and stands on them. The notches
 * themselves are cut by carve.ts; this is what is inside them.
 * https://en.wikipedia.org/wiki/Park_Tower_at_Transbay
 * https://sfyimby.com/2021/10/number-12-park-tower-at-transbay-250-howard-street-soma-san-francisco.html
 * https://www.gpchicago.com/architecture/park-tower-transbay/
 */
export const parkTower: typeof LANDMARK_BUILDERS = [["Park Tower sky decks", build]];

const metal: RGB = [0.62, 0.67, 0.71], dark: RGB = [0.14, 0.17, 0.2], pane: RGB = [0.2, 0.29, 0.38];
const paving: RGB = [0.52, 0.48, 0.43], ceiling: RGB = [0.6, 0.55, 0.48], planter: RGB = [0.44, 0.43, 0.41];
/** Offices with the lights on, as pale as the ones in the walls. */
const room: RGB = [0.76, 0.66, 0.5];
const STOREY = DECK / 3;

function build(g: GeoBuilder) {
  const f = g.frame(-122.394275, 37.790432);
  const k = 111_195 * Math.cos((37.790432 * Math.PI) / 180);
  // Howard Street runs northeast; the outline is surveyed clockwise.
  const [ne, se]: Point[] = [[0.7055, 0.7087], [0.7118, -0.7024]];
  const ways: [Point, Point][] = [[se, [-ne[0], -ne[1]]], [[-se[0], -se[1]], ne], [[-se[0], -se[1]], ne]];
  notches["b-250-howard-st"].forEach(([lng, lat, before, after, low, high], stack) => {
    const corner: Point = [(lng + 122.394275) * k, (lat - 37.790432) * 111_195];
    const [to, on] = ways[stack];
    const at = (back: number, out: number): Point => [corner[0] - to[0] * back + on[0] * out, corner[1] - to[1] * back + on[1] * out];
    const [a, b, c, inner] = [at(before, 0), corner, at(0, after), at(before, after)];
    const walls = [along(g, f, a, inner), along(g, f, inner, c)], edges = [along(g, f, a, b), along(g, f, b, c)];
    const up = ([x, y]: Point, z: number): Vec3 => [x, y, z];
    const flat = (z: number, color: RGB, material: number) => g.panel(f, up(a, z), up(b, z), up(c, z), up(inner, z), color, material);
    const face = (wall: LocalFrame, l: number, r: number, y: number, lo: number, hi: number, color: RGB, material = MAT_STEEL) =>
      g.panel(wall, [l, y, lo], [r, y, lo], [r, y, hi], [l, y, hi], color, material);

    for (let z = low, level = 0; z < high - 1; z += DECK, level++) {
      const floor = z + 0.14, head = Math.min(high, z + DECK) - (z + DECK < high - 1 ? 0.8 : 0.03);
      flat(floor, paving, MAT_PAVING);
      flat(head, ceiling, MAT_STONE);
      for (let i = 1; i < 4; i++)
        for (let j = 1; j < 3; j++) {
          const p = at((before * i) / 4, (after * j) / 3);
          g.flatPoly(f, [[p[0] - 0.22, p[1]], [p[0], p[1] - 0.22], [p[0] + 0.22, p[1]], [p[0], p[1] + 0.22]], head - 0.2, lamp, MAT_EMISSIVE);
        }
      // Three storeys of offices look out over it, some still at work.
      walls.forEach(({ wall, span }, side) => {
        const columns = Math.round(span / 1.5), wide = span / columns;
        for (let storey = 0; storey < 3; storey++) {
          const lo = Math.max(floor, z + storey * STOREY + 0.2), hi = Math.min(head, z + (storey + 1) * STOREY - 0.2);
          const busy = noise(level * 3 + storey + 40 * stack, side) > 0.45;
          for (let i = 0; i < columns; i++) {
            const lit = busy && noise(i + 7 * storey, level + 20 * side + stack) > 0.25;
            const tone = 0.75 + 0.4 * noise(i, storey + level * 5);
            face(wall, i * wide, (i + 1) * wide, 0.03, lo, hi, lit ? shade(room, tone * 0.85) : shade(pane, tone), lit ? MAT_EMISSIVE : MAT_STEEL);
          }
          if (storey) slab(g, wall, side * 0.5, span, 0.03, 0.5, lo - 0.4, lo, metal, MAT_STEEL, false);
        }
        for (let i = 1; i < columns; i++) slab(g, wall, i * wide - 0.08, i * wide + 0.08, 0.03, 0.26, floor, head, metal, MAT_STEEL);
      });
      edges.forEach(({ wall, span }, side) => {
        // The edge of the floor, in line with the glass above and below.
        if (level) face(wall, 0, span, 0, z - 0.8, floor, metal);
        else face(wall, 0, span, 0, z, floor, metal);
        // A rail of glass, and planting behind it.
        g.box(wall, span / 2, -0.14, span - 0.1, 0.18, floor + 1.14, floor + 1.24, metal, MAT_STEEL);
        for (let u = 0; u <= span + 0.01; u += span / Math.round(span / 2)) face(wall, Math.min(span - 0.1, u), Math.min(span - 0.04, u + 0.06), -0.3, floor, floor + 1.16, dark);
        const [from, to_] = side ? [2.6, span - 1] : [1, span - 2.6];
        g.box(wall, (from + to_) / 2, -1, to_ - from, 0.9, floor, floor + 0.55, planter, MAT_STONE, [0.17, 0.15, 0.12], MAT_STONE);
        for (let u = from + 0.5, i = 0; u < to_ - 0.3; u += 1.05, i++) {
          const wide = 0.5 + 0.25 * noise(i, level + stack), tall = 0.6 + 0.6 * noise(i + 3, level + side);
          g.dome(wall, u, -1, wide, wide * 0.8, floor + 0.5, tall, 2, 6, shade([0.15, 0.25, 0.13], 0.85 + 0.4 * noise(i, side)), MAT_FOLIAGE);
        }
        const middle = (from + to_) / 2 + (noise(level, side + stack) - 0.5) * 2;
        tree(g, wall, [middle, -2.1], level * 5 + side + stack * 11, 0.44, floor, 0.05);
      });
    }
  });
}
