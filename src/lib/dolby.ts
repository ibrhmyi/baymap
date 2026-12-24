import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { Side } from "./walls";

/**
 * The steel front that Dolby put on 1275 Market Street in 2015: WRNS Studio
 * with Zahner. Known: a stainless steel facade of louvres worked into a net,
 * dimpled panels below it at the street, lights set in it, running on into the
 * lobby; a cinema on the ground floor, and a video screen 60 feet long in the
 * lobby that shows from Market Street. Guesses: that it covers two storeys and
 * turns one bay into 9th Street, the pattern of the net, and where the doors are.
 */
export const dolby: typeof LANDMARK_BUILDERS = [["Dolby's steel front", build]];

const steel: RGB = [0.62, 0.63, 0.64], shade: RGB = [0.3, 0.31, 0.33], dark: RGB = [0.09, 0.1, 0.12], glow: RGB = [1, 0.84, 0.6];
const BACK = 0.42, SILL = 3.9, HEAD = 9.3, BLADES = 15, STEP = 1.05;

function build(g: GeoBuilder) {
  const f = g.frame(-122.415543, 37.777587);
  const corner: Point = [-46.6, -13.75];
  const market = new Side(g, f, [6.5, 39.4], corner, 0, 1), ninth = new Side(g, f, corner, [-28.2, -32.2], 1, 0);
  for (const [s, start] of [[market, 0], [ninth, market.long]] as const) {
    const [a, b] = [s.left ? -BACK : 0, s.long + (s.right ? BACK : 0)];
    s.rect(a, b, BACK, SILL, HEAD, shade, MAT_STEEL);
    // The net: every louvre swells and thins in a wave, half a beat behind the one above.
    const swell = (u: number, k: number) => {
      const t = ((u + start) / 7.35) * 2 * Math.PI, high = (k / BLADES) * 2 * Math.PI;
      return 0.2 + 0.62 * Math.abs(Math.sin(t / 2 + high / 2) * Math.cos(t / 2 - high / 2));
    };
    const count = Math.round(s.long / STEP), wide = s.long / count, pitch = (HEAD - 0.35 - SILL) / BLADES;
    for (let k = 0; k < BLADES; k++) {
      const z = SILL + 0.3 + k * pitch;
      const out = (i: number) => swell((i / count) * s.long, k), spread = (i: number, v: number) => i * wide + (i ? (i === count ? s.right * (BACK + v) : 0) : -s.left * (BACK + v));
      for (let i = 0; i < count; i++) {
        const [p, q] = [out(i), out(i + 1)], at = (e: number, v: number, z_: number): Vec3 => s.at(spread(e, v), BACK + v, z_);
        // Leaning out like a scale: a face to the street, and a dark underside.
        g.panel(f, at(i, p, z), at(i + 1, q, z), at(i + 1, 0.02, z + pitch * 0.98), at(i, 0.02, z + pitch * 0.98), steel, MAT_STEEL);
        g.panel(f, at(i, 0, z + 0.05), at(i + 1, 0, z + 0.05), at(i + 1, q, z), at(i, p, z), shade, MAT_STEEL);
      }
    }
    const edge = (v: number) => [s.left ? -(BACK + v) : 0, s.long + (s.right ? BACK + v : 0)] as const;
    for (const [lo, hi] of [[HEAD - 0.02, HEAD + 0.3], [SILL - 0.3, SILL]]) {
      const [p, q] = edge(0.95), [m, n] = edge(0);
      s.rect(p, q, BACK + 0.95, lo, hi, steel, MAT_STEEL);
      for (const z of [lo, hi]) {
        const ring = [s.at(p, BACK + 0.95, z), s.at(q, BACK + 0.95, z), s.at(n, BACK, z), s.at(m, BACK, z)];
        if (z === lo) ring.reverse();
        g.panel(f, ring[0], ring[1], ring[2], ring[3], steel, MAT_STEEL);
      }
      for (const u of [s.left ? null : p, s.right ? null : q]) if (u !== null) {
        const ring = [s.at(u, BACK, lo), s.at(u, BACK + 0.95, lo), s.at(u, BACK + 0.95, hi), s.at(u, BACK, hi)];
        if (u) ring.reverse();
        g.panel(f, ring[0], ring[1], ring[2], ring[3], steel, MAT_STEEL);
      }
    }
    s.rect(...edge(0.62), BACK + 0.62, SILL - 0.38, SILL - 0.3, glow, MAT_EMISSIVE);
    // At the street, dimpled steel between openings of dark glass.
    const bay = s.long / Math.round(s.long / 6.2);
    for (let u = 0, k = 0; u < s.long - 1; u += bay, k++) {
      const solid = s === market && k > 2 && k < 6 ? 0 : 1.9;
      if (solid) dimples(s, u || edge(0.32)[0], u + solid, u || !s.left ? 3 : 2);
      s.rect(u + solid, u + bay, BACK, 0.35, SILL - 0.3, dark, MAT_STEEL);
      s.rect(u + solid, u + bay, BACK + 0.05, -0.5, 0.35, shade, MAT_STONE);
      for (let m = 1; m < 3; m++) {
        const x = u + solid + ((bay - solid) * m) / 3;
        if (s.right && x > s.long - 1.5) continue;
        s.fin(x - 0.09, x + 0.09, BACK, BACK + 0.17, 0.35, SILL - 0.3, steel, MAT_STEEL);
      }
    }
  }
  dimples(market, market.long - 1.3, market.long + BACK + 0.32, 1);
  // The doors, and behind them the long screen: sound drawn as bars of light.
  const wide = 18.3, from = 14.6;
  for (let i = 0; i < 61; i++) {
    const u = from + (i * wide) / 61, t = i / 61, h = 0.18 + 0.85 * Math.abs(Math.sin(i * 0.37) * Math.sin(i * 0.113 + 0.6)) ** 0.8;
    market.rect(u + 0.04, u + wide / 61 - 0.04, BACK + 0.37, 2.35 - h, 2.35 + h, [0.25 + 0.6 * t, 0.62 - 0.35 * t, 0.95 - 0.2 * t], MAT_EMISSIVE);
  }
  market.block(from - 0.6, from + wide + 0.6, BACK + 1.1, BACK + 2.4, SILL - 0.3, SILL - 0.02, steel, MAT_STEEL);

  function dimples(s: Side, u0: number, u1: number, ends: number) {
    const lo = -0.5, cols = 5, rows = 11, w = (u1 - u0) / cols, h = (SILL - 0.3 - lo) / rows;
    const p = (u: number, v: number, z: number) => s.at(u, BACK + v, z);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const [a, b, c, d] = [u0 + i * w, u0 + (i + 1) * w, lo + j * h, lo + (j + 1) * h], mid = p((a + b) / 2, 0.2, (c + d) / 2);
      const ring = [p(a, 0.32, c), p(b, 0.32, c), p(b, 0.32, d), p(a, 0.32, d)];
      ring.forEach((q, k) => g.tri(f, q, ring[(k + 1) % 4], mid, steel, MAT_STEEL));
    }
    for (const [u, side] of [[u0, 0], [u1, 1]]) if (ends & (side + 1)) {
      const e = [p(u, 0, lo), p(u, 0.32, lo), p(u, 0.32, SILL - 0.3), p(u, 0, SILL - 0.3)];
      if (side) e.reverse();
      g.panel(f, e[0], e[1], e[2], e[3], shade, MAT_STEEL);
    }
  }
}
