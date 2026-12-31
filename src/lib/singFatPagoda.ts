import type { Point } from "./catalog";
import { sweep } from "./eaves";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The pagoda and the shops on Sing Fat's corner, 717 California Street, 1907. Its levels come
 * from the east elevation in the city's case file 2019-021010CUA; the reach of
 * its roofs, wider than that drawing's plain slabs, by eye from the file's
 * photographs, and so do the yellow soffits, red horns, jade rails and the
 * ribbed bell on top with its spiked ball. The shops on Grant, the round
 * crimson awning that turns the corner and the black one beside it follow the
 * same file; no names, as those change. The light inside is a guess.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2019-021010CUA.pdf
 */
const tile: RGB = [0.075, 0.12, 0.105], jade: RGB = [0.07, 0.25, 0.19], dark: RGB = [0.045, 0.115, 0.09];
const red: RGB = [0.44, 0.06, 0.07], soffit: RGB = [0.66, 0.46, 0.13], gold: RGB = [0.52, 0.4, 0.14], lamp: RGB = [0.92, 0.65, 0.36];
/** How far the pavement at this corner (29.8 m) lies below the middle of the building (32.4 m), where the walls are measured from. */
const DROP = 2.6;
const crimson: RGB = [0.5, 0.035, 0.09], cloth: RGB = [0.035, 0.036, 0.042], plinth: RGB = [0.13, 0.135, 0.15], board: RGB = [0.5, 0.5, 0.48], glass: RGB = [0.62, 0.45, 0.27];
const up = (real: number) => real - 16.65 + 14.14 + DROP;

/** A tapering three-sided bar along a path in the upright plane that points `way`. */
function horn(g: GeoBuilder, c: LocalFrame, [x, y]: Point, way: number, path: Point[], size: (t: number) => number, color: RGB) {
  const cos = Math.cos(way), sin = Math.sin(way), n = path.length - 1;
  const ring = (i: number): Vec3[] => {
    const [p, q] = [path[Math.max(0, i - 1)], path[Math.min(n, i + 1)]], long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const lean = [-(q[1] - p[1]) / long, (q[0] - p[0]) / long], r = size(i / n);
    return [[0, 1], [-1, -0.6], [1, -0.6]].map(([s, o]) => {
      const u = path[i][0] + lean[0] * o * r, z = path[i][1] + lean[1] * o * r;
      return [x + u * cos - s * r * sin, y + u * sin + s * r * cos, z];
    });
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [ring(i), ring(i + 1)];
    for (let k = 0; k < 3; k++) { const m = (k + 1) % 3; g.panel(c, a[k], a[m], b[m], b[k], color, MAT_STONE); }
  }
}

/** One roof: soffit, tiles, red hips that run out into horns. */
function roof(g: GeoBuilder, c: LocalFrame, w: number, w1: number, z: number, rise: number, lift: number) {
  sweep(g, c, { w, d: w, z, rise, w1, d1: w1, lift, color: tile, under: soffit, ridge: false });
  const deep = ((w - w1) / 2) * Math.SQRT2;
  const hip = (t: number): Point => [deep * (1 - t), z + rise * (0.62 * t + 0.38 * t * t) + lift * (1 - t) ** 2 + 0.05];
  const k = Math.min(1, w / 7), tip = hip(0);
  const path: Point[] = [1, 0.75, 0.5, 0.25, 0].map(hip);
  path.push([tip[0] + 0.3 * k, tip[1] + 0.12 * k], [tip[0] + 0.52 * k, tip[1] + 0.36 * k], [tip[0] + 0.54 * k, tip[1] + 0.62 * k], [tip[0] + 0.38 * k, tip[1] + 0.76 * k]);
  for (let i = 0; i < 4; i++) {
    const way = Math.PI / 4 + (i * Math.PI) / 2, s = w1 / 2;
    horn(g, c, [Math.sign(Math.cos(way)) * s, Math.sign(Math.sin(way)) * s], way, path, (t) => (t < 0.5 ? 0.13 : 0.13 + 0.05 * Math.sin((t - 0.5) * 2 * Math.PI) - 0.07 * (t - 0.5)) * (0.6 + 0.4 * k), red);
  }
}

/** A jade rail round a roof: posts at the corners and quarters, two bars, a red kerb under it. */
function rail(g: GeoBuilder, c: LocalFrame, w: number, z: number, high: number) {
  g.box(c, 0, 0, w + 0.3, w + 0.3, z - 0.3, z + 0.16, red, MAT_STONE);
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2, e = w / 2, p = (u: number, v: number, h: number): Vec3 => [u * Math.cos(t) + v * Math.sin(t), u * Math.sin(t) - v * Math.cos(t), h];
    for (const [lo, hi] of [[0.42, 0.52], [0.86, 1]]) g.panel(c, p(-e, e, z + lo * high), p(e, e, z + lo * high), p(e, e, z + hi * high), p(-e, e, z + hi * high), jade, MAT_STONE);
    for (let k = 0; k < 4; k++) {
      const u = -e + (k * w) / 4 + 0.001, s = k ? 0.05 : 0.1;
      g.panel(c, p(u - s, e, z + 0.16), p(u + s, e, z + 0.16), p(u + s, e, z + high), p(u - s, e, z + high), jade, MAT_STONE);
      if (!k) g.cylinder(c, p(u, e, 0)[0], p(u, e, 0)[1], 0.11, 0.11, z + 0.1, 0.07, 0.07, z + high + 0.32, 6, jade, MAT_STONE);
    }
  }
}

/** The awning of the corner shop: one round profile, carried round the corner. */
function awning(g: GeoBuilder, c: LocalFrame) {
  const path: [x: number, y: number, way: number][] = [[0, -6.3, 0], [0, -4.2, 0], [0, -2.1, 0], [0, 0, 0]];
  for (let i = 1; i < 6; i++) path.push([0, 0, (i * Math.PI) / 12]);
  path.push([0, 0, Math.PI / 2], [-1.9, 0, Math.PI / 2], [-3.8, 0, Math.PI / 2]);
  const profile: Point[] = [[0.05, 4.3], [0.42, 4.24], [0.76, 4.05], [1.02, 3.74], [1.16, 3.32], [1.2, 2.6]];
  const at = ([x, y, way]: (typeof path)[number], [out, z]: Point): Vec3 => [x + out * Math.cos(way), y + out * Math.sin(way), up(z)];
  for (let i = 1; i < path.length; i++) for (let k = 1; k < profile.length; k++)
    g.panel(c, at(path[i - 1], profile[k]), at(path[i], profile[k]), at(path[i], profile[k - 1]), at(path[i - 1], profile[k - 1]), shade(crimson, 1.12 - 0.05 * k), MAT_STONE);
  for (const end of [path[0], path[path.length - 1]]) for (let k = 1; k < profile.length; k++)
    g.panel(c, at(end, [0.05, 2.6]), at(end, profile[k]), at(end, profile[k - 1]), at(end, profile[k - 1]), shade(crimson, 0.8), MAT_STONE);
}

/** A shop between two points along Grant: glass, a door in the middle, glass. */
function shop(g: GeoBuilder, c: LocalFrame, x: number, y0: number, y1: number, sill: number, head: number) {
  const w = (y1 - y0) / 3, face = x + 0.2;
  const pane = (a: number, b: number, lo: number, hi: number, color: RGB) =>
    g.panel(c, [face, a, up(lo)], [face, b, up(lo)], [face, b, up(hi)], [face, a, up(hi)], color, MAT_EMISSIVE);
  for (const a of [y0, y0 + 2 * w]) {
    g.panel(c, [x + 0.34, a, up(-0.9)], [x + 0.34, a + w, up(-0.9)], [x + 0.34, a + w, up(sill)], [x + 0.34, a, up(sill)], plinth, MAT_STONE);
    g.panel(c, [x + 0.34, a, up(sill)], [x + 0.34, a + w, up(sill)], [face, a + w, up(sill)], [face, a, up(sill)], board, MAT_STONE);
    for (let k = 0; k < 2; k++) pane(a + 0.1 + (k * w) / 2, a - 0.1 + ((k + 1) * w) / 2, sill + 0.05, head, shade(glass, k ? 0.62 : 0.48));
  }
  pane(y0 + w + 0.12, y0 + 2 * w - 0.12, -0.6, head, shade(glass, 0.2));
  for (let k = 0; k <= 3; k++) g.box(c, x, y0 + k * w, 1.02, 0.16, up(-0.9), up(head), dark, MAT_STEEL);
  g.box(c, x, (y0 + y1) / 2, 0.8, 0.18, up(-0.6), up(head), dark, MAT_STEEL);
  g.box(c, x, (y0 + y1) / 2, 0.66, y1 - y0 - 0.4, up(head), up(head) + 0.2, dark, MAT_STEEL);
}

function shops(g: GeoBuilder, c: LocalFrame) {
  // The survey steps this wall back 1.3 m, 11.6 m from the corner.
  const back = -1.55;
  shop(g, c, 0, -5.8, -0.25, 0.65, 2.75);
  shop(g, c, 0, -11.4, -6.15, 0.7, 2.75);
  shop(g, c, back, -17.6, -12.1, 1.2, 2.8);
  awning(g, c);
  // Round the corner on California, a window as long as the awning.
  for (const [a, b] of [[-3.4, -1.95], [-1.8, -0.35]]) g.panel(c, [a, 0.2, up(1.15)], [b, 0.2, up(1.15)], [b, 0.2, up(2.75)], [a, 0.2, up(2.75)], shade(glass, 0.55), MAT_EMISSIVE);
  g.box(c, -1.75, 0.17, 3.3, 0.34, up(-0.6), up(1.1), plinth, MAT_STONE);
  for (const x of [-3.52, -1.87, -0.1]) g.box(c, x, 0, 0.16, 1.02, up(1.15), up(2.75), dark, MAT_STEEL);
  // Black cloth on a sloping frame over the middle shop.
  const [a, b] = [-11.4, -6.5], top = up(4.25), brow = up(4), foot = up(3.1), hem = up(2.65);
  const wedge: Point[] = [[0.05, top], [0.35, brow], [1.25, foot], [1.25, hem]];
  for (let k = 1; k < wedge.length; k++) g.panel(c, [wedge[k][0], a, wedge[k][1]], [wedge[k][0], b, wedge[k][1]], [wedge[k - 1][0], b, wedge[k - 1][1]], [wedge[k - 1][0], a, wedge[k - 1][1]], shade(cloth, k === 2 ? 1 : 1.5), MAT_STONE);
  for (const y of [a, b]) for (let k = 1; k < wedge.length; k++)
    g.panel(c, [0.05, y, hem], [wedge[k][0], y, wedge[k][1]], [wedge[k - 1][0], y, wedge[k - 1][1]], [wedge[k - 1][0], y, wedge[k - 1][1]], cloth, MAT_STONE);
  // A plain signboard on the third, and the service door at the far end.
  g.box(c, back + 0.1, -14.85, 0.8, 5.5, up(3.02), up(4.1), board, MAT_STONE);
  g.box(c, back + 0.1, -24.3, 0.6, 1.5, up(-0.4), up(3.35), [0.24, 0.23, 0.22], MAT_STONE);
  g.panel(c, [back + 0.62, -24.85, up(0)], [back + 0.62, -23.75, up(0)], [back + 0.62, -23.75, up(3.2)], [back + 0.62, -24.85, up(3.2)], [0.1, 0.11, 0.12], MAT_STEEL);
}

export function singFatPagoda(g: GeoBuilder) {
  const corner = g.frame(-122.405966, 37.792375, 9.8), c = g.frame(...g.lngLatAt(corner, -2.75, -2.75), 9.8);
  shops(g, corner);
  // Eaves, what stands on them, and the levels between, from the lowest up.
  roof(g, c, 8.7, 5.4, up(15.95), 1.05, 0.5);
  // The square storey the towers stand on hides the parapet here.
  g.box(c, -0.05, -0.05, 5.86, 5.86, up(16.1), up(16.55), tile, MAT_STONE);
  g.box(c, -0.05, -0.05, 6.1, 6.1, up(16.55), up(16.75), red, MAT_STONE);
  const tiers: [floor: number, body: number, high: number, eave: number, top: number][] = [
    [16.8, 3.7, 18.6, 6.3, 2.75], [19.3, 2.65, 20.25, 4.9, 2.05], [20.95, 1.95, 21.5, 3.7, 1.55],
  ];
  tiers.forEach(([floor, body, high, eave, top], i) => {
    const e = body / 2, lo = up(floor) - 0.35, hi = up(high) + 0.25, sill = up(floor) + (i ? 0.3 : 0.5), head = up(high) - 0.2;
    g.box(c, 0, 0, body, body, lo, hi, dark, MAT_STONE);
    for (let k = 0; k < 4; k++) {
      const t = (k * Math.PI) / 2, p = (u: number, h: number): Vec3 => [u * Math.cos(t) + (e + 0.2) * Math.sin(t), u * Math.sin(t) - (e + 0.2) * Math.cos(t), h];
      const n = i ? 2 : 3;
      for (let j = 0; j < n; j++) {
        const u = -e + ((j + 0.5) * body) / n, w = (body / n) * 0.3;
        g.panel(c, p(u - w, sill), p(u + w, sill), p(u + w, head), p(u - w, head), shade(lamp, 0.5), MAT_EMISSIVE);
      }
      const s = e + 0.06;
      g.cylinder(c, s * (k % 3 ? 1 : -1), s * (k < 2 ? -1 : 1), 0.13, 0.13, lo, 0.13, 0.13, hi, 6, jade, MAT_STONE);
    }
    rail(g, c, body + (i ? 0.7 : 1.35), up(floor), i ? 0.5 : 0.75);
    roof(g, c, eave, top, up(high), i ? 0.6 : 0.7, 0.42 - i * 0.05);
  });
  rail(g, c, 1.7, up(22.05), 0.4);
  g.cylinder(c, 0, 0, 0.66, 0.66, up(21.9), 0.6, 0.6, up(22.93), 8, dark, MAT_STONE);
  // The bell: eight sides between red ribs that curl out at the hem.
  const bell: Point[] = [[1.06, 0], [0.88, 0.2], [0.76, 0.55], [0.67, 0.95], [0.52, 1.22], [0.24, 1.42]], foot = up(22.55);
  for (let k = 1; k < bell.length; k++) g.cylinder(c, 0, 0, bell[k - 1][0], bell[k - 1][0], foot + bell[k - 1][1], bell[k][0], bell[k][0], foot + bell[k][1], 8, k === 1 ? tile : gold, MAT_STONE);
  for (let k = 0; k < 8; k++) horn(g, c, [0, 0], (k * Math.PI) / 4, [[0.26, 1.44], [0.55, 1.24], [0.7, 0.95], [0.79, 0.55], [0.92, 0.2], [1.12, 0.04], [1.3, 0.08], [1.34, 0.24]].map(([r, z]): Point => [r, foot + z]), () => 0.065, red);
  g.cylinder(c, 0, 0, 0.2, 0.2, foot + 1.38, 0.1, 0.1, foot + 1.85, 8, red, MAT_STEEL);
  g.dome(c, 0, 0, 0.17, 0.17, foot + 1.98, 0.17, 4, 8, gold, MAT_STEEL);
  for (let k = 0; k < 6; k++) horn(g, c, [0, 0], (k * Math.PI) / 3, [[0.12, 1.98], [0.3, 2.02], [0.42, 2.12]].map(([r, z]): Point => [r, foot + z]), (t) => 0.06 - 0.03 * t, red);
  g.cylinder(c, 0, 0, 0.05, 0.05, foot + 2.1, 0.02, 0.02, foot + 2.5, 6, red, MAT_STEEL);
}
