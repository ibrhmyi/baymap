import { along, lamp, litGlass, noise, shade, slab } from "./buildingKit";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_PAVING, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * One Montgomery Street, landmark 297: the banking hall Willis Polk built for
 * the First National Bank in 1908, which Charles Gottschalk carried on up
 * Montgomery Street to the same design in 1920. It lost its eleven upper
 * storeys in 1982, in return for the tower beside it: One Montgomery Tower,
 * SOM, 38 storeys, where the tenants listed at this address have their suites.
 *
 * Documented: an Italian Renaissance "banking temple" of Sierra granite, two
 * storeys high, with one design along both streets; a rotunda at the corner up
 * steps from the sidewalk, with granite Tuscan columns round its entrance; and
 * for the tower, columns clad in polished sunset red granite. The outlines are
 * the surveys'. Guesses: the arches, how many there are, the mouldings, how
 * the columns stand, and the spacing of the tower's windows.
 * https://sfplanninggis.org/docs/landmarks_and_districts/LM297.pdf
 * https://en.wikipedia.org/wiki/One_Montgomery_Tower
 * https://buildingsdb.com/CA/san-francisco/one-montgomery-tower/
 */
export const oneMontgomery: typeof LANDMARK_BUILDERS = [
  ["One Montgomery banking hall", hall],
  ["One Montgomery Tower", tower],
];

const granite: RGB = [0.66, 0.645, 0.61], pale: RGB = [0.75, 0.735, 0.7], deep: RGB = [0.47, 0.455, 0.43];
const bronze: RGB = [0.17, 0.14, 0.1];
const place = (g: GeoBuilder) => g.frame(-122.402346, 37.789243);
/** Heights of the hall: plinth, spring of the arches, cornice, parapet. */
const PLINTH = 1.1, SPRING = 7.5, CORNICE = 11.9, TOP = 15.7;

function hall(g: GeoBuilder) {
  const f = place(g);
  // Down Montgomery Street, round the corner and out Post Street.
  const curve: Point[] = [[18, 2.3], [17.6, -1.6], [16.2, -4.3], [13.4, -6.7], [10.1, -7.7]];
  const montgomery = along(g, f, [10.9, 45.3], curve[0]), post = along(g, f, curve[4], [-30.7, -14.3]);
  arcade(g, montgomery.wall, montgomery.span, 7);
  arcade(g, post.wall, post.span, 7);

  // The rotunda: dark behind, its door lit, and columns before it.
  for (let i = 0; i < 4; i++) {
    const { wall, span } = along(g, f, curve[i], curve[i + 1]);
    litGlass(g, wall, [0, span], 0.1, [PLINTH, 9.2], 2, 4, shade(lamp, i === 1 || i === 2 ? 0.95 : 0.6));
    slab(g, wall, 0, span, 0, 0.75, 9.2, CORNICE + 0.25, granite, MAT_STONE, false, true);
    entablature(g, wall, 0, span, false);
  }
  const middle: Point = [9.8, 1];
  const out = (radius: number, i: number): Point => {
    const a = ((9 - i * 9.6) * Math.PI) / 180;
    return [middle[0] + radius * Math.cos(a), middle[1] + radius * Math.sin(a)];
  };
  for (let step = 0; step < 5; step++)
    for (let i = 0; i < 10; i++) {
      const radius = 11.3 - step * 0.36, inside = step < 4 ? radius - 0.36 : 7.6, z = 0.22 * (step + 1);
      const [a, b, c, d] = [out(radius, i), out(radius, i + 1), out(inside, i + 1), out(inside, i)];
      g.panel(f, [...a, step ? z - 0.22 : -1.5], [...b, step ? z - 0.22 : -1.5], [...b, z], [...a, z], granite, MAT_STONE);
      g.panel(f, [...a, z], [...b, z], [...c, z], [...d, z], pale, MAT_PAVING);
    }
  for (const angle of [2, -18, -31, -48, -61, -81]) {
    const a = (angle * Math.PI) / 180, [x, y] = [middle[0] + 9.15 * Math.cos(a), middle[1] + 9.15 * Math.sin(a)];
    g.cylinder(f, x, y, 0.72, 0.72, PLINTH, 0.72, 0.72, 2.1, 4, pale);
    g.cylinder(f, x, y, 0.56, 0.56, 2.1, 0.47, 0.47, 8.6, 18, granite);
    g.cylinder(f, x, y, 0.5, 0.5, 8.6, 0.7, 0.7, 9, 18, pale);
    g.cylinder(f, x, y, 0.78, 0.78, 9, 0.78, 0.78, 9.38, 4, pale);
  }
}

/** A block held up from above: its front and its sides are all there is to see. */
function tooth(g: GeoBuilder, wall: LocalFrame, l: number, r: number, back: number, front: number, lo: number, hi: number) {
  g.panel(wall, [l, front, lo], [r, front, lo], [r, front, hi], [l, front, hi], pale, MAT_STONE);
  for (const u of [l, r]) g.panel(wall, [u, back, lo], [u, front, lo], [u, front, hi], [u, back, hi], granite, MAT_STONE);
}

/** Frieze, cornice and parapet, the same all the way round. */
function entablature(g: GeoBuilder, wall: LocalFrame, l: number, r: number, ends = true) {
  slab(g, wall, l, r, 0, 0.98, CORNICE - 1.35, CORNICE - 1.05, pale, MAT_STONE, ends, true);
  slab(g, wall, l, r, 0, 1.6, CORNICE, CORNICE + 0.55, pale, MAT_STONE, ends, true);
  for (let u = l + 0.3; u < r - 0.2; u += 0.62) tooth(g, wall, u - 0.15, u + 0.15, 0.7, 1.24, CORNICE - 0.42, CORNICE);
  slab(g, wall, l, r, -0.4, 0.62, CORNICE + 0.5, CORNICE + 1.2, granite, MAT_STONE, ends);
  // A balustrade between posts.
  slab(g, wall, l, r, -0.4, 0.7, TOP - 0.45, TOP, pale, MAT_STONE, ends, true);
  slab(g, wall, l, r, -0.4, 0.02, CORNICE + 1.2, TOP - 0.2, shade(deep, 0.6), MAT_STONE, false);
  const posts = Math.max(1, Math.round((r - l) / 5.8));
  for (let k = 0; k < posts; k++) {
    const from = l + ((r - l) * k) / posts, wide = (r - l) / posts;
    tooth(g, wall, from, from + 0.55, 0, 0.5, CORNICE + 1.2, TOP - 0.45);
    for (let u = from + 0.85; u < from + wide - 0.2; u += 0.5) g.cylinder(wall, u, 0.3, 0.15, 0.15, CORNICE + 1.2, 0.11, 0.11, TOP - 0.45, 5, pale);
  }
}

/** Tall arched windows between piers of cut stone. */
function arcade(g: GeoBuilder, wall: LocalFrame, span: number, bays: number) {
  const bay = span / bays, radius = (bay - 1.9) / 2, face = 0.75, glass = 0.2;
  slab(g, wall, 0, span, -1.4, 1, -1.5, PLINTH, deep);
  for (let k = 0; k <= bays; k++) {
    const [l, r] = [k ? k * bay - 0.95 : 0, k < bays ? k * bay + 0.95 : span];
    slab(g, wall, l, r, -1.4, 0.55, PLINTH, SPRING + 0.08, shade(granite, 0.62));
    for (let z = PLINTH + 0.02, i = 0; z < SPRING - 0.1; z += 0.8, i++)
      slab(g, wall, l, r, 0.55, face, z, Math.min(SPRING - 0.26, z + 0.72), shade(granite, 0.94 + 0.12 * noise(k, i)));
    slab(g, wall, l - (k ? 0.12 : 0), r + (k < bays ? 0.12 : 0), 0.3, 0.95, SPRING - 0.1, SPRING + 0.25, pale, MAT_STONE, true, true);
  }
  for (let k = 0; k < bays; k++) {
    const u = (k + 0.5) * bay, [l, r] = [u - radius, u + radius];
    litGlass(g, wall, [l, r], glass, [PLINTH, SPRING], 4, 5, shade(lamp, 0.8));
    for (const x of [-0.5, 0, 0.5]) slab(g, wall, u + x * radius - 0.08, u + x * radius + 0.08, glass, 0.42, PLINTH, SPRING, bronze, MAT_STEEL, false);
    slab(g, wall, l, r, glass, 0.5, 4.2, 4.6, bronze, MAT_STEEL, false, true);
    // The round head: glass inside it, stone over it, and the turn between.
    const steps = 12, at = (i: number, by = 1): Point => [u - radius * by * Math.cos((i / steps) * Math.PI), SPRING + radius * by * Math.sin((i / steps) * Math.PI)];
    for (let i = 0; i < steps; i++) {
      const [p, q] = [at(i), at(i + 1)];
      g.panel(wall, [u, glass, SPRING], [u, glass, SPRING], [q[0], glass, q[1]], [p[0], glass, p[1]], shade(lamp, 0.5 + 0.12 * noise(i, k)), MAT_EMISSIVE);
      g.panel(wall, [p[0], glass, p[1]], [q[0], glass, q[1]], [q[0], face, q[1]], [p[0], face, p[1]], deep, MAT_STONE);
      g.panel(wall, [p[0], face, p[1]], [q[0], face, q[1]], [q[0], face, CORNICE - 1.35], [p[0], face, CORNICE - 1.35], granite, MAT_STONE);
      const [s, t] = [at(i, 1.17), at(i + 1, 1.17)];
      g.panel(wall, [p[0], 1.12, p[1]], [q[0], 1.12, q[1]], [t[0], 1.12, t[1]], [s[0], 1.12, s[1]], pale, MAT_STONE);
    }
    g.panel(wall, [u - 0.3, 1.29, SPRING + radius - 0.1], [u + 0.3, 1.29, SPRING + radius - 0.1], [u + 0.42, 1.29, CORNICE - 1.35], [u - 0.42, 1.29, CORNICE - 1.35], pale, MAT_STONE);
    for (const [a, b] of [[k * bay, l], [r, (k + 1) * bay]])
      g.panel(wall, [a, face, SPRING], [b, face, SPRING], [b, face, CORNICE - 1.35], [a, face, CORNICE - 1.35], granite, MAT_STONE);
  }
  slab(g, wall, 0, span, -1.4, face, CORNICE - 1.05, CORNICE + 0.25, granite, MAT_STONE, false);
  entablature(g, wall, 0, span);
}

function tower(g: GeoBuilder) {
  const f = place(g);
  const red: RGB = [0.44, 0.255, 0.215], bright: RGB = [0.52, 0.315, 0.27];
  const ring: Point[] = [[-61.7, 17.2], [-56.6, -15.6], [-58.2, -17.7], [-105.1, -25.3], [-107.2, -23.8], [-112.4, 8.7], [-110.8, 11], [-63.9, 18.6]];
  const [height, floors, foot] = [153.2, 38, 3], storey = height / floors;
  ring.forEach((corner, side) => {
    const { wall, span } = along(g, f, corner, ring[(side + 1) % 8]);
    if (span < 5) {
      g.panel(wall, [-0.2, 0.42, -1], [span + 0.2, 0.42, -1], [span + 0.2, 0.42, height + 1.6], [-0.2, 0.42, height + 1.6], red, MAT_STONE);
      return;
    }
    const bays = Math.round(span / 3.1), bay = span / bays;
    for (let k = 0; k <= bays; k++)
      slab(g, wall, Math.max(0, k * bay - 0.55), Math.min(span, k * bay + 0.55), 0, 0.62, -1, height + 1.9, k % 3 ? red : bright);
    litGlass(g, wall, [0, span], 0.08, [0.3, foot * storey - 1], bays, 4, shade(lamp, 0.85));
    for (let floor = foot; floor < floors; floor++) {
      const z = floor * storey;
      slab(g, wall, 0, span, 0.05, 0.4, z - 0.75, z + 0.85, shade(red, 0.92), MAT_STONE, false);
      for (let k = 0; k < bays; k++) {
        const suite = noise(floor * 3 + Math.floor(k / 4), side) > 0.72 && noise(k + floor * 17, side + 3) > 0.35;
        const tone = 0.8 + 0.4 * noise(k + 40 * side, floor);
        g.panel(wall, [k * bay + 0.5, 0.08, z + 0.85], [(k + 1) * bay - 0.5, 0.08, z + 0.85], [(k + 1) * bay - 0.5, 0.08, z + storey - 0.75], [k * bay + 0.5, 0.08, z + storey - 0.75],
          suite ? shade([0.78, 0.66, 0.5], tone * 0.8) : shade([0.2, 0.17, 0.165], tone), suite ? MAT_EMISSIVE : MAT_STEEL);
      }
    }
    slab(g, wall, 0, span, -0.5, 0.42, height - 1, height + 1.6, red, MAT_STONE, false);
  });
}
