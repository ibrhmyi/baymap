import { noise, shade } from "./buildingKit";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";
import { sides, type Side } from "./walls";

/**
 * KQED, 2601 Mariposa Street, rebuilt by EHDD with INTERSTICE Architects, 2021.
 * Known: the blank white walls opened with large office windows; the entrance
 * moved to the corner of Bryant and Mariposa, under a tall glass prow; the idea
 * of a front peeled up to let people in to a glazed lobby two storeys high; a
 * terrace on the roof with one long raised planter down its east side, seats
 * and a screen round it. Guesses: the line the front is peeled along, the size
 * of the prow, the bays, the walls away from the two streets, the terrace's
 * size and place, all shades.
 * https://www.archpaper.com/2019/09/renovation-kqed-headquarters-san-francisco/
 * https://current.org/2019/09/kqed-renovation-aims-to-create-state-of-the-art-peoples-station/
 * https://sfyimby.com/2020/10/facade-spotted-on-kqeds-hq-renovation-at-2601-mariposa-street-mission-san-francisco.html
 * https://www.intersticearchitects.com/project/kqed-headquarters-renovation/
 */
export const kqed: typeof LANDMARK_BUILDERS = [["KQED", build]];

const TOP = 16.04, STOREY = TOP / 4, EDGE = TOP + 0.95, SKIN = 0.42, PEEL = 19, LOW = 4.35, HIGH = 12.9;
const OUTLINE: Point[] = [[34.2, -38.2], [28.4, 37.6], [20.7, 43.2], [-27.6, 39.4], [-34.1, 32.8], [-28.5, -43.3]];
const white: RGB = [0.72, 0.72, 0.7], cool: RGB = [0.56, 0.57, 0.57], frame: RGB = [0.13, 0.14, 0.15], timber: RGB = [0.42, 0.29, 0.18];
const box: RGB = [0.45, 0.45, 0.43], leaf: RGB = [0.17, 0.27, 0.13];

function build(g: GeoBuilder) {
  const f = g.frame(-122.40971885, 37.76261515), walls = sides(g, f, OUTLINE);
  // The two street fronts, measured from the corner, and the plain ones.
  peeled(walls[4], (t) => t);
  peeled(walls[2], (t) => walls[2].long - t);
  for (const k of [0, 1, 5]) plain(walls[k]);
  prow(walls[3]);
  terrace(walls[0]);

  /** A flat piece of wall, or as much of it as lies above or below a slanting line. */
  function clipped(s: Side, shape: Point[], v: number, line: (u: number) => number, above: boolean, color: RGB, material: number) {
    const over = ([u, z]: Point) => (above ? z - line(u) : line(u) - z), out: Point[] = [];
    shape.forEach((p, i) => {
      const q = shape[(i + 1) % shape.length], a = over(p), b = over(q);
      if (a >= 0) out.push(p);
      if (a * b < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
    });
    for (let i = 2; i < out.length; i++) g.tri(f, s.at(out[0][0], v, out[0][1]), s.at(out[i - 1][0], v, out[i - 1][1]), s.at(out[i][0], v, out[i][1]), color, material);
  }

  /** The top of the skin, mitred where it runs on past a corner. */
  function ledge(s: Side, a: number, b: number, v: number, z: number) {
    const near = (d: number) => (a < 0 ? -d * s.left : a), far = (d: number) => (b > s.long ? s.long + d * s.right : b);
    g.panel(f, s.at(near(SKIN), SKIN, z), s.at(far(SKIN), SKIN, z), s.at(far(v), v, z), s.at(near(v), v, z), cool, MAT_STONE);
  }

  function peeled(s: Side, u: (t: number) => number) {
    const far = s.long, bays = Math.round((far - PEEL) / 6.4), bay = (far - PEEL) / bays;
    const order = (a: number, b: number): [number, number] => (u(a) < u(b) ? [u(a), u(b)] : [u(b), u(a)]);
    const rect = (a: number, b: number, lo: number, hi: number): Point[] => { const [l, r] = order(a, b); return [[l, lo], [r, lo], [r, hi], [l, hi]]; };
    // One straight line in u, so the pieces it cuts stay flat.
    const rise = (LOW - HIGH) / PEEL, line = (x: number) => HIGH + rise * u(x);
    const end = far + SKIN * (u(0) === 0 ? s.right : s.left);
    // The white front: solid over the peel, then large windows in deep reveals.
    const slits: [number, number][] = [[0, PEEL * 0.42], [PEEL * 0.42 + 1.1, PEEL - 0.6]];
    clipped(s, rect(0, PEEL, 3 * STOREY + 3.1, EDGE), SKIN, line, true, white, MAT_STONE);
    clipped(s, rect(0, PEEL, 0, 3 * STOREY + 0.9), SKIN, line, true, white, MAT_STONE);
    for (const [a, b] of [[slits[0][1], slits[1][0]], [PEEL - 0.6, PEEL]]) clipped(s, rect(a, b, 3 * STOREY + 0.9, 3 * STOREY + 3.1), SKIN, line, true, white, MAT_STONE);
    for (let k = 0; k < 4; k++) {
      const [lo, hi] = [k ? k * STOREY + 0.7 : 0.75, k * STOREY + 3.15];
      const [a, b] = order(PEEL, end);
      s.rect(a, b, SKIN, k ? k * STOREY - 0.86 : 0, lo, white);
      ledge(s, a, b, 0, lo);
      if (k === 3) s.rect(a, b, SKIN, hi, EDGE, white);
      for (let i = 0; i <= bays; i++) {
        const [l, r] = order(PEEL + i * bay - (i ? 0.55 : 0), i < bays ? PEEL + i * bay + 0.55 : end);
        s.fin(l, r, 0, SKIN, lo, hi, white);
      }
      for (let i = 0; i < bays; i++) for (const t of [1 / 3, 2 / 3]) { const m = u(PEEL + (i + t) * bay); s.fin(m - 0.085, m + 0.085, 0, 0.18, lo, hi, frame, MAT_STEEL); }
    }
    const [a, b] = order(0, end);
    ledge(s, a, b, -0.35, EDGE);
    // The edge of the peel, a thin fold standing clear of the glass.
    const fold = (t: number, v: number, dz: number) => s.at(u(t), v, line(u(t)) + dz);
    const strip = (p: Vec3, q: Vec3, r: Vec3, w: Vec3) => (u(0) === 0 ? g.panel(f, p, q, r, w, white, MAT_STONE) : g.panel(f, q, p, w, r, white, MAT_STONE));
    strip(fold(0, SKIN + 0.3, -0.25), fold(PEEL, SKIN + 0.3, -0.25), fold(PEEL, SKIN + 0.3, 0.3), fold(0, SKIN + 0.3, 0.3));
    strip(fold(0, SKIN + 0.3, 0.3), fold(PEEL, SKIN + 0.3, 0.3), fold(PEEL, SKIN, 0.3), fold(0, SKIN, 0.3));
    strip(fold(0, 0, -0.25), fold(PEEL, 0, -0.25), fold(PEEL, SKIN + 0.3, -0.25), fold(0, SKIN + 0.3, -0.25));
    // Under it the lobby's glass, two storeys of it alight.
    const cells = 12, wide = PEEL / cells;
    for (let i = 0; i < cells; i++) for (let k = 0; k < 6; k++) {
      const n = noise(i + 3 * k, s.long), warm = k < 4, lit: RGB = [0.8 - 0.14 * n, 0.66 - 0.14 * n, 0.46 - 0.12 * n];
      clipped(s, rect(i * wide, (i + 1) * wide, 0.3 + k * 2.05, 0.3 + (k + 1) * 2.05), 0.1, line, false, warm ? shade(lit, 1 - 0.1 * k) : [0.17 + 0.07 * n, 0.21 + 0.07 * n, 0.25 + 0.08 * n], warm ? MAT_EMISSIVE : MAT_STEEL);
    }
    for (let i = 1; i <= cells; i++) { const m = u(i * wide - (i === cells ? 0.35 : 0)); s.fin(m - 0.085, m + 0.085, 0.1, 0.3, 0, line(m) - 0.2, frame, MAT_STEEL); }
    for (let k = 1; k < 6; k++) { const z = 0.3 + k * 2.05, reach = Math.min(PEEL, (z + 0.4 - HIGH) / rise); if (reach > 1) { const [l, r] = order(0, reach); s.rect(l, r, 0.3, z - 0.05, z + 0.05, frame, MAT_STEEL); } }
  }

  /** The other sides: white, with a strip of windows to a floor. */
  function plain(s: Side) {
    const bays = Math.max(1, Math.round(s.long / 7)), bay = s.long / bays, l = -SKIN * s.left, r = s.long + SKIN * s.right;
    for (let k = 0; k <= 4; k++) {
      const lo = k ? k * STOREY - 1 : 0, hi = k === 4 ? EDGE : k ? k * STOREY + 1.2 : 1.2;
      s.rect(l, r, SKIN, lo, hi, white);
      ledge(s, l, r, k === 4 ? -0.35 : 0, hi);
      if (k < 4) for (let i = 0; i <= bays; i++) s.fin(i ? i * bay - 0.5 : l, i < bays ? i * bay + 0.5 : r, 0, SKIN, hi, (k + 1) * STOREY - 1, white);
    }
  }

  /** The glass prow over the way in: it fills the cut corner out to where the two streets' walls would meet. */
  function prow(s: Side) {
    const out = SKIN + 0.12, mid = s.long / 2, from = s.at(-out * s.left, out, 0), to = s.at(s.long + out * s.right, out, 0);
    const reach = mid * Math.tan(Math.PI / 4) + 0.9, tip = s.at(mid, reach, 0), floor = LOW + 0.2, rear = TOP + 1.6, front = TOP + 4.2, rows = 5, cells = 4;
    for (const [n, [a, b, za, zb]] of ([[from, tip, rear, front], [tip, to, front, rear]] as [Vec3, Vec3, number, number][]).entries()) {
      const nx = b[1] - a[1], ny = a[0] - b[0], long = Math.hypot(nx, ny);
      const at = (t: number, h: number, v = 0): Vec3 => [a[0] + t * (b[0] - a[0]) + (v * nx) / long, a[1] + t * (b[1] - a[1]) + (v * ny) / long, floor + h * (za + t * (zb - za) - floor)];
      for (let i = 0; i < cells; i++) for (let k = 0; k < rows; k++) {
        const m = noise(i + 7 * k, n + 2), warm = k < 2 || m > 0.72;
        g.panel(f, at(i / cells, k / rows), at((i + 1) / cells, k / rows), at((i + 1) / cells, (k + 1) / rows), at(i / cells, (k + 1) / rows),
          warm ? [0.7 - 0.2 * m, 0.57 - 0.17 * m, 0.4 - 0.12 * m] : [0.2 + 0.1 * m, 0.27 + 0.1 * m, 0.33 + 0.1 * m], warm ? MAT_EMISSIVE : MAT_STEEL);
      }
      const w = 0.055 / long;
      for (let i = 0; i <= cells; i++) { const t = Math.min(1 - w, Math.max(w, i / cells)); g.panel(f, at(t - w, 0, 0.18), at(t + w, 0, 0.18), at(t + w, 1, 0.18), at(t - w, 1, 0.18), white, MAT_STEEL); }
      for (let k = 0; k <= rows; k++) { const d = k === 0 || k === rows ? 0.02 : 0.006, h = Math.min(1 - d, Math.max(d, k / rows)); g.panel(f, at(0, h - d, 0.36), at(1, h - d, 0.36), at(1, h + d, 0.36), at(0, h + d, 0.36), white, MAT_STEEL); }
    }
    const lift = ([x, y]: Vec3, z: number): Vec3 => [x, y, z];
    g.tri(f, lift(from, rear), lift(tip, front), lift(to, rear), [0.24, 0.31, 0.36], MAT_STEEL);
    g.panel(f, lift(to, TOP), lift(from, TOP), lift(from, rear), lift(to, rear), frame, MAT_STEEL);
    g.tri(f, lift(from, floor), lift(to, floor), lift(tip, floor), [0.85, 0.78, 0.64], MAT_EMISSIVE);
    // The doors beneath.
    for (let i = 0; i < 6; i++) s.rect((i * s.long) / 6, ((i + 1) * s.long) / 6, 0.1, 0.1, floor, shade([0.84, 0.72, 0.52], 0.85 + 0.2 * noise(i, 5)), MAT_EMISSIVE);
    for (let i = 0; i <= 6; i++) { const m = Math.min(s.long - 0.08, Math.max(0.08, (i * s.long) / 6)); s.fin(m - 0.08, m + 0.08, 0.1, 0.32, 0.1, floor, frame, MAT_STEEL); }
    s.rect(0.2, s.long - 0.2, 0.52, 2.5, 2.72, frame, MAT_STEEL);
  }

  /** Decking, a planter the length of the terrace, seats along it, a screen on the other three sides. */
  function terrace(s: Side) {
    const [l, r, deck, back, edge] = [25, 57, TOP + 0.32, -11.2, -1.4];
    s.flat(l, r, back, edge, deck, timber);
    for (let i = 1; i < 32; i++) s.flat(l + i - 0.04, l + i + 0.04, back + 0.2, edge - 2, deck + 0.2, shade(timber, 0.55));
    s.block(l, r, edge - 1.5, edge, TOP, deck + 0.75, box);
    for (let i = 0; i < 34; i++) {
      const [x, y] = s.at(l + 0.6 + (i * (r - l - 1.2)) / 33, edge - 0.75 + 0.3 * (noise(i, 4) - 0.5), 0), wide = 0.5 + 0.22 * noise(i, 9);
      g.dome(f, x, y, wide, wide, deck + 0.6, 0.55 + 0.75 * noise(2, i), 3, 6, shade(leaf, 0.8 + 0.6 * noise(i, 3)), MAT_FOLIAGE);
    }
    for (let i = 0; i < 4; i++) s.block(l + 1.5 + i * 7.6, l + 7 + i * 7.6, edge - 2.4, edge - 1.72, deck + 0.22, deck + 0.52, shade(timber, 1.3));
    for (let i = 0; i < 3; i++) s.block(l + 4 + i * 10, l + 7 + i * 10, back + 2.2, back + 3.3, deck + 0.22, deck + 0.98, shade(timber, 1.15));
    const screen = (u0: number, u1: number, v0: number, v1: number) => s.block(u0, u1, v0, v1, deck, deck + 1.9, [0.3, 0.36, 0.38], MAT_STEEL);
    for (let i = 0; i < 16; i++) screen(l + i * 2 + 0.1, l + i * 2 + 1.9, back - 0.22, back);
    for (let i = 0; i < 4; i++) for (const e of [l - 0.22, r]) screen(e, e + 0.22, back + i * 2.05 + 0.1, back + i * 2.05 + 1.95);
  }
}
