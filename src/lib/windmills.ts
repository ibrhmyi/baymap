import type { Point } from "./catalog";
import { windmillGarden } from "./windmillGarden";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The two windmills at the ocean end of Golden Gate Park, which once pumped
 * its water: the Dutch Windmill of 1903 and the Murphy Windmill of 1908.
 * Known: their places and round bases (OpenStreetMap), four sails that span
 * 102 and 114 feet, the Murphy tower's 97 feet, sails of Oregon pine and caps
 * of copper. Guessed: the Dutch tower's height, the eight sides, shingles,
 * gallery and windows of both, and where the caps are turned.
 */
export const windmills: typeof LANDMARK_BUILDERS = [
  ["Dutch Windmill", (g) => windmill(g, [-122.50941, 37.77044], { base: 9.1, deck: 5.5, foot: 7.8, neck: 3.9, hub: 21.2, reach: 15.5, turn: 24 })],
  ["Murphy Windmill", (g) => windmill(g, [-122.5087, 37.765], { base: 11.2, deck: 6.2, foot: 9, neck: 4.4, hub: 26.6, reach: 17.4, turn: 68 })],
  ...windmillGarden,
];

const shingle: RGB = [0.27, 0.205, 0.155];
const trim: RGB = [0.52, 0.5, 0.45];
const concrete: RGB = [0.4, 0.385, 0.35];
const pine: RGB = [0.47, 0.43, 0.36];
const copper: RGB = [0.31, 0.225, 0.165];
const lamp: RGB = [0.92, 0.68, 0.4];

interface Mill { base: number; deck: number; foot: number; neck: number; hub: number; reach: number; turn: number }

/** Eight corners with a flat side toward the sails. */
const eight = (r: number): Point[] => Array.from({ length: 8 }, (_, i) => [r * Math.cos(((i + 0.5) * Math.PI) / 4), r * Math.sin(((i + 0.5) * Math.PI) / 4)]);

function windmill(g: GeoBuilder, [lng, lat]: Point, mill: Mill) {
  // The sails look west over the beach, down -y.
  const f = g.frame(lng, lat, -78), { base, deck, foot, neck, hub, reach } = mill, top = hub - 1.7;
  g.cylinder(f, 0, 0, base, base, -2.5, base - 0.5, base - 0.5, deck, 32, concrete, MAT_STONE, shade(concrete, 0.8), MAT_STONE);
  g.cylinder(f, 0, 0, base - 0.05, base - 0.05, deck - 0.45, base - 0.05, base - 0.05, deck + 0.22, 32, trim, MAT_STONE, shade(pine, 0.6), MAT_STONE);
  gallery(g, f, base - 0.3, deck + 0.22);

  // Courses of shingles, each a shade apart and lapping the one below.
  const courses = 15, at = (z: number) => foot + ((neck - foot) * (z - deck)) / (top - deck);
  for (let i = 0; i < courses; i++) {
    const [z0, z1] = [i, i + 1].map((k) => deck + ((top - deck) * k) / courses), [low, high] = [eight(at(z0) + 0.1), eight(at(z1))];
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8, tone = shade(shingle, 0.86 + 0.26 * noise(i, k));
      g.panel(f, [...low[k], z0], [...low[j], z0], [...high[j], z1], [...high[k], z1], tone, MAT_STONE);
    }
  }
  for (let k = 0; k < 8; k++) {
    const angle = (k * Math.PI) / 4, rows = k % 2 ? [0.2, 0.62] : [0.41, 0.8];
    // Seen from outside, each side's own frame looks down its -y.
    const side = g.frame(...g.lngLatAt(f, 0, 0), -78 + (angle * 180) / Math.PI + 90);
    for (const t of rows) window(g, side, at(deck + (top - deck) * t) * Math.cos(Math.PI / 8), deck + (top - deck) * t, (foot - neck) / (top - deck), k);
  }
  door(g, f, base);

  // The cap turns on a ring to face the wind.
  g.cylinder(f, 0, 0, neck + 0.55, neck + 0.55, top - 0.1, neck + 0.55, neck + 0.55, top + 0.35, 24, trim, MAT_STONE);
  g.dome(f, 0, 0, neck + 0.25, neck + 0.25, top + 0.35, neck * 1.12, 7, 24, copper, MAT_STEEL);
  g.cylinder(f, 0, 0, 0.16, 0.16, top + neck * 1.12, 0.03, 0.03, top + neck * 1.12 + 1.7, 6, shade(copper, 1.2), MAT_STEEL);
  sails(g, f, [neck + 2.3, hub], reach, mill.turn);
}

/** The walk round the tower from which the sails were set. */
function gallery(g: GeoBuilder, f: LocalFrame, r: number, z: number) {
  const n = 32, spot = (i: number, up: number): Vec3 => [r * Math.cos((i * 2 * Math.PI) / n), r * Math.sin((i * 2 * Math.PI) / n), z + up];
  for (let i = 0; i < n; i++) {
    const [x, y] = spot(i, 0);
    g.cylinder(f, x, y, 0.07, 0.07, z - 0.1, 0.07, 0.07, z + 1.1, 5, trim, MAT_STONE);
    for (const up of [0.45, 1.05]) g.panel(f, spot(i, up), spot(i + 1, up), spot(i + 1, up + 0.12), spot(i, up + 0.12), trim, MAT_STONE);
  }
}

/** A small window that leans with the wall; the street is at -y. */
function window(g: GeoBuilder, side: LocalFrame, out: number, z: number, lean: number, i: number) {
  const quad = (w: number, h: number, off: number, color: RGB, mat: number) => {
    const p = (x: number, up: number): Vec3 => [x, -(out + off - up * lean), z + up];
    g.panel(side, p(-w, -h), p(w, -h), p(w, h), p(-w, h), color, mat);
  };
  const lit = noise(i, z) < 0.6;
  quad(0.62, 0.9, 0.2, trim, MAT_STONE);
  quad(0.42, 0.7, 0.4, lit ? shade(lamp, 0.6 + 0.3 * noise(z, i)) : [0.08, 0.095, 0.1], lit ? MAT_EMISSIVE : MAT_STONE);
  g.box(side, 0, -(out + 0.3 + 0.9 * lean), 1.5, 0.4, z - 1.05, z - 0.9, trim, MAT_STONE);
}

function door(g: GeoBuilder, f: LocalFrame, base: number) {
  g.box(f, 0, base - 0.3, 3, 0.9, -2, 3.2, trim, MAT_STONE);
  g.panel(f, [1, base + 0.35, 0.2], [-1, base + 0.35, 0.2], [-1, base + 0.35, 2.7], [1, base + 0.35, 2.7], shade(pine, 0.45), MAT_STONE);
}

/** Four lattice sails on a shaft that tips back, so that they clear the tower. */
function sails(g: GeoBuilder, f: LocalFrame, [out, high]: Point, reach: number, turn: number) {
  const tip = (9 * Math.PI) / 180, [c, s] = [Math.cos(tip), Math.sin(tip)];
  // Across, up along the plane of the sails, and forward out of it.
  const spot = (x: number, up: number, on: number): Vec3 => [x, -out - on * c + up * s, high + up * c + on * s];
  for (let arm = 0; arm < 4; arm++) {
    const angle = ((turn + arm * 90) * Math.PI) / 180, [a, b] = [Math.cos(angle), Math.sin(angle)];
    const p = (u: number, v: number, w: number) => spot(u * a - v * b, u * b + v * a, w);
    // A flat slat from u0 to u1 along the arm and v0 to v1 beside it.
    const slat = (u0: number, u1: number, v0: number, v1: number, w: number, color: RGB) =>
      g.panel(f, p(u0, v0, w), p(u1, v0, w), p(u1, v1, w), p(u0, v1, w), color, MAT_STONE);
    const beam = (u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, color: RGB) => {
      const ring: [number, number][] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      g.panel(f, p(u0, v0, w1), p(u1, v0, w1), p(u1, v1, w1), p(u0, v1, w1), color, MAT_STONE);
      g.panel(f, p(u0, v1, w0), p(u1, v1, w0), p(u1, v0, w0), p(u0, v0, w0), shade(color, 0.7), MAT_STONE);
      ring.forEach(([u, v], i) => {
        const [q, r] = ring[(i + 1) % 4];
        g.panel(f, p(u, v, w0), p(q, r, w0), p(q, r, w1), p(u, v, w1), shade(color, 0.85), MAT_STONE);
      });
    };
    beam(0.3, reach, -0.17, 0.17, 0.1, 0.44, shade(pine, 0.8));
    const from = reach * 0.19, wide = 2.15, count = Math.round((reach - from) / 0.62);
    for (const v of [0.95, wide]) slat(from, reach, v - 0.05, v + 0.05, 0.12, pine);
    slat(from, reach, -0.62, -0.52, 0.12, pine);
    for (let i = 0; i <= count; i++) {
      const u = from + ((reach - 0.1 - from) * i) / count;
      slat(u, u + 0.09, -0.62, wide + 0.05, -0.08, shade(pine, 0.92 + 0.14 * noise(i, arm)));
    }
  }
  // The shaft and the iron cross that holds the arms.
  const rim = (r: number, k: number, on: number) => spot(r * Math.cos((k * Math.PI) / 5), r * Math.sin((k * Math.PI) / 5), on);
  for (let k = 0; k < 10; k++) {
    g.panel(f, rim(0.42, k, -2.6), rim(0.42, k + 1, -2.6), rim(0.42, k + 1, 0.75), rim(0.42, k, 0.75), shade(copper, 0.6), MAT_STEEL);
    g.tri(f, spot(0, 0, 0.95), rim(0.42, k, 0.75), rim(0.42, k + 1, 0.75), shade(copper, 0.9), MAT_STEEL);
  }
}
