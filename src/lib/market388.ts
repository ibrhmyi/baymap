import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { sides, wider } from "./walls";

/**
 * 388 Market Street, Skidmore, Owings & Merrill, 1987: a flatiron of red
 * granite, a cylinder and a prism joined together, the prism's far corner
 * rounded off. Known: a retail base of two storeys with chamfered corners at
 * head height and windows that stand out; sixteen floors of offices with their
 * windows flush in the granite; a floor of machinery; six floors of flats with
 * recessed balconies on top. Guesses: the width of a bay, a balcony in every
 * third one, louvers for the machinery, the shades. The offices are the map's
 * own walls; this file is what is under and over them.
 * https://www.architectmagazine.com/project-gallery/388-market-street-551/
 * https://en.wikipedia.org/wiki/388_Market_Street
 */
export const market388: typeof LANDMARK_BUILDERS = [["388 Market", build]];

const granite: RGB = [0.4, 0.235, 0.195], polished: RGB = [0.27, 0.145, 0.125], frame: RGB = [0.13, 0.125, 0.125], recess: RGB = [0.09, 0.075, 0.07], rail: RGB = [0.3, 0.29, 0.28];
const TOP = 108.5, STOREY = TOP / 27, BASE = 2 * STOREY, PLANT = TOP - 7 * STOREY;
const OUTLINE: Point[] = [
  [-5.8, -19.3], [-3.7, -18.9], [-2.1, -18.3], [-0.2, -17.2], [1.6, -16.2], [2.9, -15.2], [4.5, -13.7], [34.9, 16.8], [35.8, 17.8], [36.1, 18.8], [36.1, 19.6], [35.7, 21.2], [34.9, 22.1], [33.8, 22.7], [32.8, 22.8],
  [-11.4, 15.8], [-14.9, 15], [-17, 14.1], [-19.2, 12.7], [-21.7, 10.5], [-23, 8.9], [-24.6, 6.4], [-25.7, 3.7], [-26.2, 1.6], [-26.5, -0.2], [-26.5, -2.7], [-26.1, -5.5], [-25.2, -8.4], [-24.1, -10.7], [-22.4, -13.1], [-20.5, -14.9], [-18.9, -16.3], [-16.5, -17.7], [-14.1, -18.6], [-12.3, -19], [-10.1, -19.1], [-8.9, -19.5], [-7.5, -19.5],
];

/** The outline again with a point at every bay, so that each bay is flat. */
function bays(ring: Point[], bay: number) {
  const long = ring.map((p, i) => Math.hypot(ring[(i + 1) % ring.length][0] - p[0], ring[(i + 1) % ring.length][1] - p[1]));
  const total = long.reduce((a, b) => a + b, 0), count = Math.round(total / bay), step = total / count, out: Point[] = [];
  let i = 0, gone = 0;
  for (let k = 0; k < count; k++) {
    while (gone + long[i] < k * step) gone += long[i++];
    const t = (k * step - gone) / long[i], [a, b] = [ring[i], ring[(i + 1) % ring.length]];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

function build(g: GeoBuilder) {
  const f = g.frame(-122.398142, 37.792235), ring = bays(OUTLINE, 2.1), all = sides(g, f, ring);
  all.forEach((s, i) => {
    // Across the whole bay, however far out, so that the bays of the drum meet.
    const face = (v: number, lo: number, hi: number, color: RGB, material = MAT_STONE) => s.rect(-v * s.left, s.long + v * s.right, v, lo, hi, color, material);
    const course = (v: number, lo: number, hi: number, color: RGB, material = MAT_STONE) => {
      face(v, lo, hi, color, material);
      for (const [z, up] of [[hi, true], [lo, false]] as const) {
        const [a, b, c, d] = [s.at(-v * s.left, v, z), s.at(s.long + v * s.right, v, z), s.at(s.long, 0, z), s.at(0, 0, z)];
        if (up) g.panel(f, a, b, c, d, color, material);
        else g.panel(f, d, c, b, a, color, material);
      }
    };
    // The shops: a pier at every second bay, cut back below the height of a head.
    const post = i % 2 === 0;
    face(0.2, 0.45, 3.7, i % 7 === 3 ? [0.36, 0.33, 0.28] : [0.78, 0.65, 0.45], MAT_EMISSIVE);
    course(0.3, -1, 0.45, polished);
    course(0.5, 3.7, BASE - 3.35, polished);
    if (post) {
      s.fin(-0.28, 0.28, 0.2, 0.7, 2.35, BASE, granite);
      s.fin(-0.13, 0.13, 0.2, 0.5, -1, 1.95, granite);
      const [p, q, r, t] = [s.at(-0.13, 0.5, 1.95), s.at(0.13, 0.5, 1.95), s.at(0.28, 0.7, 2.35), s.at(-0.28, 0.7, 2.35)];
      g.panel(f, p, q, r, t, granite, MAT_STONE);
      g.panel(f, s.at(-0.13, 0.2, 1.95), p, t, s.at(-0.28, 0.2, 2.35), granite, MAT_STONE);
      g.panel(f, q, s.at(0.13, 0.2, 1.95), s.at(0.28, 0.2, 2.35), r, granite, MAT_STONE);
    }
    // Over them, a window that stands out in its frame.
    const [lo, hi] = [BASE - 2.98, BASE - 0.75];
    face(0.22, BASE - 3.35, BASE, granite);
    const [a, b] = [0.62, s.long - 0.62];
    s.pane(a, b, 0.6, lo, hi, i + 3);
    for (const z of [lo - 0.18, hi]) {
      s.rect(a, b, 0.8, z, z + 0.18, frame, MAT_STEEL);
      s.flat(a, b, 0.22, 0.8, z + 0.18, frame, MAT_STEEL);
    }
    for (const u of [a - 0.18, b]) s.fin(u, u + 0.18, 0.22, 0.8, lo - 0.18, hi + 0.18, frame, MAT_STEEL);
    course(0.75, BASE, BASE + 0.55, granite);

    // Machinery behind louvers.
    course(0.55, PLANT - 0.3, PLANT + 0.35, granite);
    face(0.2, PLANT + 0.35, PLANT + STOREY, recess);
    for (let k = 0; k < 9; k++) {
      const z = PLANT + 0.6 + k * 0.36;
      g.panel(f, s.at(0, 0.4, z), s.at(s.long, 0.4, z), s.at(s.long, 0.24, z + 0.24), s.at(0, 0.24, z + 0.24), rail, MAT_STEEL);
    }
    s.fin(-0.3, 0.3, 0.2, 0.66, PLANT + 0.35, TOP, granite);

    // Six floors of flats: granite with flush windows, and in every third bay a balcony.
    for (let floor = 0; floor < 6; floor++) {
      const z = PLANT + STOREY * (floor + 1);
      if (i % 3 === 1) {
        const mid = s.long / 2;
        s.pane(0, mid - 0.05, 0.2, z + 0.42, z + STOREY - 0.35, i * 7 + floor);
        s.pane(mid + 0.05, s.long, 0.2, z + 0.42, z + STOREY - 0.35, i * 7 + floor);
        s.rect(mid - 0.05, mid + 0.05, 0.2, z + 0.5, z + STOREY - 0.35, frame, MAT_STEEL);
        face(0.48, z, z + 0.42, granite);
        s.flat(0, s.long, 0.2, 0.48, z + 0.42, polished);
        for (const [at, thick] of [[0.62, 0.05], [0.86, 0.05], [1.1, 0.05], [1.36, 0.09]]) s.rect(0.3, s.long - 0.3, 0.44, z + at, z + at + thick, rail, MAT_STEEL);
        face(0.48, z + STOREY - 0.35, z + STOREY, granite);
        g.panel(f, s.at(0, 0.2, z + STOREY - 0.35), s.at(s.long, 0.2, z + STOREY - 0.35), s.at(s.long, 0.48, z + STOREY - 0.35), s.at(0, 0.48, z + STOREY - 0.35), recess, MAT_STONE);
      } else {
        const [sill, head] = [z + 0.95, z + STOREY - 0.6], v = 0.46;
        face(v, z, sill, granite);
        face(v, head, z + STOREY, granite);
        s.rect(-v * s.left, 0.36, v, sill, head, granite);
        s.rect(s.long - 0.36, s.long + v * s.right, v, sill, head, granite);
        s.pane(0.36, s.long - 0.36, v, sill, head, i * 5 + floor * 3);
      }
    }
    // The coping, and the parapet's back.
    course(0.68, TOP, TOP + 0.95, granite);
  });
  const back = sides(g, f, wider(ring, -0.05));
  back.forEach((s) => g.panel(f, s.at(s.long, 0, TOP), s.at(0, 0, TOP), s.at(0, 0, TOP + 0.95), s.at(s.long, 0, TOP + 0.95), granite, MAT_STONE));
}
