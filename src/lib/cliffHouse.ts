import type { Point } from "./catalog";
import { drape, rolling } from "./drape";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, facade, grow, noise, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_WATER } from "./materials";

/**
 * Lands End: the Cliff House, the Camera Obscura on its terrace, and what is
 * left of Sutro Baths. Known: the Cliff House in the neoclassical dress of
 * 1909, restored in 2004 with a two-storey wing of glass towards the baths;
 * the baths of 1896, burned to their concrete foundations in 1966; every
 * outline (OpenStreetMap) and the ground under them. Guessed: the heights
 * (OpenStreetMap has 7 and 6 m), the windows and how high each wall stands.
 */
export const cliffHouse: typeof LANDMARK_BUILDERS = [["Cliff House", house], ["Camera Obscura", camera], ["Sutro Baths ruins", baths]];

const O: [number, number, number] = [-122.5139, 37.7785, 0];
const white: RGB = [0.56, 0.55, 0.515];
const trim = shade(white, 1.1);
const steel: RGB = [0.24, 0.25, 0.26];
const roof: RGB = [0.2, 0.2, 0.2];
const concrete: RGB = [0.33, 0.315, 0.285];
const pane = { glass: [0.09, 0.115, 0.14] as RGB, lamp: [0.88, 0.65, 0.4] as RGB };

function house(g: GeoBuilder) {
  // Heights are above the pavement of Point Lobos Avenue; `street` is there.
  const f = g.frame(...O), street = 2.7;
  const old: Point[] = [[-24.8, -3], [-21.7, -17.4], [-19.1, -23.8], [-13.1, -21], [-10.7, -26.1], [0.5, -21], [3.5, -27.6], [15.5, -22], [12.5, -15.5], [9.3, -16.9], [-1.9, 7.4], [-6.2, 5.4], [-24.4, 5.4]];
  const wing: Point[] = [[-24.2, 6.1], [-6.5, 6.1], [-9.4, 12.3], [-7.5, 23.8], [-9.9, 31.7], [-13.1, 35.8], [-19.4, 40.3], [-19.3, 24.1], [-29.2, 19.5]];
  // The old house: a storey on the cliff, one on the street, and a parapet.
  g.prism(f, grow(old, -0.1), -14, street - 5.5, shade(concrete, 0.95), MAT_STONE, white, MAT_STONE);
  facade(g, f, old, [street - 5.5, street - 0.1], 3.4, 1, { ...pane, color: white, wide: 0.6, tall: 0.6, deep: 0.45, lit: 0.45 });
  facade(g, f, old, [street - 0.1, street + 4.4], 3.4, 1, { ...pane, color: white, wide: 0.62, tall: 0.66, deep: 0.45, lit: 0.6 });
  band(g, f, old, 0.25, street - 0.5, street - 0.15, trim);
  band(g, f, old, 0.3, street + 4.4, street + 4.8, trim);
  band(g, f, old, 0.75, street + 4.8, street + 5.25, shade(trim, 1.04));
  parapet(g, f, old, street + 5.25, street + 6.5);
  g.deck(f, grow(old, -0.6), street + 5.45, roof, MAT_STONE);
  old.forEach((a, i) => {
    const { wall, span } = along(g, f, a, old[(i + 1) % old.length]), n = Math.round(span / 3.4);
    if (span > 11) for (let k = 1; k < n; k++) bar(g, wall, [(k * span) / n - 0.38, (k * span) / n + 0.38], [street + 0.1, street + 4.4], 0.19, trim);
  });
  g.box(f, -10, -8, 7, 4.5, street + 5.3, street + 7.6, shade(white, 0.7), MAT_STEEL);
  // The Sutro Wing: two storeys of glass between slim posts under a flat roof.
  g.prism(f, grow(wing, -0.1), -16, street - 6.6, shade(concrete, 0.95), MAT_STONE, white, MAT_STONE);
  wing.forEach((a, i) => {
    const { wall, span } = along(g, f, a, wing[(i + 1) % wing.length]), n = Math.max(1, Math.round(span / 2.4));
    if (!i) return;
    for (const [z0, z1] of [[street - 6.4, street - 1.2], [street - 0.7, street + 4.6]]) for (let k = 0; k < n; k++) {
      const [l, r] = [(k * span) / n, ((k + 1) * span) / n], v = noise(k + i * 5, z0);
      const lit = v < 0.62;
      g.panel(wall, [l, 0, z0], [r, 0, z0], [r, 0, z1], [l, 0, z1], lit ? shade(pane.lamp, 0.4 + 0.45 * v) : pane.glass, lit ? MAT_EMISSIVE : MAT_STONE);
      bar(g, wall, [l + 0.02, l + 0.2], [z0, z1], 0.3, steel, MAT_STEEL);
      g.panel(wall, [l, -0.18, z0 + 2.6], [r, -0.18, z0 + 2.6], [r, -0.18, z0 + 2.74], [l, -0.18, z0 + 2.74], steel, MAT_STEEL);
    }
  });
  band(g, f, wing, 0.35, street - 6.8, street - 6.4, trim);
  band(g, f, wing, 0.35, street - 1.2, street - 0.7, trim);
  g.prism(f, grow(wing, 1.3), street + 4.6, street + 5, trim, MAT_STONE, roof, MAT_STONE);
}

function parapet(g: GeoBuilder, f: LocalFrame, ring: Point[], z: number, top: number) {
  const back = grow(ring, -0.35);
  ring.forEach((a, i) => {
    const k = (i + 1) % ring.length, [b, c, d] = [ring[k], back[k], back[i]];
    g.panel(f, [...a, z], [...b, z], [...b, top], [...a, top], white, MAT_STONE);
    g.panel(f, [...d, z], [...c, z], [...c, top], [...d, top], shade(white, 0.75), MAT_STONE);
    g.panel(f, [...a, top], [...b, top], [...c, top], [...d, top], trim, MAT_STONE);
  });
}

/** The Camera Obscura, shaped like the thing it is, on the terrace below. */
function camera(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(...O), -29.2, -26.7), 20), box: Point[] = [[-3.1, -2.9], [3.1, -2.9], [3.1, 2.9], [-3.1, 2.9]];
  g.prism(f, grow(box, 0.6), -3, 0.3, concrete, MAT_STONE, shade(concrete, 0.9), MAT_STONE);
  facade(g, f, box, [0.3, 3.4], 6, 1, { ...pane, color: [0.5, 0.46, 0.37], wide: 0.3, tall: 0.7, deep: 0.25, lit: 0.6 });
  band(g, f, box, 0.25, 3.4, 3.75, [0.27, 0.16, 0.13]);
  // The lens turns at the top of a stepped cone.
  g.cylinder(f, 0, 0, 2.4, 2.4, 3.7, 2.1, 2.1, 4.3, 20, [0.5, 0.46, 0.37], MAT_STONE, roof, MAT_STONE);
  g.cylinder(f, 0, 0, 1.1, 1.1, 4.3, 0.8, 0.8, 5.3, 16, [0.27, 0.16, 0.13], MAT_STONE, roof, MAT_STONE);
  g.cylinder(f, 0, 0, 0.45, 0.45, 5.3, 0.4, 0.4, 6, 12, steel, MAT_STEEL, steel, MAT_STEEL);
}

// Ground at the baths in tenths of a metre, every eight metres.
const ground: number[][] = [
  [14, 18, 30, 68, 80, 104, 132, 135, 142, 143, 154, 168],
  [13, 18, 43, 78, 77, 83, 89, 91, 95, 103, 120, 139],
  [10, 21, 48, 65, 67, 65, 67, 68, 71, 81, 94, 102],
  [9, 12, 25, 47, 53, 53, 54, 55, 58, 65, 77, 89],
  [8, 9, 14, 46, 51, 51, 51, 51, 55, 59, 66, 87],
  [7, 8, 15, 45, 50, 50, 50, 50, 55, 60, 65, 82],
  [5, 6, 13, 44, 49, 49, 50, 50, 52, 58, 66, 82],
  [5, 5, 11, 44, 50, 50, 51, 50, 50, 56, 61, 81],
  [4, 5, 20, 46, 50, 51, 51, 50, 50, 51, 57, 78],
  [4, 5, 28, 49, 51, 51, 51, 50, 50, 50, 54, 72],
  [2, 5, 23, 45, 50, 52, 51, 50, 50, 51, 55, 73],
  [2, 6, 20, 40, 54, 56, 54, 51, 51, 51, 57, 78],
  [1, 5, 18, 39, 53, 56, 53, 50, 51, 53, 60, 84],
  [0, 5, 15, 34, 43, 45, 45, 51, 55, 57, 62, 95],
  [0, 4, 14, 30, 38, 36, 42, 55, 60, 60, 66, 99],
  [0, 5, 16, 34, 38, 39, 49, 58, 61, 70, 77, 107],
  [2, 6, 26, 36, 40, 47, 56, 60, 76, 86, 97, 121],
  [12, 16, 24, 35, 46, 60, 70, 80, 90, 97, 110, 139],
];
const pools: Point[][] = [
  [[-12.7, 197.6], [-11.7, 134.6], [13.4, 141.9], [15.1, 145.2], [12.9, 150.4], [14.6, 155.4], [16.5, 157.7], [21.6, 159.1], [26, 163.8], [29.9, 165.5], [34.5, 176.5], [34.8, 182.8], [33.6, 186.5], [31.3, 188], [8, 197.7]],
  [[-5, 210.3], [9.2, 209.4], [7.1, 217.7], [6.4, 228.3], [-4.7, 228.5], [-14.7, 234.4], [-18.1, 227.8], [-17.6, 219.5], [-12.8, 213.2]],
];
// Walls that still stand: from, to, height, thickness.
const walls: [Point, Point, number, number][] = [
  [[-12.6, 134], [-13.6, 206.8], 1.1, 0.9], [[-12, 198.4], [1.5, 198.7], 0.8, 0.7], [[-12.2, 206.6], [6, 205.8], 0.9, 0.8], [[9.2, 206.8], [18.2, 207], 1.2, 0.7],
  [[-11.6, 134], [13.6, 141.2], 1.3, 0.8], [[-2.6, 139], [-3, 197], 0.5, 0.5], [[5.5, 141.2], [5.2, 196.6], 0.5, 0.5], [[-12, 160], [4.8, 160.3], 0.5, 0.45], [[-12, 178], [4.8, 178.2], 0.5, 0.45],
  [[-21.4, 141], [-22, 170], 2.2, 1.6], [[-22, 170], [-23.8, 208], 2, 1.6], [[-23.8, 208], [-26, 233], 1.6, 1.5],
  [[12.1, 221.6], [18.1, 207.8], 3.4, 0.6], [[18.8, 208], [25.6, 207.9], 2.6, 0.6], [[25.6, 207.9], [19.5, 221.8], 3.8, 0.6], [[19.5, 221.8], [12.8, 221.7], 1.6, 0.6],
];

const MEAN = 5.3;

function baths(g: GeoBuilder) {
  const f = g.frame(...O), roll = rolling(-40, 104, 8, ground), at = (x: number, y: number) => roll(x, y) / 10 - MEAN;
  for (const pool of pools) drape(g, f, pool, (x, y) => Math.max(5.3 - MEAN, at(x, y) + 0.15), [0.1, 0.15, 0.155], 6.5, MAT_WATER);
  walls.forEach(([a, b, high, thick], w) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(long / 3.2)), [u, v] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    const top = (k: number) => high * (0.62 + 0.5 * noise(k, w + 2));
    const p = (k: number, side: number, up: number | null): Vec3 => {
      const [x, y] = [a[0] + (u * long * k) / n, a[1] + (v * long * k) / n];
      return [x - v * side * thick * 0.5, y + u * side * thick * 0.5, at(x, y) + (up ?? -1.5)];
    };
    for (let k = 0; k < n; k++) {
      const tone = shade(concrete, 0.8 + 0.35 * noise(k, w)), [s, t] = [top(k), top(k + 1)];
      for (const side of [-1, 1]) g.panel(f, p(k, side, null), p(k + 1, side, null), p(k + 1, side, t), p(k, side, s), tone, MAT_STONE);
      g.panel(f, p(k, -1, s), p(k + 1, -1, t), p(k + 1, 1, t), p(k, 1, s), shade(tone, 1.12), MAT_STONE);
    }
    for (const k of [0, n]) g.panel(f, p(k, -1, null), p(k, 1, null), p(k, 1, top(k)), p(k, -1, top(k)), concrete, MAT_STONE);
  });
}
