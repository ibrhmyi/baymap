import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_GLASS_MOD, MAT_STEEL, MAT_STONE } from "./materials";
import { palm, redwood, tree } from "./planting";

/**
 * The planting on the roof of the Salesforce Transit Center and the ways up to
 * it. Known: about 600 trees in thirteen gardens (TJPA), of which OpenStreetMap
 * places the Australian, Mediterranean and oak ones; Ned Kahn's Bus Fountain,
 * 247 jets along 305 m of the north path that rise as a bus passes below; the
 * glass gondola from Mission Square and the bridge from Salesforce Tower, both
 * where OpenStreetMap maps them. Guessed: where each plant stands, the order of
 * the other gardens, where the buses are, and the gondola's masts.
 */
export const salesforcePark: typeof LANDMARK_BUILDERS = [["Salesforce Park", build]];

const ROOF = 21.5;
/** The middle of the walk on either side, as the terminal's own model lays it. */
const path = (x: number) => 17 + 1.1 * Math.cos(x / 8.6) + 0.65 * Math.sin(x / 21);

function build(g: GeoBuilder) {
  const f = g.frame(-122.39687, 37.78912, 45);
  garden(g, f);
  fountain(g, f);
  gondola(g, f);

  // The west stairs and lift climb from the street to the end of the walk.
  g.box(f, -217.3, -0.4, 5.8, 15.2, -0.5, ROOF + 3.4, [0.5, 0.58, 0.64], MAT_GLASS_MOD, [0.8, 0.81, 0.82], MAT_STEEL);
  g.box(f, -217.3, -0.4, 6.4, 15.8, ROOF + 3.4, ROOF + 3.8, [0.82, 0.83, 0.84], MAT_STEEL);

  // From the tower's fifth floor straight onto the grass.
  g.box(f, 65.2, 28.3, 7.2, 7.4, ROOF - 0.9, ROOF + 0.12, [0.82, 0.83, 0.84], MAT_STEEL);
  g.box(f, 65.2, 28.3, 6.6, 7.2, ROOF + 0.12, ROOF + 3.3, [0.5, 0.58, 0.64], MAT_GLASS_MOD);
  g.box(f, 65.2, 28.3, 7.2, 7.4, ROOF + 3.3, ROOF + 3.65, [0.82, 0.83, 0.84], MAT_STEEL);
}

function garden(g: GeoBuilder, f: LocalFrame) {
  const noise = (k: number) => Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1;
  // Clear of the lawns, the domes, the pavilions, the plaza and the stage.
  const open = (x: number, y: number, r: number) => {
    const a = Math.abs(y);
    if ([-152, -41, 169].some((c) => Math.hypot((x - c) / (23 + r), y / (10 + r)) < 1)) return false;
    if ([-84, 141].some((c) => Math.hypot((x - c) / (11.5 + r), y / (7.5 + r)) < 1)) return false;
    if ([-120, -28, 105].some((c) => Math.abs(x - c) < 5.6 + r && a < 7.2 + r)) return false;
    if (x > 33 - r && x < 93 + r && a < 12.6 + r) return false;
    if (x > -11 - r && x < 65 + r && a < 4.2 + r) return false;
    if (x > 60 && x < 71 && y > 18) return false;
    if (x < -161 && Math.hypot(x + 172, y) < 13 + r) return false;
    return Math.abs(a - path(x)) > 1.9 + r;
  };
  const plant = (x: number, y: number, i: number, tall: boolean) => {
    const at: Point = [x, y];
    if (!tall) return i % 3 ? mound(g, f, x, y, i) : rosette(g, f, x, y, i);
    if (x < -92) redwood(g, f, at, i, 0.29 + 0.07 * noise(i), ROOF);
    else if (x < -58) bamboo(g, f, x, y, i);
    else if (x < -12) palm(g, f, at, i, ROOF, 0.62);
    else if (x < 46 && i % 2) rosette(g, f, x, y, i, 1.9);
    else if (x < 46) tree(g, f, at, i, 0.62, ROOF);
    else if (x < 112) tree(g, f, at, i, 0.46, ROOF);
    else if (x < 160) tree(g, f, at, i, 0.68, ROOF);
    else if (i % 3) rosette(g, f, x, y, i, 1.5);
    else redwood(g, f, at, i, 0.24, ROOF);
  };
  // The walk's western turn, as the terminal's model draws it.
  const bend = Array.from({ length: 13 }, (_, k): Point => {
    const y = path(-180) * Math.cos((k / 12) * Math.PI);
    return [-180 - 27 * Math.sin((k / 12) * Math.PI), y];
  });
  const roof = (x: number, y: number) => x > -178 || (x > -214.5 && bend.every((p) => Math.hypot(p[0] - x, p[1] - y) > 3.8));
  // Loose groves: each tree keeps its distance from those before it.
  const trees: [number, number, number][] = [];
  for (let i = 1; i < 5000; i++) {
    const x = -212 + 419 * noise(i), y = (noise(i + 9000) - 0.5) * 2 * (path(x) + 5.1), r = x < -60 ? 0.9 : 1.2;
    const thin = Math.sin(x * 0.11 + 2) * Math.cos(y * 0.2) > 0.72 && Math.abs(y) < 13;
    if (thin || !open(x, y, r) || !roof(x, y)) continue;
    const gap = 2.5 + r + 1.3 * noise(i + 400);
    if (trees.some(([u, v]) => Math.hypot(u - x, v - y) < gap)) continue;
    trees.push([x, y, i]);
    plant(x, y, i, true);
  }
  let i = 0;
  for (const side of [-1, 1])
    for (let x = -178; x < 208; x += 1.9) {
      i++;
      for (const [k, away] of [2.9, -3, -5.6, 4.6].entries()) {
        const u = x + 1.3 * (noise(i + k) - 0.5), y = side * (path(u) + away + 0.8 * noise(i + 90 + k));
        if (noise(i + 50 * k) > 0.3 && open(u, y, 0.6)) plant(u, y, i * 3 + k, false);
      }
    }
}

function mound(g: GeoBuilder, f: LocalFrame, x: number, y: number, i: number) {
  const n = Math.abs(Math.sin(i * 7.13 + x) * 9871.3) % 1;
  const color: RGB = n > 0.86 ? [0.42, 0.33, 0.36] : [0.17 + 0.13 * n, 0.29 + 0.07 * n, 0.13 + 0.06 * n];
  g.dome(f, x, y, 0.6 + 0.5 * n, 0.6 + 0.4 * (1 - n), ROOF - 0.05, 0.5 + 0.7 * n, 2, 6, color, MAT_FOLIAGE);
}

/** Agaves, aloes and grass trees: a burst of blades from one point. */
function rosette(g: GeoBuilder, f: LocalFrame, x: number, y: number, i: number, size = 0.9) {
  const color: RGB = i % 2 ? [0.34, 0.42, 0.33] : [0.27, 0.38, 0.22];
  const base = ROOF + (size > 1 ? 0.55 * size : 0.05);
  if (size > 1) g.cylinder(f, x, y, 0.22, 0.22, ROOF - 0.2, 0.18, 0.18, base + 0.1, 5, [0.2, 0.15, 0.11]);
  for (let ring = size > 1 ? 0 : 1; ring < 2; ring++)
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + i + ring * 0.45, c = Math.cos(a), s = Math.sin(a);
      const at = (out: number, side: number, up: number): [number, number, number] =>
        [x + (out * c - side * s) * size, y + (out * s + side * c) * size, base + up * size];
      const [reach, rise] = ring ? [size > 1 ? 0.5 : 0.7, size > 1 ? 1 : 0.7] : [0.95, 0.55];
      g.tri(f, at(0.05, -0.11, 0), at(0.05, 0.11, 0), at(reach, 0, rise), color, MAT_FOLIAGE);
    }
}

/** A clump of tall canes in the wetland garden. */
function bamboo(g: GeoBuilder, f: LocalFrame, x: number, y: number, i: number) {
  for (let k = 0; k < 3; k++) {
    const n = Math.abs(Math.sin(i * 5.7 + k * 78.233) * 43758.5453) % 1;
    const a = k * 2.094 + i, cx = x + Math.cos(a) * 0.75, cy = y + Math.sin(a) * 0.75, high = 5.4 + 3 * n;
    g.cylinder(f, cx, cy, 0.09, 0.09, ROOF - 0.2, 0.04, 0.04, ROOF + high * 0.55, 3, [0.42, 0.45, 0.2]);
    g.cylinder(f, cx, cy, 0.22, 0.22, ROOF + high * 0.24, 0.62, 0.62, ROOF + high * 0.56, 6, [0.21 + 0.06 * n, 0.33 + 0.05 * n, 0.14], MAT_FOLIAGE);
    g.cylinder(f, cx, cy, 0.62, 0.62, ROOF + high * 0.56, 0.05, 0.05, ROOF + high, 6, [0.24 + 0.06 * n, 0.37 + 0.05 * n, 0.15], MAT_FOLIAGE);
  }
}

/** Every jet has its nozzle in the walk; the ones over a moving bus are up. */
function fountain(g: GeoBuilder, f: LocalFrame) {
  const water: RGB = [0.72, 0.8, 0.86];
  const buses = [-118, -52, 21, 96];
  for (let i = 0; i < 247; i++) {
    const x = -150 + (305 * i) / 246, y = path(x) - 1.15;
    const [x1, shade] = [x + 305 / 246, i % 5 < 2 ? 0.5 : 0.6];
    g.flatPoly(f, [[x - 0.62, y - 0.4], [x1 - 0.62, path(x1) - 1.55], [x1 - 0.62, path(x1) - 0.75], [x - 0.62, y + 0.4]], 21.93,
      [shade, shade, shade * 1.01], MAT_STONE);
    // The bus moves west to east: water climbs at its nose and falls behind.
    const lead = Math.min(...buses.map((b) => (b - x < -1 ? Infinity : b - x)));
    const high = lead > 16 ? 0 : lead < 1 ? 0.7 : 2.1 * (1 - lead / 17) + 0.25 * Math.sin(i * 2.4);
    if (high < 0.2) continue;
    g.cylinder(f, x, y, 0.1, 0.1, 21.9, 0.07, 0.07, 21.95 + high, 5, water, MAT_EMISSIVE);
    g.cylinder(f, x, y, 0.07, 0.07, 21.95 + high, 0.24, 0.24, 22.2 + high, 5, water, MAT_EMISSIVE);
  }
}

function gondola(g: GeoBuilder, f: LocalFrame) {
  const white: RGB = [0.84, 0.85, 0.86], dark: RGB = [0.2, 0.21, 0.22];
  const low = 67.3, high = 24.4, cx = 101.2;
  const mast = (y: number, z0: number, z1: number) => {
    for (const x of [-2.6, 2.6]) g.frustum(f, cx + x, y, 0.55, 0.8, z0, 0.35, 0.45, z1, white, MAT_STEEL);
    g.box(f, cx, y, 6.2, 0.7, z1, z1 + 0.55, white, MAT_STEEL);
  };
  mast(low + 4.6, -1, 8.6);
  mast(high - 1.4, ROOF - 0.5, 28.4);
  const zAt = (y: number) => 8.9 + ((low + 4.6 - y) / (low + 6 - high)) * 19.8;
  for (const x of [-1.1, 1.1]) {
    const end = (y: number): [number, number, number] => [...g.lngLatAt(f, cx + x, y), zAt(y)];
    g.strutLngLat(end(low + 4.6), end(high - 1.4), 0.11, dark, MAT_STEEL);
  }
  g.box(f, cx, low, 6.4, 6.6, -0.6, 0.6, [0.6, 0.6, 0.59]);
  // One cabin of glass for twenty people, half way up.
  const y = 45.5, z = zAt(y);
  for (const x of [-1.1, 1.1]) g.box(f, cx + x, y, 0.16, 0.9, z - 1.5, z + 0.12, dark, MAT_STEEL);
  g.box(f, cx, y, 2.5, 3.7, z - 1.8, z - 1.5, white, MAT_STEEL);
  g.box(f, cx, y, 2.3, 3.5, z - 4.1, z - 1.8, [0.56, 0.64, 0.7], MAT_GLASS_MOD);
  g.box(f, cx, y, 2.5, 3.7, z - 4.45, z - 4.1, white, MAT_STEEL);
}
