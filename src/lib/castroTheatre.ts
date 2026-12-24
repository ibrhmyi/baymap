import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { along, bar, noise, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Castro Theatre, by Timothy Pflueger, 1922. Known: the outline, the place
 * and height of the marquee and of the upright sign (OpenStreetMap), a cream
 * front in the Spanish Baroque manner whose plaster rises to a parapet shaped
 * as a stepped arch, and the neon of the late 1930s. Guessed: the window's and
 * the ornament's sizes, the lobby and the shops at its sides.
 */
export const castroTheatre: typeof LANDMARK_BUILDERS = [["Castro Theatre", theatre]];

const cream: RGB = [0.52, 0.475, 0.385];
const plaster: RGB = [0.6, 0.555, 0.455];
const roofing: RGB = [0.24, 0.24, 0.235];
const red: RGB = [0.37, 0.045, 0.045];
const lamp: RGB = [0.9, 0.68, 0.42];
const neon: RGB = [0.74, 0.24, 0.18];
const [foot, sill, eaves] = [-3.5, 6.2, 13.7];
/** Metres along the front to its middle, from the north corner. */
const mid = 15.1;

function theatre(g: GeoBuilder) {
  const f = g.frame(-122.4348, 37.76203, 3.6);
  // The hall behind, and the block of the front with the lobby cut into it.
  g.box(f, 15.6, -2.45, 27.6, 25.5, foot, 14.2, shade(cream, 0.62), MAT_STONE);
  g.box(f, 15.6, -2.45, 28.2, 26.1, 14.2, 14.55, shade(cream, 0.72), MAT_STONE, roofing, MAT_STONE);
  g.frustum(f, 15.6, -2.45, 27.4, 25.3, 14.5, 15, 7, 17, roofing, MAT_STONE);
  g.prism(f, [[-15.6, -17.75], [1.55, -17.5], [1.35, 12], [-15.8, 11.7]], sill, eaves, shade(cream, 0.7), MAT_STONE, roofing, MAT_STONE);
  for (const [a, b] of [[[-17.05, -18], [1.75, -17.7]], [[1.5, 12.2], [-17.2, 11.9]]] as Point[][]) {
    const { wall, span } = along(g, f, a, b);
    g.panel(wall, [0, 0, foot], [span, 0, foot], [span, 0, eaves], [0, 0, eaves], shade(cream, 0.7), MAT_STONE);
    g.box(wall, span / 2, 0.25, span, 0.9, eaves - 0.25, eaves + 0.2, shade(cream, 0.85), MAT_STONE);
  }
  for (const [x, y, w, d, h] of [[-6, -9, 3, 2.4, 1.6], [-5, 6, 2.2, 2.2, 1.3], [-10, 3, 1.4, 1.4, 1]]) {
    g.box(f, x, y, w, d, eaves - 0.1, eaves + h, [0.3, 0.3, 0.3], MAT_STEEL);
  }
  // From here on x runs south along Castro Street and the street is at -y.
  const front = g.frame(...g.lngLatAt(f, -17.1, 12.1), 3.6 - 90);
  street(g, front);
  upper(g, front);
  parapet(g, front);
  marquee(g, front);
  blade(g, front);
}

/** The open lobby with its ticket booth, between two shops. */
function street(g: GeoBuilder, w: LocalFrame) {
  const [l, r, back] = [mid - 7.4, mid + 7.4, 4.6];
  for (const [a, b] of [[0, l], [r, 30.2]]) {
    openings(g, w, [a, b], [0.1, 4.1], { columns: 2, rows: 1, wide: 0.78, tall: 0.8, deep: 0.3, color: [0.2, 0.17, 0.15], lit: 0.75, lamp });
    g.panel(w, [a, -0.3, foot], [b, -0.3, foot], [b, -0.3, 0.1], [a, -0.3, 0.1], [0.2, 0.17, 0.15], MAT_STONE);
    bar(g, w, [a, b], [4.1, sill - 0.1], 0.42, shade(cream, 0.94));
    bar(g, w, [a, b], [3.6, 3.88], 0.85, [0.16, 0.2, 0.19], MAT_STEEL);
  }
  // Tiled sides and a row of glazed doors at the back of the lobby.
  g.box(w, mid, back / 2 - 0.2, r - l, back + 0.4, foot, 0.1, [0.3, 0.2, 0.15], MAT_STONE, [0.36, 0.27, 0.2], MAT_STONE);
  for (const [x, s] of [[l, 1], [r, -1]]) {
    g.panel(w, [x, 0, 0.1], [x, back, 0.1], [x, back, 1.7], [x, 0, 1.7], [0.16, 0.3, 0.3], MAT_STONE);
    g.panel(w, [x, 0, 1.7], [x, back, 1.7], [x, back, 4.4], [x, 0, 4.4], shade(cream, 0.8), MAT_STONE);
    for (const y of [1.2, 3.1]) g.box(w, x + s * 0.3, y, 0.16, 1.1, 2, 3.7, shade(lamp, 0.6), MAT_EMISSIVE);
  }
  const doors = g.frame(...g.lngLatAt(w, 0, back), 3.6 - 90);
  openings(g, doors, [l, r], [0.1, 4.4], { columns: 5, rows: 1, wide: 0.8, tall: 0.86, deep: 0.25, color: [0.24, 0.1, 0.07], lit: 1, lamp });
  g.panel(w, [l, 0, 4.4], [r, 0, 4.4], [r, back, 4.4], [l, back, 4.4], shade(lamp, 0.45), MAT_EMISSIVE);
  bar(g, w, [l - 0.2, r + 0.2], [4.4, sill - 0.6], 0.64, shade(cream, 0.94));
  g.cylinder(w, mid, 1.5, 1.05, 1.05, 0.1, 1.05, 1.05, 1.15, 8, [0.16, 0.3, 0.3], MAT_STONE);
  g.cylinder(w, mid, 1.5, 0.95, 0.95, 1.1, 0.95, 0.95, 2.6, 8, shade(lamp, 0.75), MAT_EMISSIVE);
  g.cylinder(w, mid, 1.5, 1.2, 1.2, 2.6, 1.05, 1.05, 3, 8, shade(plaster, 0.9), MAT_STONE);
}

/** The plaster front with one great window, dressed like an altarpiece. */
function upper(g: GeoBuilder, w: LocalFrame) {
  const wall = g.frame(...g.lngLatAt(w, 0, 0.35), 3.6 - 90), o = { rows: 1, deep: 0.55, color: cream, arch: true, lamp };
  openings(g, wall, [mid - 4.4, mid + 4.4], [sill, eaves], { ...o, columns: 1, wide: 0.62, tall: 0.76, lit: 1 });
  openings(g, wall, [0, mid - 4.4], [sill, eaves], { ...o, columns: 2, wide: 0.3, tall: 0.4, lit: 0.5 });
  openings(g, wall, [mid + 4.4, 30.2], [sill, eaves], { ...o, columns: 2, wide: 0.3, tall: 0.4, lit: 0.5 });
  bar(g, w, [-0.25, 30.45], [sill - 0.35, sill + 0.15], 0.9, plaster);
  // Tracery: two shafts, two rails and a fan in the head of the arch.
  const iron: RGB = [0.2, 0.15, 0.11];
  for (const s of [-1, 0, 1]) g.box(w, mid + s * 1.36, 0.05, 0.16, 0.2, 7.25, s ? 11.8 : 12.7, iron, MAT_STEEL);
  for (const z of [8.7, 10.3]) g.box(w, mid, 0, 5.4, 0.22, z, z + 0.16, iron, MAT_STEEL);
  // Shafts of stacked blocks and vases climb either side of the window.
  for (const s of [-1, 1]) {
    for (const [at, wide, top] of [[3.35, 0.62, 12.3], [5.3, 0.5, 11.2]]) {
      const x = mid + s * at;
      let z = sill + 0.15;
      for (let i = 0; z < top; i++) {
        const high = [0.75, 0.3, 1.15, 0.24, 0.62, 0.24][i % 6], k = [1, 1.35, 0.78, 1.3, 1, 1.25][i % 6];
        g.box(w, x, -0.29 - k * wide * 0.2, wide * k, 0.58 + k * wide * 0.4, z, z + high, shade(plaster, 0.9 + 0.12 * (i % 2)), MAT_STONE);
        z += high;
      }
      g.frustum(w, x, -0.45, wide * 0.8, wide * 0.8, z, 0.08, 0.08, z + 1.1, plaster, MAT_STONE);
    }
    // A shell-headed niche stands between the shafts.
    const n = mid + s * 4.33;
    bar(g, w, [n - 0.42, n + 0.42], [7.4, 10.1], 0.36, shade(plaster, 0.72));
    g.cylinder(w, n, -0.42, 0.2, 0.16, 7.7, 0.13, 0.12, 9.1, 7, plaster, MAT_STONE);
    g.dome(w, n, -0.42, 0.13, 0.13, 9.1, 0.28, 3, 7, plaster, MAT_STONE);
  }
  // The arch over the window, in blocks that catch the light in turn.
  for (let i = 0; i < 15; i++) {
    const t = (Math.PI * (i + 0.5)) / 15, [c, s] = [Math.cos(t), Math.sin(t)], half = 0.36;
    const at = (rad: number, side: number): [number, number, number] => [mid + rad * c - side * s, -0.42 - (i % 2) * 0.08, 10.1 + rad * s + side * c];
    g.panel(w, at(2.82, half), at(2.82, -half), at(3.4, -half), at(3.4, half), shade(plaster, 0.92 + 0.14 * (i % 2)), MAT_STONE);
  }
  g.box(w, mid, -0.5, 1.3, 0.8, 13.9, 15.4, shade(plaster, 1.06), MAT_STONE);
}

/** The skyline: steps on either side of a round arch, with urns. */
function parapet(g: GeoBuilder, w: LocalFrame) {
  const deep = 0.74, y = -0.05;
  const block = (x0: number, x1: number, z0: number, z1: number) => {
    g.box(w, (x0 + x1) / 2, y, x1 - x0, deep, z0, z1, cream, MAT_STONE);
    g.box(w, (x0 + x1) / 2, y - 0.02, x1 - x0 + 0.3, deep + 0.44, z1, z1 + 0.26, plaster, MAT_STONE);
  };
  block(0, mid - 7.6, eaves - 0.2, 14.1);
  block(mid + 7.6, 30.2, eaves - 0.2, 14.1);
  for (const s of [-1, 1]) {
    const pair = (a: number, b: number): Point => (s < 0 ? [mid - b, mid - a] : [mid + a, mid + b]);
    block(...pair(5.75, 7.2), eaves - 0.2, 14.8);
    block(...pair(3.95, 5.35), eaves - 0.2, 15.5);
    for (const [x, z] of [[6.5, 15.06], [14.4, 14.36]]) {
      g.cylinder(w, mid + s * x, y, 0.16, 0.16, z - 0.1, 0.36, 0.36, z + 0.7, 8, plaster, MAT_STONE);
      g.dome(w, mid + s * x, y, 0.36, 0.36, z + 0.7, 0.55, 3, 8, plaster, MAT_STONE);
    }
  }
  const [r, z] = [3.7, eaves - 0.2], rise = 3.1, n = 14;
  const at = (i: number, k = 1): Point => [mid - r * k * Math.cos((Math.PI * i) / n), z + 0.55 + rise * k * Math.sin((Math.PI * i) / n)];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [at(i), at(i + 1), at(i, 1.07), at(i + 1, 1.07)], [out, back] = [y - deep / 2, y + deep / 2];
    for (const q of [out, back]) g.panel(w, [a[0], q, z], [b[0], q, z], [b[0], q, b[1]], [a[0], q, a[1]], cream, MAT_STONE);
    g.panel(w, [a[0], out - 0.2, a[1]], [b[0], out - 0.2, b[1]], [d[0], out - 0.2, d[1]], [c[0], out - 0.2, c[1]], plaster, MAT_STONE);
    g.panel(w, [c[0], out - 0.2, c[1]], [d[0], out - 0.2, d[1]], [d[0], back, d[1]], [c[0], back, c[1]], shade(plaster, 1.05), MAT_STONE);
  }
}

/** The marquee: a red prow over the pavement with lit boards and bulbs below. */
function marquee(g: GeoBuilder, w: LocalFrame) {
  // Its corners along the front are OpenStreetMap's.
  const plan: Point[] = [[7.9, -0.4], [10.6, -4], [19.5, -3.9], [22.3, -0.4]];
  g.prism(w, [plan[0], plan[1], plan[2], plan[3]], 4.35, 6.75, red, MAT_STONE, [0.3, 0.29, 0.28], MAT_STONE);
  g.deck(w, plan, 4.12, shade(lamp, 0.7), MAT_EMISSIVE);
  for (let i = 0; i < 3; i++) {
    const { wall, span } = along(g, w, plan[i], plan[i + 1]);
    // White boards hold the bill; its letters are only dark strokes here.
    g.panel(wall, [0.45, -0.2, 4.85], [span - 0.45, -0.2, 4.85], [span - 0.45, -0.2, 6.25], [0.45, -0.2, 6.25], [0.6, 0.54, 0.44], MAT_EMISSIVE);
    const rows = i === 1 ? 3 : 2;
    for (let k = 0; k < rows; k++) {
      const z = 5.05 + (k * 1.2) / rows, high = 0.62 / rows + 0.08;
      for (let x = 0.9 + noise(i, k) * 0.8; x < span - 0.9; x += 0.42) {
        if (noise(Math.round(x * 5), k + i * 5) < 0.2) continue;
        g.panel(wall, [x, -0.38, z], [x + 0.25, -0.38, z], [x + 0.25, -0.38, z + high], [x, -0.38, z + high], [0.1, 0.08, 0.08], MAT_STONE);
      }
    }
    for (const [z, color] of [[4.45, neon], [6.55, [0.68, 0.5, 0.25]]] as [number, RGB][]) bar(g, wall, [0.1, span - 0.1], [z, z + 0.2], 0.24, color, MAT_EMISSIVE);
  }
}

/** The strokes of each letter in a box of one by one. */
const strokes: Record<string, [number, number, number, number][]> = {
  C: [[1, 0.82, 0.72, 1], [0.72, 1, 0.28, 1], [0.28, 1, 0, 0.8], [0, 0.8, 0, 0.2], [0, 0.2, 0.28, 0], [0.28, 0, 0.72, 0], [0.72, 0, 1, 0.18]],
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.24, 0.34, 0.76, 0.34]],
  S: [[1, 0.84, 0.75, 1], [0.75, 1, 0.25, 1], [0.25, 1, 0, 0.78], [0, 0.78, 0.25, 0.54], [0.25, 0.54, 0.75, 0.46], [0.75, 0.46, 1, 0.22], [1, 0.22, 0.75, 0], [0.75, 0, 0.25, 0], [0.25, 0, 0, 0.16]],
  T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]],
  R: [[0, 0, 0, 1], [0, 1, 0.75, 1], [0.75, 1, 1, 0.76], [1, 0.76, 0.75, 0.5], [0.75, 0.5, 0, 0.5], [0.5, 0.5, 1, 0]],
  O: [[0.28, 1, 0.72, 1], [0.72, 1, 1, 0.8], [1, 0.8, 1, 0.2], [1, 0.2, 0.72, 0], [0.72, 0, 0.28, 0], [0.28, 0, 0, 0.2], [0, 0.2, 0, 0.8], [0, 0.8, 0.28, 1]],
};

/** The upright sign, lettered on both sides, from 6 to 16 metres up. */
function blade(g: GeoBuilder, w: LocalFrame) {
  const [x, near, far] = [8.1, -0.85, -2.85], [low, high] = [6.95, 16];
  g.box(w, x, (near + far) / 2, 0.55, near - far, low, high, red, MAT_STONE);
  g.box(w, x, (near + far) / 2 - 0.1, 0.85, near - far + 0.6, high, high + 0.3, shade(red, 1.3), MAT_STONE);
  g.dome(w, x, (near + far) / 2 - 0.1, 0.4, 0.9, high + 0.3, 0.75, 4, 10, shade(red, 1.15), MAT_STONE);
  for (const z of [8, 11.5, 14.4]) g.box(w, x, -0.45, 0.16, 1, z, z + 0.14, [0.2, 0.2, 0.2], MAT_STEEL);
  for (const s of [-1, 1]) {
    // Each side has its own frame, so that both read from left to right.
    const side = g.frame(...g.lngLatAt(w, x + s * 0.275, s < 0 ? near : far), 3.6 - 90 + (s < 0 ? -90 : 90)), wide = near - far;
    const stroke = (a: Point, b: Point, half: number, out: number, color: RGB) => {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]), [nx, nz] = [((a[1] - b[1]) / long) * half, ((b[0] - a[0]) / long) * half];
      g.panel(side, [a[0] - nx, out, a[1] - nz], [b[0] - nx, out, b[1] - nz], [b[0] + nx, out, b[1] + nz], [a[0] + nx, out, a[1] + nz], color, MAT_EMISSIVE);
    };
    [..."CASTRO"].forEach((c, i) => {
      for (const [x0, z0, x1, z1] of strokes[c]) {
        const at = (u: number, v: number): Point => [0.52 + u * (wide - 1.04), high - 1.55 - i * 1.44 + v * 1.02];
        stroke(at(x0, z0), at(x1, z1), 0.1, -0.17, [0.84, 0.74, 0.56]);
      }
    });
    for (const u of [0.14, wide - 0.14]) stroke([u, low + 0.2], [u, high - 0.2], 0.05, -0.17, neon);
  }
}
