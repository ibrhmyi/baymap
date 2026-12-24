import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, bar, band, facade, grow, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * Saints Peter and Paul Church on Washington Square, by Charles Fantoni, 1924:
 * the white church of North Beach, Romanesque and Gothic at once, with twin
 * spires of 191 feet and a line from Dante's Paradiso across the front. Known:
 * those, the outline (100 by 160 feet), the measured height of the nave and
 * that the front looks south over Filbert Street. Guessed: every window and
 * door, the round window, the pinnacles, the steps and the school's front.
 */
export const peterAndPaul: typeof LANDMARK_BUILDERS = [["Saints Peter and Paul Church", church]];

const white: RGB = [0.56, 0.535, 0.48];
const shadow = shade(white, 0.8);
const slate: RGB = [0.2, 0.2, 0.215];
const bronze: RGB = [0.16, 0.12, 0.09];
const dark: RGB = [0.06, 0.06, 0.075];
// The towers' width, the front of the nave and of the towers, and the levels.
const [wide, front, step, floor, eave] = [8.7, -2.9, -4.3, 2.6, 23.7];
const [west, east] = [-16.2, 18.6], middle = (west + east) / 2;

function church(g: GeoBuilder) {
  const f = g.frame(-122.4102, 37.8014, 9.2);
  const behind = step + wide + 1.1;
  const nave: Point[] = [[west, behind], [east, behind], [east, 46.65], [-23.7, 46.65], [-23.7, 35.9], [west, 35.9]];
  const school: Point[] = [[-30.1, front - 0.7], [west + 1, front - 0.7], [west + 1, 16.9], [-30.1, 16.9]];
  const stone = { color: white, deep: 0.45, lamp: [0.72, 0.46, 0.3] as RGB, glass: [0.09, 0.1, 0.17] as RGB };

  // The long sides: a tall round-headed window in each bay between buttresses.
  g.prism(f, nave, -7, 6, shadow, MAT_STONE, shadow, MAT_STONE);
  facade(g, f, nave, [6, 21.6], 5.4, 1, { ...stone, arch: true, wide: 0.36, tall: 0.76, lit: 0.5 });
  band(g, f, nave, 0.35, 21.6, 22.2, white);
  g.prism(f, nave, 22.2, eave, white, MAT_STONE, slate, MAT_STONE);
  const [y0, y1, ridge, half] = [1.5, 45.6, 27.4, 15.6];
  for (const s of [-1, 1]) {
    const slope: Vec3[] = [[middle + s * half, y0, eave + 0.2], [middle + s * half, y1, eave + 0.2], [middle, y1, ridge], [middle, y0, ridge]];
    if (s < 0) slope.reverse();
    g.panel(f, slope[0], slope[1], slope[2], slope[3], shade(slate, s > 0 ? 1.15 : 0.95), MAT_STONE);
  }
  g.tri(f, [middle + half, y1, eave + 0.2], [middle - half, y1, eave + 0.2], [middle, y1, ridge], white, MAT_STONE);

  // The parish school leans on the west tower.
  g.prism(f, school, -7, 2.4, shadow, MAT_STONE, shadow, MAT_STONE);
  for (const [i, end, columns] of [[0, 13.35, 4], [2, 13.35, 4], [3, 20.3, 6]]) {
    const { wall, span } = along(g, f, grow(school, -0.3)[i], grow(school, -0.3)[(i + 1) % 4]);
    openings(g, wall, i === 2 ? [span - end, span] : [0, Math.min(end, span)], [2.4, 21.4], { ...stone, deep: 0.3, columns, rows: 5, wide: 0.46, tall: 0.6, lit: 0.25 });
  }
  band(g, f, school, 0.4, 21.4, 22, white);
  g.prism(f, school, 22, eave + 0.2, white, MAT_STONE, [0.24, 0.235, 0.23], MAT_STONE);

  face(g, f);
  for (const x of [west, east - wide]) tower(g, f, x);
  stairs(g, f, [west + 1, east - 1], [step - 3.8, step + 0.02], [-0.8, floor], 11, [0.4, 0.385, 0.355], -5);
}

/** The front of the nave between the towers, up to the cross on its gable. */
function face(g: GeoBuilder, f: LocalFrame) {
  const w = g.frame(...g.lngLatAt(f, middle, front - 0.45), 9.2), half = middle - west - wide;
  const panel = (z0: number, z1: number, tone = 1) => g.panel(w, [-half, 0, z0], [half, 0, z0], [half, 0, z1], [-half, 0, z1], shade(white, tone), MAT_STONE);
  panel(-2, 12.5, 0.95);
  portal(g, w, 0, 2.9, floor, 7.4, 1.1);
  for (const s of [-1, 1]) portal(g, w, s * 6.5, 1.15, floor, 5.6, 0.7);
  // The verse from the Paradiso runs from tower to tower.
  bar(g, w, [-half - 0.2, half + 0.2], [12.4, 13.5], 0.5, shade(white, 1.12));
  for (let i = 0, x = -half + 0.8; x < half - 0.8; i++) {
    const long = 0.16 + 0.12 * noise(i, 3);
    if (noise(i, 7) > 0.17) bar(g, w, [x, x + long], [12.62, 13.28], 0.7, [0.46, 0.32, 0.12], MAT_STEEL);
    x += long + 0.16;
  }
  panel(13.4, 22.9);
  rose(g, w, 18, 3.3);
  for (const s of [-1, 1]) openings(g, g.frame(...g.lngLatAt(w, s * 6.2, -0.2), 9.2), [-1.5, 1.5], [14.6, 21.4], { color: white, columns: 1, rows: 1, arch: true, wide: 0.44, tall: 0.86, lit: 0, glass: [0.1, 0.11, 0.2] });
  bar(g, w, [-half - 0.2, half + 0.2], [22.8, 23.3], 0.55, shade(white, 1.1));
  // A row of small arches, then the gable.
  openings(g, w, [0.45 - half, half - 0.45], [23.28, 26.3], { color: white, columns: 13, rows: 1, arch: true, wide: 0.76, tall: 0.8, deep: 0.5, lit: 0, glass: dark });
  bar(g, w, [-half - 0.2, half + 0.2], [26.3, 26.8], 0.7, shade(white, 1.1));
  const peak = 32.6;
  g.tri(w, [-half, -0.1, 26.8], [half, -0.1, 26.8], [0, -0.1, peak], white, MAT_STONE);
  g.tri(w, [half, 5, 26.8], [-half, 5, 26.8], [0, 5, peak], shadow, MAT_STONE);
  for (const s of [-1, 1]) {
    const [a, b]: Vec3[] = [[s * half, -0.55, 26.9], [0, -0.55, peak + 0.5]], [c, d]: Vec3[] = [[0, 5.2, peak + 0.5], [s * half, 5.2, 26.9]];
    if (s > 0) g.panel(w, a, d, c, b, shade(white, 1.05), MAT_STONE);
    else g.panel(w, a, b, c, d, shade(white, 1.05), MAT_STONE);
    g.panel(w, [s * half, -0.55, 26], [0, -0.55, peak - 0.4], b, a, shade(white, 1.1), MAT_STONE);
  }
  bar(g, w, [-0.8, 0.8], [27.6, 30.4], 0.45, shade(white, 0.86));
  cross(g, w, 0, 0.6, peak + 0.4, 2.6);
}

/** A round-headed doorway in stepped mouldings under a small gable. */
function portal(g: GeoBuilder, w: LocalFrame, x: number, half: number, z: number, high: number, deep: number) {
  const spring = z + high - half * 1.5;
  for (const [i, r] of (half < 1.5 ? [half * 1.5] : [half * 1.5, half * 1.375]).entries()) {
    const y = -deep * (1 - i * 0.45), arc = 12, inside = r - half * 0.25;
    for (const s of [-1, 1]) bar(g, w, s < 0 ? [x - r, x - inside] : [x + inside, x + r], [z - 0.46 - i * 0.31, spring - i * 0.2], -y, shade(white, 1.1 - i * 0.12));
    for (let k = 0; k < arc; k++) {
      const [t, u] = [(k / arc) * Math.PI, ((k + 1) / arc) * Math.PI];
      const at = (a: number, q: number, d = y): Vec3 => [x + a * Math.cos(q), d, spring + a * Math.sin(q)];
      g.panel(w, at(inside, t), at(r, t), at(r, u), at(inside, u), shade(white, 1.1 - i * 0.12), MAT_STONE);
      g.panel(w, at(r, t), at(r, t, 0), at(r, u, 0), at(r, u), shade(white, 0.95), MAT_STONE);
    }
  }
  const leaf = half, top = spring - 0.1;
  g.panel(w, [x - leaf, -0.22, z], [x + leaf, -0.22, z], [x + leaf, -0.22, top], [x - leaf, -0.22, top], bronze, MAT_STEEL);
  g.panel(w, [x - 0.06, -0.42, z], [x + 0.06, -0.42, z], [x + 0.06, -0.42, top], [x - 0.06, -0.42, top], shade(bronze, 0.5), MAT_STEEL);
  // The light of the porch falls on the tympanum.
  const arc = 10;
  for (let k = 0; k < arc; k++) {
    const at = (q: number): Vec3 => [x + leaf * Math.cos(q), -0.22, spring + leaf * Math.sin(q)];
    g.tri(w, [x, -0.22, spring], at((k / arc) * Math.PI), at(((k + 1) / arc) * Math.PI), [0.5, 0.36, 0.2], MAT_EMISSIVE);
  }
}

/** Twelve petals of glass in a ring of stone. */
function rose(g: GeoBuilder, w: LocalFrame, z: number, r: number) {
  const at = (a: number, t: number, y: number): Vec3 => [a * Math.cos(t), y, z + a * Math.sin(t)], turn = Math.PI * 2;
  const glass: RGB[] = [[0.15, 0.18, 0.33], [0.33, 0.17, 0.13], [0.38, 0.29, 0.16]];
  for (const [a, b, n] of [[0, 0.2, 12], [0.26, 0.92, 12]]) for (let i = 0; i < n; i++) {
    const [t, u] = [((i + (a ? 0.12 : 0)) / n) * turn, ((i + (a ? 0.88 : 1)) / n) * turn];
    g.panel(w, at(a * r, t, -0.15), at(b * r, t, -0.15), at(b * r, u, -0.15), at(a * r, u, -0.15), shade(glass[a ? i % 3 : 2], 0.75 + 0.3 * noise(i, n)), MAT_EMISSIVE);
  }
  for (const [a, b, y] of [[0.96, 1.1, -0.5], [1.1, 1.24, -0.3]]) for (let i = 0; i < 28; i++) {
    const [t, u] = [(i / 28) * turn, ((i + 1) / 28) * turn];
    g.panel(w, at(a * r, t, y), at(b * r, t, y), at(b * r, u, y), at(a * r, u, y), shade(white, 1.12), MAT_STONE);
    g.panel(w, at(b * r, t, y), at(b * r, t, 0), at(b * r, u, 0), at(b * r, u, y), shadow, MAT_STONE);
  }
}

function tower(g: GeoBuilder, f: LocalFrame, x: number) {
  const ring: Point[] = [[x - 0.12, step], [x + wide + 0.12, step], [x + wide + 0.12, step + wide], [x - 0.12, step + wide]];
  const [cx, cy] = [x + wide / 2, step + wide / 2], cut = { color: white, arch: true, deep: 0.5, lit: 0, glass: [0.1, 0.11, 0.2] as RGB };
  g.prism(f, ring, -6, 12.2, shade(white, 0.95), MAT_STONE, white, MAT_STONE);
  portal(g, g.frame(...g.lngLatAt(f, cx, step), 9.2), 0, 1.8, floor, 6, 0.9);
  band(g, f, ring, 0.45, 12.2, 13.7, shade(white, 1.12));
  facade(g, f, ring, [13.7, 22.6], wide, 1, { ...cut, wide: 0.24, tall: 0.78 });
  band(g, f, ring, 0.45, 22.6, 23.1, shade(white, 1.1));
  facade(g, f, ring, [23.1, 29.2], wide, 1, { ...cut, wide: 0.4, tall: 0.62 });
  band(g, f, ring, 0.45, 29.2, 29.8, shade(white, 1.1));
  // The belfry: two tall arches on each side.
  facade(g, f, ring, [29.8, 38.4], wide / 2, 1, { ...cut, wide: 0.5, tall: 0.86, deep: 0.7, glass: dark });
  band(g, f, ring, 0.3, 38.4, 38.9, white);
  band(g, f, ring, 0.65, 38.9, 39.5, shade(white, 1.12));
  // Piers at the corners end in pinnacles; the spire rises between them.
  for (const [px, py] of ring) {
    const [sx, sy] = [Math.sign(px - cx), Math.sign(py - cy)], [ax, ay] = [px - sx * 0.55, py - sy * 0.55];
    g.box(f, ax, ay, 1.54, 1.54, 13.9, 38.35, shade(white, 1.05), MAT_STONE);
    g.box(f, ax, ay, 1.5, 1.5, 39.4, 42.6, white, MAT_STONE);
    g.box(f, ax, ay, 1.9, 1.9, 42.6, 42.95, shade(white, 1.12), MAT_STONE);
    g.frustum(f, ax, ay, 1.4, 1.4, 42.95, 0.1, 0.1, 47.6, shade(white, 1.05), MAT_STONE);
  }
  g.cylinder(f, cx, cy, 3.75, 3.75, 39.5, 3.6, 3.6, 41.8, 8, white, MAT_STONE, white, MAT_STONE);
  g.cylinder(f, cx, cy, 3.6, 3.6, 41.8, 0.22, 0.22, 56.8, 8, shade(white, 1.03), MAT_STONE);
  for (let i = 0; i < 4; i++) {
    // A gabled light on each face, and knobs of stone up the ribs.
    const side = g.frame(...g.lngLatAt(f, cx, cy), 9.2 + i * 90);
    bar(g, side, [-0.95, 0.95], [39.7, 43.4], 0.7, white, MAT_STONE, -3.3);
    g.panel(side, [-0.5, -4.2, 40.2], [0.5, -4.2, 40.2], [0.5, -4.2, 43], [-0.5, -4.2, 43], dark, MAT_STONE);
    g.tri(side, [-1.15, -4.3, 43.4], [1.15, -4.3, 43.4], [0, -4.3, 45.6], shade(white, 1.08), MAT_STONE);
    for (const s of [-1, 1]) {
      const roof: Vec3[] = [[s * 1.15, -4.3, 43.4], [s * 1.15, -2.9, 43.4], [0, -2.5, 45.6], [0, -4.3, 45.6]];
      if (s < 0) roof.reverse();
      g.panel(side, roof[0], roof[1], roof[2], roof[3], shadow, MAT_STONE);
    }
  }
  for (let i = 0; i < 8; i++) for (let k = 1; k < 7; k++) {
    const t = (i / 8) * Math.PI * 2, r = 3.7 - (k / 8) * 3.38;
    g.box(f, cx + r * Math.cos(t), cy + r * Math.sin(t), 0.24, 0.24, 41.8 + k * 1.875, 42.15 + k * 1.875, shade(white, 1.1), MAT_STONE);
  }
  cross(g, f, cx, cy, 56.6, 2.2);
}

function cross(g: GeoBuilder, f: LocalFrame, x: number, y: number, z: number, high: number) {
  g.box(f, x, y, 0.24, 0.24, z, z + high, [0.62, 0.46, 0.2], MAT_STEEL);
  for (const s of [-1, 1]) g.box(f, x + s * high * 0.2, y, high * 0.3, 0.2, z + high * 0.58, z + high * 0.7, [0.62, 0.46, 0.2], MAT_STEEL);
}
