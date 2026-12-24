import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_FOLIAGE } from "./materials";

// Trunks start below the ground, so a tree on a slope never floats.
export function tree(g: GeoBuilder, f: LocalFrame, [x, y]: Point, i: number, size = 1, ground = 0, root = 4) {
  const noise = (k: number) => Math.abs(Math.sin(i * 12.9898 + x + k * 78.233) * 43758.5453) % 1;
  const n = noise(0);
  const r = (2.9 + 1.7 * n) * size;
  const h = (6.4 + 3.8 * noise(1)) * size;
  const leaf: RGB = [0.14 + 0.05 * n, 0.24 + 0.06 * noise(2), 0.13 + 0.02 * noise(1)];
  g.cylinder(f, x, y, 0.34, 0.34, ground - root, 0.24, 0.24, ground + h * 0.45, 6, [0.24, 0.20, 0.16]);
  // Smooth-normal organic crown: rings gently lobe outward with interpolated
  // hemispherical normals so foliage shades softly instead of sharp facets.
  const rings = [[0.28, 0.25], [0.76, 0.35], [1.0, 0.54], [0.92, 0.74], [0.58, 0.92], [0, 1.0]];
  const sides = 10;
  const cz = ground + h * 0.58;
  const at = (ring: number, k: number): [Vec3, Vec3] => {
    const [wide, high] = rings[ring];
    const idx = k % sides;
    const a = ((idx + ring * 0.5) / sides) * Math.PI * 2;
    const lobe = 1 + 0.14 * Math.sin(a * 3 + i * 2.1) + 0.08 * Math.cos(a * 2 - ring * 1.3);
    const bump = (0.88 + 0.22 * noise(3 + ring * sides + idx)) * lobe;
    const px = x + Math.cos(a) * r * wide * bump;
    const py = y + Math.sin(a) * r * wide * bump;
    const pz = ground + h * (high + (wide ? 0.04 * (bump - 1) : 0));
    const nx = (px - x) / Math.max(0.5, r);
    const ny = (py - y) / Math.max(0.5, r);
    const nz = Math.max(-0.25, (pz - cz) / Math.max(0.5, h * 0.38)) + 0.22;
    return [[px, py, pz], [nx, ny, nz]];
  };
  for (let ring = 0; ring < rings.length - 1; ring++)
    for (let k = 0; k < sides; k++) {
      const [a, na] = at(ring, k);
      const [b, nb] = at(ring, k + 1);
      const [c, nc] = at(ring + 1, k + 1);
      const [d, nd] = at(ring + 1, k);
      g.smoothPanel(f, a, b, c, d, na, nb, nc, nd, leaf, MAT_FOLIAGE);
    }
}

export function palm(g: GeoBuilder, f: LocalFrame, [x, y]: Point, i: number, ground = 0, size = 1) {
  const h = ground + (9 + 3 * Math.abs(Math.sin(i * 3.7))) * size;
  const frond: RGB = [0.23, 0.32, 0.17];
  g.cylinder(f, x, y, 0.5 * size, 0.5 * size, ground - 4 * size, 0.34 * size, 0.34 * size, h, 7, [0.36, 0.31, 0.25]);
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2 + i;
    const at = (d: number, side: number, z: number): [number, number, number] =>
      [x + (d * Math.cos(a) - side * Math.sin(a)) * size, y + (d * Math.sin(a) + side * Math.cos(a)) * size, h + (z - h) * size];
    g.panel(f, at(0, -0.2, h), at(0, 0.2, h), at(1.8, 0.55, h + 0.9), at(1.8, -0.55, h + 0.9), frond, MAT_FOLIAGE);
    g.panel(f, at(1.8, -0.55, h + 0.9), at(1.8, 0.55, h + 0.9), at(3.7, 0.12, h - 0.9), at(3.7, -0.12, h - 0.9), frond, MAT_FOLIAGE);
  }
}

/** A coast redwood: one straight trunk, narrow, its boughs hanging in tiers. */
export function redwood(g: GeoBuilder, f: LocalFrame, [x, y]: Point, i: number, size = 1, ground = 0) {
  const noise = (k: number) => Math.abs(Math.sin(i * 12.9898 + k * 78.233 + x) * 43758.5453) % 1;
  const high = (27 + 7 * noise(0)) * size, bare = (3.2 + 3 * noise(1)) * size;
  const wide = (2.5 + 0.7 * noise(2)) * size, sides = size > 0.5 ? 7 : 6, tiers = size > 0.5 ? 9 : 6;
  const leaf: RGB = [0.105 + 0.035 * noise(3), 0.205 + 0.045 * noise(4), 0.12];
  g.cylinder(f, x, y, 0.55 * size, 0.55 * size, ground - 0.4, 0.12 * size, 0.12 * size, ground + high * 0.93, 7, [0.33, 0.2, 0.14]);
  const face = (a: Vec3, b: Vec3, c: Vec3, color: RGB) =>
    g.tri(f, a, b, c, color, MAT_FOLIAGE);
  for (let t = 0; t < tiers; t++) {
    const u = t / tiers, low = bare + (high - bare) * u, rise = ((high - bare) / tiers) * 2.05;
    // Fullest a third of the way up, tapering to a point.
    const reach = wide * (u < 0.3 ? 0.72 + 0.9 * u : 1.41 * (1 - u) + 0.02) + 0.25 * size;
    const top: [number, number, number] = [x, y, ground + Math.min(high, low + rise)];
    const hub: [number, number, number] = [x, y, ground + low + rise * 0.3];
    const spin = noise(5 + t) * 6;
    const rim = (k: number): [number, number, number] => {
      const n = noise(20 + t * sides + (k % sides)), a = spin + (k / sides) * Math.PI * 2;
      const out = reach * (0.7 + 0.45 * n);
      return [x + Math.cos(a) * out, y + Math.sin(a) * out, ground + low + (0.5 - n) * 1.3 * size];
    };
    for (let k = 0; k < sides; k++) {
      const a = rim(k), b = rim(k + 1);
      face(a, b, top, leaf);
      // The dark underside, so nobody looks up into an empty cone.
      face(b, a, hub, [leaf[0] * 0.6, leaf[1] * 0.6, leaf[2] * 0.6]);
    }
  }
}

/** Low planting along a bed, some of it leaning out over the edge. */
export function row(g: GeoBuilder, f: LocalFrame, a: number, b: number, y: number, z: number, seed: number, size: number) {
  const noise = (k: number) => Math.abs(Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453) % 1;
  const count = Math.max(1, Math.round(Math.abs(b - a) / 0.95)), sides = 6;
  for (let i = 0; i < count; i++) {
    const x = a + ((b - a) * (i + 0.5)) / count, r = size * (0.75 + 0.6 * noise(i)), h = size * (0.7 + 1.1 * noise(i + 50));
    const leaf: RGB = [0.13 + 0.1 * noise(i + 9), 0.24 + 0.08 * noise(i + 17), 0.11 + 0.05 * noise(i + 23)];
    const rings: [number, number][] = [[0.7, -0.1], [1, 0.35], [0.6, 0.85], [0, 1]];
    const spot = (n: number, k: number): Vec3 => {
      const [wide, high] = rings[n], t = ((k + n / 2) / sides) * 2 * Math.PI, bump = r * wide * (0.8 + 0.4 * noise(i * 7 + n * sides + (k % sides)));
      return [x + Math.cos(t) * bump, y + Math.sin(t) * bump, z + h * high];
    };
    for (let n = 0; n < 3; n++) for (let k = 0; k < sides; k++)
      g.panel(f, spot(n, k), spot(n, k + 1), spot(n + 1, k + 1), spot(n + 1, k), leaf, MAT_FOLIAGE);
  }
}
