import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { sides } from "./walls";

/**
 * 415 Natoma, the office tower of 5M, Kohn Pedersen Fox, 2022: twenty-five
 * storeys. Known: a curtain wall with texture both ways on every side, four-inch
 * aluminum baguettes across the spandrels and tapered fins three to twelve
 * inches deep that throw their shadows on the glass; white steel frames round
 * the second and third floors, deep navy above in the renderings; a lobby two
 * storeys high; a terrace on top. The tower steps back in tiers to the south
 * and leans in on two sides; the map has it straight, and so it stands here.
 * Guesses: how many baguettes to a floor, the fins' spacing and which end of
 * them is the deep one, the frames' bays, the navy as built.
 * https://enclos.com/project/415-natoma/
 * https://www.kpf.com/project/415-natoma
 * https://sfyimby.com/2020/12/5m-tops-out-facade-installation-begins-in-soma-san-francisco.html
 * https://swinerton.com/project/415-natoma/
 */
export const natoma415: typeof LANDMARK_BUILDERS = [["415 Natoma", build]];

const TOP = 132.6, STOREY = TOP / 25, FRAMES = STOREY, STRIPES = 3 * STOREY;
const OUTLINE: Point[] = [[32.9, 15.8], [3.7, 44.6], [-51.9, -10.9], [-17.2, -45.6], [25.8, -4.6], [19.8, 2.1]];
const navy: RGB = [0.075, 0.105, 0.175], bar: RGB = [0.2, 0.26, 0.37], edge: RGB = [0.3, 0.36, 0.46], white: RGB = [0.72, 0.73, 0.72], grey: RGB = [0.3, 0.31, 0.32];

function build(g: GeoBuilder) {
  const f = g.frame(-122.405604, 37.781413);
  for (const s of sides(g, f, OUTLINE)) {
    const run = (v: number, lo: number, hi: number, color: RGB, material = MAT_STEEL) => s.rect(-v * s.left, s.long + v * s.right, v, lo, hi, color, material);
    /** A bar the length of the wall: its face, top and underside, mitred at the corners. */
    const course = (v0: number, v1: number, lo: number, hi: number, color: RGB, material = MAT_STEEL) => {
      run(v1, lo, hi, color, material);
      const at = (v: number, z: number, end: boolean) => s.at(end ? s.long + v * s.right : -v * s.left, v, z);
      g.panel(f, at(v1, hi, false), at(v1, hi, true), at(v0, hi, true), at(v0, hi, false), color, material);
      g.panel(f, at(v0, lo, false), at(v0, lo, true), at(v1, lo, true), at(v1, lo, false), color, material);
    };
    // The lobby's glass, bright, between slim posts.
    const posts = Math.max(1, Math.round(s.long / 4.6)), bay = s.long / posts;
    run(0.2, 0.3, FRAMES - 0.55, [0.86, 0.75, 0.56], MAT_EMISSIVE);
    course(0.02, 0.4, -1, 0.3, grey, MAT_STONE);
    for (let i = 0; i < posts * 3; i++) if (i) s.fin(i * (bay / 3) - 0.085, i * (bay / 3) + 0.085, 0.2, 0.36, 0.3, FRAMES - 0.55, navy, MAT_STEEL);
    // Frames of white steel round the next two floors.
    for (const z of [FRAMES, FRAMES + STOREY, STRIPES]) course(0.02, 0.85, z - 0.55, z + 0.1, white);
    for (let i = 0; i <= posts; i++) {
      const [a, b] = [i ? i * bay - 0.24 : 0.02, i < posts ? i * bay + 0.24 : s.long - 0.02];
      for (const z of [FRAMES + 0.1, FRAMES + STOREY + 0.1]) s.fin(i === posts ? b - 0.26 : a, i ? b : a + 0.26, 0.02, 0.8, z, z + STOREY - 0.65, white, MAT_STEEL);
    }
    // Above, baguettes over navy spandrels.
    for (let k = 3; k <= 25; k++) {
      const z = k * STOREY, lo = k === 3 ? z + 0.1 : z - 0.72, hi = k === 25 ? z + 1.1 : z + 0.62;
      run(0.12, lo, hi, navy);
      for (let y = lo + 0.06; y < Math.min(hi, TOP + 0.85) - 0.1; y += 0.28) {
        run(0.34, y, y + 0.1, bar);
        g.panel(f, s.at(-0.34 * s.left, 0.34, y + 0.1), s.at(s.long + 0.34 * s.right, 0.34, y + 0.1), s.at(s.long + 0.12 * s.right, 0.12, y + 0.1), s.at(-0.12 * s.left, 0.12, y + 0.1), edge, MAT_STEEL);
      }
    }
    // Fins from floor to floor, three inches deep at the foot and twelve at the head, thinner at the nose.
    const fins = Math.max(1, Math.round(s.long / 1.55)), step = s.long / fins, half = 0.02, root = 0.09;
    for (let k = 3; k < 25; k++) for (let i = 1; i < fins; i++) {
      const u = i * step, lo = k * STOREY + (k === 3 ? 0.1 : 0.62), hi = (k + 1) * STOREY + (k === 24 ? 0.85 : 0.62), near = 0.36 + 0.08, far = 0.36 + 0.3;
      const [a, b, c, d] = [s.at(u - half, near, lo), s.at(u + half, near, lo), s.at(u + half, far, hi), s.at(u - half, far, hi)];
      g.panel(f, a, b, c, d, edge, MAT_STEEL);
      g.panel(f, s.at(u - root, 0.02, lo), a, d, s.at(u - root, 0.02, hi), bar, MAT_STEEL);
      g.panel(f, b, s.at(u + root, 0.02, lo), s.at(u + root, 0.02, hi), c, bar, MAT_STEEL);
      g.panel(f, d, c, s.at(u + root, 0.02, hi), s.at(u - root, 0.02, hi), edge, MAT_STEEL);
    }
    // The rail of the terrace on top.
    course(-0.1, 0.5, TOP + 1.1, TOP + 1.3, edge);
    const at = (z: number, end: boolean) => s.at(end ? s.long - 0.1 * s.right : 0.1 * s.left, -0.1, z);
    g.panel(f, at(TOP, true), at(TOP, false), at(TOP + 1.1, false), at(TOP + 1.1, true), navy, MAT_STEEL);
  }
}
