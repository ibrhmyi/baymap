import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_CLOCK, MAT_STEEL, MAT_STONE } from "./materials";
import { sides } from "./walls";

/**
 * The clock tower on 33 New Montgomery, 1986. Known: twenty storeys of
 * polished granite and glass, postmodern, wrapped round an older bank, and on
 * top of it a clock tower five storeys high that ends in a spike and is seen
 * from far off. Guesses: a dial on each side, the pyramid under the spike, the
 * tower's width and where on the roof it stands, how its storeys look, the
 * shades. The hands keep the time, like the Ferry Building's.
 * https://www.emporis.com/buildings/118811/33-new-montgomery-san-francisco-ca-usa
 * https://www.propertyshark.com/cre/commercial-property/us/ca/san-francisco/new-montgomery-tower/
 */
export const newMontgomery33: typeof LANDMARK_BUILDERS = [["33 New Montgomery", build]];

const ROOF = 87.4, STOREY = 3.8, STAGE = ROOF + 3 * STOREY, EAVE = ROOF + 5 * STOREY, HALF = 4.1, DIAL = 102.55, RADIUS = 2.7;
const granite: RGB = [0.6, 0.555, 0.52], polished: RGB = [0.44, 0.39, 0.365], bronze: RGB = [0.27, 0.22, 0.16], copper: RGB = [0.27, 0.42, 0.38];
const square = (r: number): Point[] => [[-r, -r], [r, -r], [r, r], [-r, r]];

function build(g: GeoBuilder) {
  const f = g.frame(-122.401449, 37.788438, 45.3);
  sides(g, f, square(HALF)).forEach((s, k) => {
    const long = s.long;
    const course = (v: number, lo: number, hi: number, color: RGB) => {
      const at = (d: number, z: number, end: boolean) => s.at(end ? long + d * s.right : -d * s.left, d, z);
      g.panel(f, at(v, lo, false), at(v, lo, true), at(v, hi, true), at(v, hi, false), color, MAT_STONE);
      g.panel(f, at(v, hi, false), at(v, hi, true), at(0, hi, true), at(0, hi, false), color, MAT_STONE);
      g.panel(f, at(0, lo, false), at(0, lo, true), at(v, lo, true), at(v, lo, false), color, MAT_STONE);
    };
    // Three storeys of glass between granite piers.
    course(0.45, ROOF, ROOF + 1, polished);
    for (let i = 0; i < 3; i++) {
      const [lo, hi] = [ROOF + i * STOREY + (i ? 0.45 : 1), ROOF + (i + 1) * STOREY - 0.35];
      for (let j = 0; j < 3; j++) s.pane(1.3 + j * 1.95, 3 + j * 1.95, 0, lo, hi, k * 31 + i * 7 + j);
      s.rect(1.3, long - 1.3, 0.12, hi, hi + 0.8, polished);
    }
    for (let j = 0; j < 2; j++) s.fin(3 + j * 1.95, 3.25 + j * 1.95, 0, 0.36, ROOF + 1, STAGE - 0.35, granite);
    for (const [a, b] of [[0, 1.3], [long - 1.3, long]]) {
      s.rect(a ? a : -0.3 * s.left, a ? b + 0.3 * s.right : b, 0.3, ROOF + 1, EAVE - 0.5, granite);
      const u = a || b, p: Vec3[] = [s.at(u, 0.3, ROOF + 1), s.at(u, 0, ROOF + 1), s.at(u, 0, STAGE), s.at(u, 0.3, STAGE)];
      if (a) p.reverse();
      g.panel(f, p[0], p[1], p[2], p[3], granite, MAT_STONE);
    }
    // The stage of the clock.
    course(0.55, STAGE, STAGE + 0.45, polished);
    s.rect(1.3, long - 1.3, 0.1, STAGE + 0.45, EAVE - 0.5, granite);
    const [x, y] = s.at(long / 2, 0.34, 0), [lng, lat] = g.lngLatAt(f, x, y), own = g.frame(lng, lat, 45.3 + k * 90);
    g.panel(own, [-RADIUS, 0, DIAL - RADIUS], [RADIUS, 0, DIAL - RADIUS], [RADIUS, 0, DIAL + RADIUS], [-RADIUS, 0, DIAL + RADIUS], [1, 0.94, 0.78], MAT_CLOCK);
    const steps = 32, spot = (i: number, r: number, v: number): Vec3 => [Math.cos((i * 2 * Math.PI) / steps) * r, -v, DIAL + Math.sin((i * 2 * Math.PI) / steps) * r];
    for (let i = 0; i < steps; i++) {
      g.panel(own, spot(i, RADIUS - 0.06, 0.16), spot(i, RADIUS + 0.26, 0.16), spot(i + 1, RADIUS + 0.26, 0.16), spot(i + 1, RADIUS - 0.06, 0.16), bronze, MAT_STEEL);
      g.panel(own, spot(i, RADIUS + 0.26, 0.16), spot(i, RADIUS + 0.26, -0.24), spot(i + 1, RADIUS + 0.26, -0.24), spot(i + 1, RADIUS + 0.26, 0.16), bronze, MAT_STEEL);
    }
    course(0.8, EAVE - 0.5, EAVE + 0.2, polished);
  });
  // The pyramid, in three steepening slopes, and the spike.
  const slopes: [r: number, z: number][] = [[HALF + 0.2, EAVE + 0.2], [2.6, EAVE + 2.6], [1.2, EAVE + 6], [0.22, EAVE + 9.5], [0.05, EAVE + 15.5]];
  for (let i = 1; i < slopes.length; i++) {
    const [[r, lo], [q, hi]] = [slopes[i - 1], slopes[i]], a = square(r), b = square(q);
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      g.panel(f, [...a[k], lo], [...a[n], lo], [...b[n], hi], [...b[k], hi], i < 4 ? copper : bronze, MAT_STEEL);
    }
  }
}
