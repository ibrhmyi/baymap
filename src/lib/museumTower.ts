import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_STONE } from "./materials";
import { sides } from "./walls";

/**
 * The St. Regis Museum Tower, 685 Mission Street, Skidmore, Owings & Merrill,
 * 2005. Known: a tower of concrete 484 feet high behind architectural precast,
 * each panel with one window set as deep as could be; two colours and two
 * textures to a panel, cast so that upright and level strips seem to pass over
 * and under each other, a weave across the whole front. The walls stand where
 * the map has them. Guesses: how wide a strip is, the bays, which strips are
 * the darker ones and their shades. The low floors, among them the museum's,
 * are the map's own.
 * https://www.clarkpacific.com/project/st-regis-hotel-and-museum-tower/
 * https://www.clarkpacific.com/pci-design-award-best-mixed-use-building/
 * https://en.wikipedia.org/wiki/St._Regis_Museum_Tower
 */
export const museumTower: typeof LANDMARK_BUILDERS = [["St. Regis Museum Tower", build]];

const TOP = 136.9, SHOULDER = 82.3, FOOT = 27.8, STOREY = TOP / 42;
const TOWER: Point[] = [[-20, 3.1], [2.6, -20], [20, -3.1], [-2.6, 20]];
/** The storeys under it, wider on two sides. */
const SLAB: Point[] = [[25.6, -4.9], [-4, 24.8], [-25.8, 3.1], [-18.2, -4.4], [-22, -8.1], [-21, -9.2], [-34.3, -22.4], [-13, -44]];
const upright: RGB = [0.6, 0.56, 0.485], level: RGB = [0.5, 0.465, 0.4], ground: RGB = [0.385, 0.355, 0.305], shade: RGB = [0.24, 0.22, 0.195];

function build(g: GeoBuilder) {
  const f = g.frame(-122.401334, 37.786358);
  weave(g, f, TOWER, SHOULDER, TOP);
  weave(g, f, SLAB, FOOT, SHOULDER);
}

function weave(g: GeoBuilder, f: LocalFrame, ring: Point[], from: number, to: number) {
  const floors = Math.round((to - from) / STOREY), up = (to - from) / floors;
  sides(g, f, ring).forEach((s, k) => {
    if (s.long < 3) {
      s.rect(-0.66 * s.left, s.long + 0.66 * s.right, 0.66, from, to + 1.1, upright);
      return;
    }
    const count = Math.max(1, Math.round(s.long / 3.1)), wide = s.long / count, post = 0.4, beam = 0.46, out = 0.66, back = 0.44, pane = 0.1, gap = 0.08;
    // Where a strip ends; in a corner that turns inward it has to be wider to show.
    const [first, last] = [s.left < 0 ? 1 : post, s.long - (s.right < 0 ? 1 : post)];
    const before = (i: number) => (i < count ? i * wide - post : last), after = (i: number) => (i ? i * wide + post : first);
    // What the strips lie on: the uprights whole, the level ones between them.
    for (let i = 0; i <= count; i++)
      s.rect(i ? before(i) : -back * s.left, i < count ? after(i) : s.long + back * s.right, back, from, to, ground);
    for (let j = 0; j <= floors; j++) for (let i = 0; i <= count; i++) {
      const z = from + j * up, [lo, hi] = [j ? z - beam : z, j < floors ? z + beam : z];
      if (i < count) {
        const [a, b, top] = [after(i), before(i + 1), z + up - (j < floors - 1 ? beam : 0)];
        s.rect(a, b, back, lo, hi, ground);
        if (j < floors) {
          s.pane(a, b, pane, hi, top, k * 97 + i * 13 + j * 7);
          s.flat(a, b, pane, back, hi, ground);
          g.panel(f, s.at(a, pane, top), s.at(b, pane, top), s.at(b, back, top), s.at(a, back, top), shade, MAT_STONE);
          g.panel(f, s.at(a, back, hi), s.at(a, pane, hi), s.at(a, pane, top), s.at(a, back, top), shade, MAT_STONE);
          g.panel(f, s.at(b, pane, hi), s.at(b, back, hi), s.at(b, back, top), s.at(b, pane, top), shade, MAT_STONE);
        }
      }
      // At every other crossing the upright strip lies on top, at the rest the level one.
      const corner = i === 0 || i === count;
      if (corner || (i + j) % 2 === 0) {
        const reach = corner ? up / 2 : up - beam - gap;
        const [a, b] = [i ? before(i) : -out * s.left, i < count ? after(i) : s.long + out * s.right];
        const [foot, head] = [Math.max(from, z - reach), Math.min(to, z + reach)];
        s.rect(a, b, out, foot, head, upright);
        // Its edges, save at a corner, where the next front goes on from it.
        if (i) g.panel(f, s.at(a, back, foot), s.at(a, out, foot), s.at(a, out, head), s.at(a, back, head), upright, MAT_STONE);
        if (i < count) g.panel(f, s.at(b, out, foot), s.at(b, back, foot), s.at(b, back, head), s.at(b, out, head), upright, MAT_STONE);
      } else if (j && j < floors) {
        const [a, b] = [after(i - 1) + gap, before(i + 1) - gap];
        s.rect(a, b, out, lo, hi, level);
        s.flat(a, b, back, out, hi, level);
        g.panel(f, s.at(a, back, lo), s.at(b, back, lo), s.at(b, out, lo), s.at(a, out, lo), shade, MAT_STONE);
      }
    }
    // The coping, and the back of the parapet.
    const [rim, inner] = [out + 0.12, 0.05], edge = (v: number, z: number, end: boolean) => s.at(end ? s.long + v * s.right : -v * s.left, v, z);
    s.rect(-rim * s.left, s.long + rim * s.right, rim, to, to + 1.1, upright);
    g.panel(f, edge(rim, to + 1.1, false), edge(rim, to + 1.1, true), edge(inner, to + 1.1, true), edge(inner, to + 1.1, false), upright, MAT_STONE);
    g.panel(f, edge(inner, to, true), edge(inner, to, false), edge(inner, to + 1.1, false), edge(inner, to + 1.1, true), ground, MAT_STONE);
    g.panel(f, edge(back, to, false), edge(back, to, true), edge(rim, to, true), edge(rim, to, false), shade, MAT_STONE);
  });
}
