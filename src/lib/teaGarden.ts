import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Japanese Tea Garden in Golden Gate Park. Known: every building's place
 * and outline (OpenStreetMap), the pagoda's five tiers and 52 feet with its
 * five-foot base and twelve-foot spire, its red paint, the high arch of the
 * drum bridge and the thatched tea house. Guessed: the height and timbers of
 * the gates and houses (the main gate's 8.4 m is surveyed), the roofs' curve
 * and the stone lanterns.
 */
type Entry = (typeof LANDMARK_BUILDERS)[number];
const O: Point = [-122.47041, 37.77011];
const place = (name: string, x: number, y: number, deg: number, build: (g: GeoBuilder, f: LocalFrame) => void): Entry =>
  [name, (g) => build(g, g.frame(...g.lngLatAt(g.frame(...O, 0), x, y), deg))];

const red: RGB = [0.4, 0.105, 0.07];
const plaster: RGB = [0.5, 0.47, 0.41];
const timber: RGB = [0.29, 0.195, 0.125];
const slate: RGB = [0.185, 0.18, 0.17];
const bark: RGB = [0.23, 0.17, 0.12];
const thatch: RGB = [0.35, 0.285, 0.18];
const granite: RGB = [0.4, 0.4, 0.38];
const lamp: RGB = [0.95, 0.7, 0.42];

export const teaGarden: typeof LANDMARK_BUILDERS = [
  place("Tea Garden Pagoda", 0.85, 0.1, -21.9, pagoda),
  place("Tea Garden Temple Gate", 9.5, -16, -23.4, (g, f) => gate(g, f, { w: 6.5, d: 5.1, high: 7, two: true, paint: red, roof: bark })),
  place("Tea Garden South Gate", 54.05, -43.1, 44.2, (g, f) => gate(g, f, { w: 9.6, d: 5.1, high: 5.4, two: false, paint: red, roof: slate })),
  place("Tea Garden Main Gate", 76, 13.2, 44.5, (g, f) => gate(g, f, { w: 7, d: 6.9, high: 8.4, two: true, paint: timber, roof: slate })),
  place("Tea Garden Tea House", 51.7, 31.2, 43.5, teaHouse),
  place("Tea Garden Shop", 53.6, 46.6, 39.8, shop),
  place("Tea Garden Drum Bridge", 49.35, 6.35, 75, drumBridge),
];

interface Roof { w: number; d: number; z: number; rise: number; w1: number; d1: number; lift: number; color: RGB; under: RGB }

/** A hipped roof that sags in the middle and turns up at its corners. */
function sweep(g: GeoBuilder, f: LocalFrame, { w, d, z, rise, w1, d1, lift, color, under }: Roof) {
  const along = 8, up = 4;
  const corners = (t: number): Point[] => {
    const [x, y] = [(w + (w1 - w) * t) / 2, (d + (d1 - d) * t) / 2];
    return [[-x, -y], [x, -y], [x, y], [-x, y]];
  };
  const at = (side: number, s: number, t: number, drop = 0): Vec3 => {
    const ring = corners(t), [a, b] = [ring[side], ring[(side + 1) % 4]];
    const curl = lift * Math.abs(2 * s - 1) ** 3 * (1 - t) ** 2;
    return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, z + rise * (0.62 * t + 0.38 * t * t) + curl - drop];
  };
  for (let side = 0; side < 4; side++) for (let i = 0; i < along; i++) {
    const [s0, s1] = [i / along, (i + 1) / along];
    for (let k = 0; k < up; k++) {
      const tone = shade(color, 0.86 + 0.28 * noise(i + side * 9, k));
      g.panel(f, at(side, s0, k / up), at(side, s1, k / up), at(side, s1, (k + 1) / up), at(side, s0, (k + 1) / up), tone, MAT_STONE);
    }
    // The edge of the eaves, and rafters under it that reach back to the wall.
    g.panel(f, at(side, s0, 0, 0.2), at(side, s1, 0, 0.2), at(side, s1, 0), at(side, s0, 0), shade(under, 1.15), MAT_STONE);
    const back = (s: number): Vec3 => { const [x, y] = at(side, s, 0.62); return [x, y, z - 0.05]; };
    g.panel(f, back(s0), back(s1), at(side, s1, 0, 0.2), at(side, s0, 0, 0.2), shade(under, i % 2 ? 0.5 : 0.62), MAT_STONE);
  }
  if (w1 > 0.6) {
    g.box(f, 0, 0, w1 + 0.5, 0.34, z + rise - 0.12, z + rise + 0.28, shade(color, 0.75), MAT_STONE);
    for (const s of [-1, 1]) g.frustum(f, s * (w1 / 2 + 0.2), 0, 0.36, 0.5, z + rise - 0.1, 0.22, 0.24, z + rise + 0.46, shade(color, 0.7), MAT_STONE);
  }
}

/** Walls of a tier: posts, plaster between them, a lit lattice in the middle. */
function tier(g: GeoBuilder, f: LocalFrame, w: number, d: number, z0: number, z1: number, paint: RGB, lit: number) {
  g.box(f, 0, 0, w, d, z0, z1, plaster, MAT_STONE);
  for (const x of [-1, 1]) for (const y of [-1, 1]) g.box(f, (x * w) / 2, (y * d) / 2, 0.36, 0.36, z0, z1, paint, MAT_STONE);
  for (let k = 0; k < 4; k++) {
    const [long, out] = k % 2 ? [d, w] : [w, d], a = (k * Math.PI) / 2;
    const p = (x: number, y: number, z: number): Vec3 => [x * Math.cos(a) + y * Math.sin(a), x * Math.sin(a) - y * Math.cos(a), z];
    const face = (x0: number, x1: number, y: number, u0: number, u1: number, color: RGB, mat: number) =>
      g.panel(f, p(x0, y, u0), p(x1, y, u0), p(x1, y, u1), p(x0, y, u1), color, mat);
    const h = z1 - z0, room = long * 0.2;
    face(-room, room, out / 2 + 0.17, z0 + h * 0.12, z1 - h * 0.2, noise(k, z0) < lit ? shade(lamp, 0.5 + 0.3 * noise(z0, k)) : shade(paint, 0.45), noise(k, z0) < lit ? MAT_EMISSIVE : MAT_STONE);
    for (const x of [-room, 0, room]) face(x - 0.05, x + 0.05, out / 2 + 0.34, z0 + h * 0.06, z1 - h * 0.14, paint, MAT_STONE);
    for (const u of [0.02, 0.84]) face(-long / 2, long / 2, out / 2 + 0.34, z0 + h * u, z0 + h * u + 0.16, paint, MAT_STONE);
  }
}

function pagoda(g: GeoBuilder, f: LocalFrame) {
  const base = 1.52;
  g.box(f, 0, 0, 6.6, 6.6, -1.6, 0.5, shade(granite, 0.85), MAT_STONE);
  g.box(f, 0, 0, 5.4, 5.4, 0.3, base, granite, MAT_STONE);
  g.box(f, 0, -3.45, 1.8, 1, 0, 1, shade(granite, 0.92), MAT_STONE);
  const highs = [2.5, 2.2, 2.08, 1.96, 1.91];
  let z = base;
  highs.forEach((h, i) => {
    const wide = 3.9 - i * 0.36, eave = 8 - i * 0.72, last = i === 4, wall = h * 0.6;
    tier(g, f, wide, wide, z - 0.02, z + wall, red, 0.3);
    if (i) railing(g, f, wide / 2 + 0.62, z + 0.05);
    sweep(g, f, { w: eave, d: eave, z: z + wall, rise: last ? h * 0.4 + 0.25 : h * 0.4 + 0.05, w1: last ? 0.5 : wide - 0.1, d1: last ? 0.5 : wide - 0.1, lift: 0.34, color: bark, under: red });
    // A bell hangs from every corner.
    for (const x of [-1, 1]) for (const y of [-1, 1]) g.cylinder(f, (x * eave * 0.97) / 2, (y * eave * 0.97) / 2, 0.09, 0.09, z + wall - 0.22, 0.04, 0.04, z + wall + 0.1, 6, [0.4, 0.33, 0.18], MAT_STEEL);
    z += h;
  });
  // Nine rings on a mast.
  const bronze: RGB = [0.33, 0.28, 0.18], top = 15.85;
  g.box(f, 0, 0, 0.8, 0.8, z, z + 0.5, bronze, MAT_STEEL);
  g.cylinder(f, 0, 0, 0.07, 0.07, z + 0.4, 0.03, 0.03, top, 6, bronze, MAT_STEEL);
  for (let i = 0; i < 9; i++) {
    const r = 0.36 - i * 0.024, at = z + 0.75 + i * 0.24;
    g.cylinder(f, 0, 0, r, r, at, r, r, at + 0.07, 10, bronze, MAT_STEEL);
  }
  g.dome(f, 0, 0, 0.13, 0.13, top - 0.42, 0.24, 3, 8, bronze, MAT_STEEL);
  for (const [x, y] of [[-4.6, -5], [4.6, -5], [-5.4, 3.6]]) lantern(g, f, x, y);
}

function railing(g: GeoBuilder, f: LocalFrame, half: number, z: number) {
  const ring: Point[] = [[-half, -half], [half, -half], [half, half], [-half, half]];
  g.box(f, 0, 0, half * 2 + 0.2, half * 2 + 0.2, z - 0.24, z, shade(red, 0.8), MAT_STONE);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4];
    for (const up of [0.22, 0.42]) g.panel(f, [...a, z + up], [...b, z + up], [...b, z + up + 0.07], [...a, z + up + 0.07], red, MAT_STONE);
    g.box(f, ...a, 0.09, 0.09, z, z + 0.6, red, MAT_STONE);
  });
}

/** A stone lantern as tall as a person. */
function lantern(g: GeoBuilder, f: LocalFrame, x: number, y: number) {
  g.cylinder(f, x, y, 0.36, 0.36, -1, 0.32, 0.32, 0.22, 6, granite, MAT_STONE);
  g.cylinder(f, x, y, 0.13, 0.13, 0.2, 0.13, 0.13, 1.1, 8, granite, MAT_STONE);
  g.cylinder(f, x, y, 0.32, 0.32, 1.1, 0.32, 0.32, 1.22, 6, granite, MAT_STONE);
  g.cylinder(f, x, y, 0.2, 0.2, 1.2, 0.2, 0.2, 1.55, 6, lamp, MAT_EMISSIVE);
  g.cylinder(f, x, y, 0.5, 0.5, 1.53, 0.08, 0.08, 1.85, 6, shade(granite, 0.85), MAT_STONE);
}

interface Gate { w: number; d: number; high: number; two: boolean; paint: RGB; roof: RGB }

/** A roofed gate: posts, tie beams and, on the larger ones, a room above. */
function gate(g: GeoBuilder, f: LocalFrame, { w, d, high, two, paint, roof }: Gate) {
  const [px, py] = [w * 0.3, d * 0.27], low = two ? high * 0.42 : high * 0.56;
  g.box(f, 0, 0, w * 0.86, d * 0.8, -1.2, 0.14, shade(granite, 0.75), MAT_STONE);
  for (const x of w > 9 ? [-px, -px * 0.38, px * 0.38, px] : [-px, px]) for (const y of [-py, py]) {
    g.cylinder(f, x, y, 0.27, 0.27, 0.1, 0.27, 0.27, 0.34, 10, granite, MAT_STONE);
    g.cylinder(f, x, y, 0.17, 0.17, 0.3, 0.17, 0.17, low + 0.1, 10, paint, MAT_STONE);
  }
  for (const y of [-py, py]) for (const z of [low - 0.9, low - 0.3]) g.box(f, 0, y, px * 2 + 1, 0.2, z, z + 0.26, shade(paint, 0.9), MAT_STONE);
  for (const x of [-px, px]) g.box(f, x, 0, 0.2, py * 2, low - 0.62, low - 0.4, shade(paint, 0.85), MAT_STONE);
  // A paper lantern hangs in the passage.
  g.cylinder(f, 0, 0, 0.26, 0.26, low - 1.15, 0.26, 0.26, low - 0.55, 10, shade(lamp, 0.8), MAT_EMISSIVE);
  if (!two) {
    sweep(g, f, { w, d, z: low, rise: high - low - 0.3, w1: w * 0.62, d1: 0.3, lift: 0.3, color: roof, under: paint });
    return;
  }
  const floor = low + high * 0.13, eave = high * 0.72;
  sweep(g, f, { w, d, z: low, rise: floor - low, w1: px * 2 + 0.5, d1: py * 2 + 0.5, lift: 0.26, color: roof, under: paint });
  tier(g, f, px * 2, py * 2, floor - 0.3, eave, paint, 1);
  sweep(g, f, { w: w * 0.94, d: d * 0.94, z: eave, rise: high - eave - 0.3, w1: w * 0.4, d1: 0.3, lift: 0.34, color: roof, under: paint });
}

/** The tea house stands open to the pond under a thick thatched roof. */
function teaHouse(g: GeoBuilder, f: LocalFrame) {
  const [w, d] = [8.1, 7.6];
  g.box(f, 0, 0, w * 0.9, d * 0.9, -1.6, 0.4, shade(timber, 0.8), MAT_STONE);
  for (const x of [-3.1, 0, 3.1]) for (const y of [-2.9, 2.9]) g.box(f, x, y, 0.2, 0.2, 0.3, 2.75, timber, MAT_STONE);
  g.box(f, 0, 2.45, 5.9, 0.2, 0.4, 2.6, shade(plaster, 0.9), MAT_STONE);
  for (let i = 0; i < 4; i++) g.panel(f, [-2.7 + i * 1.4, 2.12, 0.9], [-1.5 + i * 1.4, 2.12, 0.9], [-1.5 + i * 1.4, 2.12, 2.3], [-2.7 + i * 1.4, 2.12, 2.3], shade(lamp, 0.5 + 0.25 * noise(i, 4)), MAT_EMISSIVE);
  for (const [x, y] of [[-2, -1.4], [0, -1.4], [2, -1.4], [-1, 0.6], [1.2, 0.6]]) {
    g.box(f, x, y, 0.8, 0.8, 1.02, 1.1, shade(timber, 1.3), MAT_STONE);
    g.box(f, x, y, 0.16, 0.16, 0.38, 1.04, timber, MAT_STONE);
  }
  for (const x of [-2.6, -0.9, 0.9, 2.6]) g.cylinder(f, x, -3.05, 0.2, 0.2, 2, 0.2, 0.2, 2.5, 8, shade(lamp, 0.85), MAT_EMISSIVE);
  sweep(g, f, { w: w + 0.6, d: d + 0.6, z: 2.8, rise: 2.7, w1: 3, d1: 0.5, lift: 0.1, color: thatch, under: timber });
}

function shop(g: GeoBuilder, f: LocalFrame) {
  g.box(f, 0, 0, 6.2, 5, -1.6, 0.35, granite, MAT_STONE);
  tier(g, f, 4.9, 3.7, 0.2, 2.7, timber, 1);
  sweep(g, f, { w: 6.9, d: 5.7, z: 2.7, rise: 1.8, w1: 3, d1: 0.3, lift: 0.16, color: slate, under: timber });
}

/** The drum bridge: half a circle, so steep that it is climbed like a ladder. */
function drumBridge(g: GeoBuilder, f: LocalFrame) {
  const r = 3.1, wide = 0.78, n = 18, foot = 0.1;
  const on = (k: number, out: number, y: number): Vec3 => {
    const t = Math.PI * (1 - k / n);
    return [(r + out) * Math.cos(t), y, foot + (r + out) * 0.9 * Math.sin(t)];
  };
  for (let k = 0; k < n; k++) {
    const tone = shade(timber, 1.05 + 0.25 * noise(k, 2));
    g.panel(f, on(k, 0, -wide), on(k + 1, 0, -wide), on(k + 1, 0, wide), on(k, 0, wide), tone, MAT_STONE);
    g.panel(f, on(k, -0.22, -wide), on(k + 1, -0.22, -wide), on(k + 1, -0.22, wide), on(k, -0.22, wide), shade(timber, 0.55), MAT_STONE);
    // Cleats across the deck give a foothold.
    g.panel(f, on(k, 0, -wide), on(k, 0.12, -wide), on(k, 0.12, wide), on(k, 0, wide), shade(timber, 0.7), MAT_STONE);
    for (const y of [-wide, wide]) {
      g.panel(f, on(k, -0.3, y * 1.1), on(k + 1, -0.3, y * 1.1), on(k + 1, 0.1, y * 1.1), on(k, 0.1, y * 1.1), timber, MAT_STONE);
      for (const up of [0.42, 0.78]) g.panel(f, on(k, up, y * 1.1), on(k + 1, up, y * 1.1), on(k + 1, up + 0.09, y * 1.1), on(k, up + 0.09, y * 1.1), shade(timber, 1.2), MAT_STONE);
      if (k % 2 === 0) g.panel(f, on(k, 0, y * 1.1), on(k + 0.16, 0, y * 1.1), on(k + 0.13, 0.86, y * 1.1), on(k, 0.86, y * 1.1), shade(timber, 1.1), MAT_STONE);
    }
  }
  for (const s of [-1, 1]) {
    g.box(f, s * (r + 0.05), 0, 1.6, 2.3, -1.4, 0.32, granite, MAT_STONE);
    for (const y of [-wide, wide]) g.box(f, s * (r + 0.12), y * 1.1, 0.17, 0.17, 0, 1.4, shade(timber, 1.2), MAT_STONE);
  }
}
