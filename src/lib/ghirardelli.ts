import type { Point } from "./catalog";
import { ghirardelliCourts } from "./ghirardelliCourts";
import { hut, parapet, skylight } from "./groundwork";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { along, band, facade, grow, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE, MAT_TERRACOTTA, MAT_WATER } from "./materials";

/**
 * Ghirardelli Square: the brick chocolate works of 1893 to 1916 and the older
 * woolen mill, turned into shops in 1964. Known: which building is which, their
 * outlines and floors (OpenStreetMap), heights (the city's survey), the clock
 * tower of 1916 after the Château de Blois, and the lit sign with letters of 15
 * feet over the Cocoa Building, turned to face the water. Guessed: windows,
 * mouldings, the tower's height, the length of the sign, the lettering, the
 * skylights and huts on the roofs.
 */
export const ghirardelli: typeof LANDMARK_BUILDERS = [["Ghirardelli Square", square], ...ghirardelliCourts];

const brick: RGB = [0.39, 0.265, 0.215];
const trim: RGB = [0.56, 0.52, 0.45];
const gravel: RGB = [0.3, 0.285, 0.27];
const slate: RGB = [0.26, 0.26, 0.27];
/** Metres above the sea of the ground the model stands on. */
const SEA = 19;

function square(g: GeoBuilder) {
  const f = g.frame(-122.4225, 37.8058, 9);
  const house = (ring: Point[], low: number, top: number, rows: number, arch = false, color = brick) => {
    const wall = grow(ring, 0.5);
    facade(g, f, wall, [low - SEA, top - SEA], 4.1, rows, { color, mat: MAT_TERRACOTTA, arch, wide: 0.44, tall: 0.58, lit: 0.34, deep: 0.35 });
    band(g, f, wall, 0.45, top - SEA, top - SEA + 0.6, trim);
    g.deck(f, grow(wall, 0.05), top - SEA + 0.76, gravel, MAT_STONE);
    parapet(g, f, grow(wall, 0.1), top - SEA + 0.6, 1, shade(color, 1.05));
    return wall;
  };
  // Chocolate and Cocoa Buildings, five floors along North Point Street.
  house([[-100.5, -28.6], [-41, -28.6], [-41, -6.1], [-54.4, -6.1], [-54.4, -3.4], [-58.3, -3.4], [-58.3, -1.9], [-79.2, -1.9], [-79.2, 1.9], [-83.2, 1.9], [-83.2, 6.8], [-100.5, 6.8]], 13.4, 39.6, 7);
  // Mustard and Clock Tower Buildings, up to Larkin Street.
  house([[-39.7, -27.6], [13.37, -27.6], [13.37, -20.08], [21, -20.08], [21, -2], [4, -2], [4, -10.4], [-39.7, -10.4]], 16, 29.6, 3, true);
  // Wurster and Carousel Buildings and the Apartment House, low towards the bay.
  house([[-57, 37.2], [-50.9, 36.4], [-49.3, 36.4], [-49.3, 18.4], [-12.5, 18.4], [-12.5, 32.3], [6.8, 32.3], [6.8, 9.4], [25.8, 9.4], [25.8, 51], [8.7, 51], [8.7, 57.2], [-38, 57.2], [-38, 55.2], [-57, 55.2]], 7.5, 22.4, 4, true, shade(brick, 0.92));
  // The Power House and the mill of the 1860s, askew to the street grid.
  house([[-100.3, 40.3], [-72.2, 40.3], [-72.2, 47], [-63.5, 47], [-63.5, 55.2], [-100.3, 55.2]], 7, 23.8, 3, true);
  const mill = house([[-101.2, 23], [-58.9, 12.4], [-54.9, 28.2], [-96.9, 38.6]], 8, 24.2, 3, true, shade(brick, 1.1));
  const [p, q, r, s] = mill, half = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [m, n] = [half(p, s), half(q, r)], z = 25.8 - SEA;
  g.panel(f, [...p, z], [...q, z], [...n, z + 4.4], [...m, z + 4.4], slate, MAT_STONE);
  g.panel(f, [...s, z], [...r, z], [...n, z + 4.4], [...m, z + 4.4], shade(slate, 1.12), MAT_STONE);
  g.tri(f, [...p, z], [...s, z], [...m, z + 4.4], brick, MAT_TERRACOTTA);
  g.tri(f, [...q, z], [...r, z], [...n, z + 4.4], brick, MAT_TERRACOTTA);

  roofs(g, f);
  clockTower(g, f);
  sign(g, f);
  // The round fountain in the lower plaza, with its bronze in the middle.
  g.cylinder(f, -0.7, 16.9, 2.8, 2.8, -4, 2.8, 2.8, -0.4, 20, shade(trim, 0.7), MAT_STONE, [0.16, 0.24, 0.27], MAT_WATER);
  g.dome(f, -0.7, 16.9, 0.9, 0.9, -0.4, 1.1, 3, 10, [0.22, 0.26, 0.21], MAT_STEEL);
}

/** Skylights over the old factory floors, huts for lifts and stairs, and the flag. */
function roofs(g: GeoBuilder, f: LocalFrame) {
  const on = (top: number) => top - SEA + 0.76, metal: RGB = [0.36, 0.36, 0.35];
  for (const [x, y, long, wide, top, lit] of [[-30, -19, 11, 3, 29.6, 1], [-14, -19, 11, 3, 29.6, 0], [2, -19, 9, 3, 29.6, 1], [-54, -20.5, 9, 3, 39.6, 0], [-68, -20.5, 9, 3, 39.6, 1], [-46, 46.5, 9, 3, 22.4, 1], [-22, 46.5, 11, 3, 22.4, 0], [-6, 46.5, 9, 3, 22.4, 1], [-31, 27, 14, 3.4, 22.4, 1], [16.4, 18, 8, 3, 22.4, 0], [-86, 47.7, 13, 3.4, 23.8, 1]])
    skylight(g, f, x, y, long, wide, on(top), !!lit);
  for (const [x, y, wide, deep, high, top] of [[-90, -21, 6, 5, 3.4, 39.6], [-94, -4, 4, 4, 2.6, 39.6], [-78, -21.5, 3.4, 3, 2, 39.6], [11, -11, 4, 3.4, 2.8, 29.6], [-37, -16, 3, 3, 2, 29.6], [-34, 44, 4.4, 4, 3, 22.4], [16, 30, 4, 5, 2.8, 22.4], [-70, 51, 3.4, 3.4, 2.4, 23.8]])
    hut(g, f, x, y, wide, deep, on(top), high, shade(brick, 0.95));
  for (let i = 0; i < 9; i++) {
    const [x, y, top] = [[-96, -14, 39.6], [-64, -14.6, 39.6], [-48, -13.6, 39.6], [-24, -14, 29.6], [8, -16, 29.6], [-52, 41, 22.4], [-14, 52, 22.4], [12, 47, 22.4], [-94, 52, 23.8]][i];
    g.box(f, x, y, 1.9, 1.5, on(top) - 0.1, on(top) + 1.2, metal, MAT_STONE);
    g.cylinder(f, x + 1.9, y, 0.35, 0.35, on(top) - 0.1, 0.35, 0.35, on(top) + 0.9, 8, metal, MAT_STONE);
  }
  // The flag is on the map, over the Carousel Building.
  const z = on(22.4);
  g.cylinder(f, 21.1, 41.3, 0.14, 0.14, z - 0.1, 0.13, 0.13, z + 9, 6, [0.6, 0.6, 0.58], MAT_STEEL);
  for (let i = 0; i < 6; i++) g.panel(f, [21.25, 41.3, z + 7.1 + i * 0.3], [23.9, 41.7, z + 7 + i * 0.3], [23.9, 41.7, z + 7.3 + i * 0.3], [21.25, 41.3, z + 7.4 + i * 0.3], i % 2 ? [0.62, 0.6, 0.56] : [0.5, 0.1, 0.1], MAT_STONE);
  g.panel(f, [21.25, 41.13, z + 8], [22.4, 41.3, z + 7.95], [22.4, 41.3, z + 8.85], [21.25, 41.13, z + 8.9], [0.1, 0.14, 0.3], MAT_STONE);
}

function clockTower(g: GeoBuilder, f: LocalFrame) {
  const ring = grow([[15.2, -28.4], [21.6, -28.4], [21.6, -21.9], [15.2, -21.9]], 1.05), at = (z: number) => z - SEA;
  const style = { color: brick, mat: MAT_TERRACOTTA, wide: 0.42, deep: 0.35, lit: 0.4 };
  facade(g, f, ring, [at(17), at(31.6)], 3.9, 3, { ...style, tall: 0.6, arch: true });
  band(g, f, ring, 0.4, at(31.6), at(32.3), trim);
  facade(g, f, ring, [at(32.3), at(36.8)], 2.6, 1, { ...style, tall: 0.68, arch: true });
  band(g, f, ring, 0.4, at(36.8), at(37.5), trim);
  // Four clock faces, then the crown.
  const face = grow(ring, -0.15);
  g.prism(f, face, at(37.5), at(42.4), brick, MAT_TERRACOTTA, brick, MAT_TERRACOTTA);
  face.forEach((a, i) => {
    const { wall, span } = along(g, f, a, face[(i + 1) % 4]), c = span / 2, z = at(39.95);
    for (const [r, y, color, mat] of [[2.05, 0.18, trim, MAT_STONE], [1.75, 0.36, [0.86, 0.78, 0.62], MAT_EMISSIVE]] as [number, number, RGB, number][])
      for (let k = 0; k < 20; k++) {
        const [t, u] = [(k / 20) * Math.PI * 2, ((k + 1) / 20) * Math.PI * 2];
        g.tri(wall, [c, -y, z], [c + r * Math.cos(t), -y, z + r * Math.sin(t)], [c + r * Math.cos(u), -y, z + r * Math.sin(u)], color, mat);
      }
    // Ten past ten, as on every clock in a shop window.
    for (const [turn, long] of [[150, 0.95], [30, 1.4]]) {
      const t = (turn * Math.PI) / 180, [dx, dz] = [Math.cos(t), Math.sin(t)];
      g.panel(wall, [c - dz * 0.09, -0.53, z + dx * 0.09], [c + dz * 0.09, -0.53, z - dx * 0.09], [c + dx * long, -0.53, z + dz * long], [c + dx * long, -0.53, z + dz * long], [0.1, 0.1, 0.1], MAT_STEEL);
    }
  });
  // Stone blocks up the corners.
  ring.slice(0, 3).forEach(([x, y]) => {
    for (let k = 0; k < 9; k++) {
      const w = k % 2 ? 0.6 : 0.8, by = 0.4 - w / 2;
      g.box(f, x + Math.sign(x - 18.4) * by, y + Math.sign(y + 25.15) * by, w, w, at(17.6 + k * 1.5), at(18.4 + k * 1.5), trim, MAT_STONE);
    }
  });
  band(g, f, ring, 0.6, at(42.4), at(43.2), trim);
  band(g, f, ring, 0.1, at(43.2), at(44.2), brick, MAT_TERRACOTTA);
  for (const [x, y] of grow(ring, -0.6)) {
    g.box(f, x, y, 1.3, 1.3, at(44.2), at(45.6), trim, MAT_STONE);
    g.frustum(f, x, y, 1.3, 1.3, at(45.6), 0.1, 0.1, at(47), trim, MAT_STONE);
  }
  const [x, y] = [18.4, -25.15], high: Point[] = [[16.7, -26.9], [20.1, -26.9], [20.1, -23.4], [16.7, -23.4]];
  high.forEach((a, i) => {
    const { wall, span } = along(g, f, a, high[(i + 1) % 4]);
    openings(g, wall, [0, span], [at(44.2), at(47)], { columns: 2, rows: 1, color: trim, wide: 0.6, tall: 0.8, deep: 0.17, arch: true, lit: 1 });
  });
  g.frustum(f, x, y, 4.6, 4.7, at(47), 0.3, 0.3, at(51.4), slate, MAT_STONE);
  g.cylinder(f, x, y, 0.035, 0.035, at(51.2), 0.03, 0.03, at(56), 6, [0.6, 0.6, 0.6], MAT_STEEL);
}

/** The strokes of each letter in a box of one by one. */
const LETTERS: Record<string, [number, number, number, number][]> = {
  G: [[1, 0.86, 0.75, 1], [0.75, 1, 0.25, 1], [0.25, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.25, 0], [0.25, 0, 0.75, 0], [0.75, 0, 1, 0.2], [1, 0.2, 1, 0.46], [1, 0.46, 0.55, 0.46]],
  H: [[0, 0, 0, 1], [1, 0, 1, 1], [0.08, 0.5, 0.92, 0.5]],
  I: [[0.5, 0, 0.5, 1]],
  R: [[0, 0, 0, 1], [0, 1, 0.75, 1], [0.75, 1, 1, 0.84], [1, 0.84, 1, 0.64], [1, 0.64, 0.75, 0.48], [0.75, 0.48, 0.08, 0.48], [0.62, 0.4, 1, 0]],
  A: [[0, 0, 0.5, 1], [0.56, 0.92, 1, 0], [0.27, 0.36, 0.73, 0.36]],
  D: [[0, 0, 0, 1], [0, 1, 0.65, 1], [0.65, 1, 1, 0.75], [1, 0.75, 1, 0.25], [1, 0.25, 0.65, 0], [0.65, 0, 0, 0]],
  E: [[0, 0, 0, 1], [0, 1, 1, 1], [0.08, 0.52, 0.8, 0.52], [0, 0, 1, 0]],
  L: [[0, 1, 0, 0], [0, 0, 1, 0]],
};

function sign(g: GeoBuilder, f: LocalFrame) {
  // Its own frame reads from left to right for somebody out on the water.
  const s = g.frame(...g.lngLatAt(f, -46, -9), 189), foot = 41 - SEA, base = foot + 2.4, tall = 4.57, long = 41;
  const steel: RGB = [0.25, 0.25, 0.26], bulb: RGB = [0.95, 0.82, 0.58];
  let x = 0;
  const word = "GHIRARDELLI", widths = [...word].map((c) => (c === "I" ? 0.9 : 2.75)), gap = (long - widths.reduce((a, b) => a + b, 0)) / (word.length - 1);
  [...word].forEach((c, i) => {
    const w = widths[i];
    for (const [x0, z0, x1, z1] of LETTERS[c]) {
      const [a, b] = [[x + x0 * w, base + z0 * tall], [x + x1 * w, base + z1 * tall]], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [nx, nz] = [((a[1] - b[1]) / length) * 0.18, ((b[0] - a[0]) / length) * 0.18];
      g.panel(s, [a[0] - nx, 0, a[1] - nz], [b[0] - nx, 0, b[1] - nz], [b[0] + nx, 0, b[1] + nz], [a[0] + nx, 0, a[1] + nz], bulb, MAT_EMISSIVE);
    }
    x += w + gap;
  });
  for (const z of [base - 0.75, base + tall / 2, base + tall + 0.6]) g.box(s, long / 2, 0.45, long + 1.4, 0.2, z, z + 0.2, steel, MAT_STEEL);
  for (let k = 0; k <= 10; k++) {
    const px = (long * k) / 10;
    g.strutLngLat([...g.lngLatAt(s, px, 0.75), foot - 1], [...g.lngLatAt(s, px, 0.75), base + tall + 0.8], 0.12, steel, MAT_STEEL);
    g.strutLngLat([...g.lngLatAt(s, px, 3.6), foot - 1], [...g.lngLatAt(s, px, 0.9), base + tall * 0.7], 0.12, steel, MAT_STEEL);
  }
}
