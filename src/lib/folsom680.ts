import type { Point } from "./catalog";
import { along, slab } from "./buildingKit";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The foot of 680 Folsom, the telephone company's block of 1964 that SOM laid
 * bare and wrapped in glass in 2014. Documented: a lobby 30 feet high behind
 * glass from floor to ceiling, in units 6 feet wide and 15 high; walls of
 * salvaged eucalyptus; a folded wooden ceiling; a backlit wall of white onyx at
 * the lifts; a large work of art on steel over the desk; and, since the lobby
 * was done over by NBBJ, a coffee bar under glass pendants and copper mesh.
 * Guesses: where along Folsom Street each of these stands, the doors, the
 * shades, and the plain foot of the building on the lane. A glass sculpture
 * stands outside; no description of it was found, so it is left out.
 * https://casestudies.uli.org/680-folsom-street/
 * https://www.nbbj.com/work/680-folsom-street
 * https://plantconstruction.com/projects/680-folsom-street/
 * https://gpidesign.com/projects/folsom-backlit-onyx-lobby-wall/
 */
export const folsom680: typeof LANDMARK_BUILDERS = [["680 Folsom lobby", build]];

/** Two storeys of the fifteen, and the rail between the panes. */
const HEAD = 9.34, FOOT = -1.2, SPLIT = 4.67;
const steel: RGB = [0.62, 0.65, 0.66], pale: RGB = [0.8, 0.82, 0.82], dark: RGB = [0.12, 0.13, 0.14], panel: RGB = [0.5, 0.53, 0.54];
const onyx: RGB = [0.98, 0.93, 0.82], copper: RGB = [0.5, 0.27, 0.15], granite: RGB = [0.34, 0.33, 0.31];

const tint = (c: RGB, k: number) => c.map((v) => Math.min(1, v * k)) as RGB;
const grain = (i: number) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };

function build(g: GeoBuilder) {
  const f = g.frame(-122.398541, 37.784601);
  // The corners, half a metre before the tower's own glass.
  const east: Point = [40.94, 13.7], south: Point = [-13.7, -40.94], west: Point = [-40.94, -13.7], north: Point = [13.7, 40.94];
  lobby(g, along(g, f, east, south), true);
  lobby(g, along(g, f, south, west), false);
  lobby(g, along(g, f, north, east), false);
  lane(g, along(g, f, west, north));
}

function lobby(g: GeoBuilder, { wall, span }: ReturnType<typeof along>, front: boolean) {
  const pane = (x0: number, x1: number, y: number, [a, b]: Point, [c, d]: Point, color: RGB, material = MAT_EMISSIVE) =>
    g.panel(wall, [x0, y, a], [x1, y, b], [x1, y, d], [x0, y, c], color, material);
  const units = Math.round(span / 1.83), w = span / units;
  const third = (n: number) => Math.round(units * n) * w;
  const doors = front ? Math.round(units * 0.51) : -9;
  const lifts: Point = front ? [(doors - 4) * w, (doors + 4) * w] : [-1, -1], art: Point = front ? [third(0.24), third(0.36)] : [-1, -1];
  const within = ([a, b]: Point, u: number) => u > a && u < b;

  // One fold of the ceiling to two panes of glass; the wall below it in planks.
  const low = (n: number) => (n % 2 ? 7.35 : 8.25);
  for (let n = 0; n < units; n++) {
    const u = n * w, planks = 4, lit = within(lifts, u + w / 2);
    const h = (t: number) => low(n) + (low(n + 1) - low(n)) * t;
    for (let k = 0; k < planks; k++) {
      const [s, t] = [k / planks, (k + 1) / planks], [x0, x1] = [u + s * w, u + t * w], own = grain(n * planks + k + units);
      if (lit) {
        // Slabs of onyx, veined, brightest at the middle.
        pane(x0, x1, 0, [0.1, 0.1], [3.4, 3.4], tint(onyx, 0.8 + 0.12 * own));
        pane(x0, x1, 0, [3.4, 3.4], [h(s), h(t)], tint(onyx, 0.66 + 0.14 * own));
      } else {
        const wood: RGB = [0.62 + 0.12 * own, 0.43 + 0.09 * own, 0.3 + 0.07 * own];
        for (const [a, b, dim] of [[0.1, 2.4, 0.86], [2.4, 4.8, 0.7]]) pane(x0, x1, 0, [a, a], [b, b], tint(wood, dim));
        pane(x0, x1, 0, [4.8, 4.8], [h(s), h(t)], tint(wood, 0.55));
      }
    }
    // One face of each fold turns to the light.
    pane(u, u + w, 0, [low(n), low(n + 1)], [HEAD, HEAD], n % 2 ? [0.66, 0.47, 0.33] : [0.4, 0.28, 0.19]);
    pane(u, u + w, 0, [FOOT, FOOT], [0.1, 0.1], granite, MAT_STONE);
  }

  if (front) {
    // The desk before the onyx, and the art on its steel frame.
    const mid = (lifts[0] + lifts[1]) / 2;
    slab(g, wall, mid - 2.6, mid + 2.6, 0, 0.2, 0.12, 1.3, dark, MAT_STEEL, false);
    pane(mid - 2.6, mid + 2.6, 0.4, [1.14, 1.14], [1.28, 1.28], [0.7, 0.68, 0.62]);
    const [a, b] = art, strips = 44, size = (b - a - 0.6) / strips;
    slab(g, wall, a + 0.2, b - 0.2, 0, 0.18, 2.5, 6.4, dark, MAT_STEEL, false);
    for (let i = 0; i < strips; i++) {
      // A skyline over a hill: the subject is known, the picture is not.
      const own = grain(i + 5), x = i / strips, top = 3.5 + 0.9 * Math.sin(x * Math.PI * 1.1) + 1.1 * own * own + (i === 30 ? 0.9 : 0);
      const [x0, x1] = [a + 0.3 + i * size, a + 0.3 + (i + 1) * size];
      pane(x0, x1, 0.38, [2.65, 2.65], [top, top], tint([0.3, 0.33, 0.36], 0.7 + 0.7 * grain(i * 3)));
      pane(x0, x1, 0.38, [top, top], [6.25, 6.25], [0.74, 0.72, 0.66]);
    }
    // The coffee bar: copper mesh hung over it, and pendants of glass.
    const bar: Point = [third(0.7), third(0.86)];
    slab(g, wall, bar[0], bar[1], 0, 0.2, 0.12, 1.1, tint(copper, 0.8), MAT_STONE, false);
    slab(g, wall, bar[0] - 0.6, bar[1] + 0.6, 0, 0.2, 4.95, 5.5, copper, MAT_STONE, false);
    for (let u = bar[0] + 0.7; u < bar[1] - 0.3; u += 1.2) {
      pane(u - 0.015, u + 0.015, 0.36, [2.95, 2.95], [4.95, 4.95], dark, MAT_STEEL);
      pane(u - 0.16, u + 0.16, 0.36, [2.6, 2.6], [2.95, 2.95], [1, 0.9, 0.7]);
    }
  }

  // Glass in tall units, hung from edge to edge: only slim lines between them.
  for (let n = 0; n <= units; n++) {
    const u = n * w, sole = Math.abs(n - doors) < 2.5 ? 3.05 : 0;
    slab(g, wall, u - 0.035, u + 0.035, 0, 0.62, sole, HEAD, steel, MAT_STEEL, n > 0 && n < units ? "left" : false);
  }
  slab(g, wall, 0.04, span - 0.04, 0, 0.8, SPLIT - 0.05, SPLIT + 0.05, steel, MAT_STEEL, false);
  slab(g, wall, 0.04, span - 0.04, 0.3, 0.8, FOOT, 0.16, dark, MAT_STEEL, false);

  if (front) {
    // A steel portal round two turning doors, with a slim roof before it.
    const [l, r] = [(doors - 2) * w + 0.05, (doors + 2) * w - 0.05];
    slab(g, wall, l - 0.3, r + 0.3, 0.3, 2.3, 3.05, 3.3, pale, MAT_STEEL, true, true);
    for (const u of [l, (l + r) / 2 - 0.09, r - 0.18]) {
      pane(u, u + 0.18, 1.5, [FOOT, FOOT], [3.04, 3.04], steel, MAT_STEEL);
      for (const x of [u, u + 0.18]) g.panel(wall, [x, 0, FOOT], [x, 1.5, FOOT], [x, 1.5, 3.04], [x, 0, 3.04], steel, MAT_STEEL);
    }
    for (const c of [l + 0.18 + (r - l) / 4 - 0.12, r - 0.18 - (r - l) / 4 + 0.12]) {
      g.cylinder(wall, c, 0.95, 1.12, 1.12, 2.62, 1.12, 1.12, 2.8, 14, dark, MAT_STEEL);
      for (const d of [-1.02, 0, 1.02]) slab(g, wall, c + d - 0.04, c + d + 0.04, 0.9, d ? 1.2 : 2.05, 0.02, 2.62, steel, MAT_STEEL, "left");
    }
  }
  // The edge of the tower's glass over it all.
  slab(g, wall, front ? -0.85 : 0.4, front ? span + 0.85 : span - 0.4, -0.3, 0.85, HEAD, HEAD + 0.36, pale, MAT_STEEL, front, true);
}

/** Metal panels and a roller door on the lane behind. */
function lane(g: GeoBuilder, { wall, span }: ReturnType<typeof along>) {
  const units = 20, w = span / units;
  for (let n = 0; n < units; n++) {
    const u = n * w, door = n === 6 || n === 7;
    if (!door) slab(g, wall, u + 0.03, u + w - 0.03, 0, 0.14, FOOT, SPLIT - 0.05, tint(panel, 0.9 + 0.12 * grain(n)), MAT_STEEL, false);
    else for (let z = 0; z < 4.4; z += 0.45) slab(g, wall, u + 0.03, u + w - 0.03, 0, 0.12, z, z + 0.38, tint(panel, 0.62), MAT_STEEL, false);
    slab(g, wall, u + 0.03, u + w - 0.03, 0, 0.14, SPLIT + 0.05, HEAD - 0.05, tint(panel, 0.96 + 0.1 * grain(n + 40)), MAT_STEEL, false);
  }
  g.panel(wall, [0, -0.12, FOOT], [span, -0.12, FOOT], [span, -0.12, HEAD], [0, -0.12, HEAD], dark, MAT_STONE);
  slab(g, wall, -0.85, span + 0.85, -0.3, 0.85, HEAD, HEAD + 0.36, pale, MAT_STEEL, true);
}
