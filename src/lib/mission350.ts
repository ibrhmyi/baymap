import type { Point } from "./catalog";
import { along, slab } from "./buildingKit";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The foot of 350 Mission, SOM, 2015: the "urban living room", a glass lobby
 * 50 feet high under the tilted panes. Documented by the drawings in the
 * city's case file 2013.0276BX: pale columns and where they stand, none at the
 * corner of Mission and Fremont, where the tower hangs over; a white soffit;
 * the screen three storeys high that wraps the core, with moving pictures;
 * wide stairs to sit on at the Fremont side; the doors on Mission; the truck
 * entrance at the far end of Fremont, and a pale screen at the far end of
 * Mission. Guesses: the shades, and the picture shown, only like the one drawn.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2013.0276BX.pdf
 */
export const mission350: typeof LANDMARK_BUILDERS = [["350 Mission lobby", build]];

const HEAD = 15.3, SILL = 5.5, CELL = 0.6;
const pale: RGB = [0.88, 0.84, 0.77], glow: RGB = [0.5, 0.46, 0.4], white: RGB = [0.82, 0.81, 0.78], steel: RGB = [0.5, 0.51, 0.52], dark: RGB = [0.13, 0.13, 0.14], screen: RGB = [0.6, 0.6, 0.58];

const mix = (a: RGB, b: RGB, t: number) => a.map((c, i) => c + (b[i] - c) * Math.min(1, Math.max(0, t))) as RGB;

/** Broad strokes of paint: rose, orange and violet on white. */
function canvas(t: number, z: number): RGB {
  const flow = Math.sin(t * 0.62 + 1.7 * Math.sin(z * 0.42)) + Math.sin(z * 0.9 - t * 0.35 + 2);
  const fine = Math.sin(t * 1.3 - z * 2.1 + Math.sin(t * 0.8)) * Math.sin(z * 0.55 + t * 0.4 + 1);
  let c: RGB = [0.86, 0.78, 0.74];
  c = mix(c, [0.8, 0.27, 0.36], (flow - 0.35) * 1.4);
  c = mix(c, [0.86, 0.45, 0.16], (-flow - 0.7) * 1.5);
  return mix(c, [0.36, 0.26, 0.58], (fine - 0.6) * 3);
}

/** What shows through the glass, t metres from the corner. */
function inside(t: number, z: number, stair?: Point): RGB {
  if (stair && t > stair[0] && t < stair[1] && z < 5) {
    // Seats of wood that climb away from the corner.
    const climb = ((t - stair[0]) / (stair[1] - stair[0])) * 5;
    if (z < climb + 0.3) return Math.floor(z / CELL) % 2 ? [0.38, 0.25, 0.15] : [0.52, 0.36, 0.22];
  }
  // The ceiling of pale panels, then walls of stone that dim upward.
  if (z > 12.6) return mix([0.76, 0.71, 0.63], [0.6, 0.56, 0.5], Math.floor(t / 1.8) % 2 ? 0.4 : 0.9);
  return mix([0.74, 0.63, 0.5], [0.44, 0.4, 0.36], z / 12);
}

function build(g: GeoBuilder) {
  const f = g.frame(-122.396672, 37.790939);
  // Half a metre before the tower's own glass, clear of it in an opened office too.
  const corner: Point = [-1.06, -36.5];
  const fremont = along(g, f, corner, [-30.32, -6.82]), mission = along(g, f, [29.22, -6.12], corner);
  side(g, fremont, false, {
    columns: [10.1, 14.2, 19.3, 26.9, 38.8], glass: 25.6, art: [[14.9, 25.4], [SILL, 13.4]], stair: [12.6, 22],
  });
  side(g, mission, true, { columns: [10.1, 19.2, 28.4, 36.5], glass: 36.5, art: [[14.9, 30], [SILL, 13.4]] });
}

type Plan = { columns: number[]; glass: number; art: [Point, Point]; stair?: Point };

function side(g: GeoBuilder, { wall, span }: ReturnType<typeof along>, flip: boolean, { columns, glass, art, stair }: Plan) {
  const x = (t: number) => (flip ? span - t : t);
  const piece = (t0: number, t1: number, y0: number, y1: number, lo: number, hi: number, color: RGB, material = MAT_STONE, soffit = false, ends = true) =>
    slab(g, wall, Math.min(x(t0), x(t1)), Math.max(x(t0), x(t1)), y0, y1, lo, hi, color, material, ends, soffit);
  /** A bar too slim for sides of its own. */
  const bar = (t0: number, t1: number, y: number, lo: number, hi: number, color = steel) =>
    g.panel(wall, [Math.min(x(t0), x(t1)), y, lo], [Math.max(x(t0), x(t1)), y, lo], [Math.max(x(t0), x(t1)), y, hi], [Math.min(x(t0), x(t1)), y, hi], color, MAT_STEEL);
  const pane = (t0: number, t1: number, lo: number, hi: number, color: RGB, y = 0.12) => {
    const [l, r] = [Math.min(x(t0), x(t1)), Math.max(x(t0), x(t1))];
    g.panel(wall, [l, y, lo], [r, y, lo], [r, y, hi], [l, y, hi], color, MAT_EMISSIVE);
  };

  const cols = Math.round(span / CELL), rows = Math.round(HEAD / CELL), w = span / cols, h = HEAD / rows;
  const [[t0, t1], [z0, z1]] = art, screened = (t: number, z: number) => t > t0 && t < t1 && z > z0 && z < z1;
  for (let k = 0; k < rows; k++) {
    const z = h * (k + 0.5);
    // Neighbours of one shade share a pane; the moving picture is finer.
    let from = 0, tone: RGB | null = null;
    for (let i = 0; i <= cols; i++) {
      const t = w * (i + 0.5), art = i < cols && screened(t, z), next = i < cols && !art ? inside(t, z, stair) : null;
      if (art) for (let n = 0; n < 6; n++) {
        const [a, b] = [i * w + ((n % 3) * w) / 3, k * h + (Math.floor(n / 3) * h) / 2];
        pane(a, a + w / 3, b, b + h / 2, canvas(a, b));
      }
      if (tone && next && next.every((c, j) => c === tone![j])) continue;
      if (tone) pane(from * w, i * w, k * h, (k + 1) * h, tone);
      [from, tone] = [i, next];
    }
  }
  // Glazing: slim posts and rails, and at the second floor a deeper white edge.
  const clear = columns[0] - 0.7;
  for (let t = 2.9; t < glass; t += 2.9) if (columns.every((c) => Math.abs(c - t) > 0.8)) bar(t - 0.03, t + 0.03, 0.32, 0, HEAD);
  for (const z of [2.75, 8.4, 11.3, 14]) bar(0.1, clear, 0.52, z - 0.05, z + 0.05);
  for (const z of [8.4, 11.3, 14]) bar(clear, Math.max(glass, columns[columns.length - 1]), 0.52, z - 0.05, z + 0.05);
  piece(columns[0], span - 0.3, 0.15, 0.74, SILL - 0.25, SILL + 0.15, white, MAT_STONE, true);
  for (const c of columns) {
    // The light of the lobby and the soffit keeps their faces bright.
    pane(c - 0.62, c + 0.62, -1.5, HEAD, glow, 0.96);
    for (const u of [x(c - 0.62), x(c + 0.62)]) g.panel(wall, [u, 0.12, -1.5], [u, 0.96, -1.5], [u, 0.96, HEAD], [u, 0.12, HEAD], pale, MAT_STONE);
  }

  if (flip) {
    // The doors, two turning drums in a steel portal under the number.
    const [a, b] = [20.35, 26];
    piece(a - 0.25, b + 0.25, 0.2, 1.5, 3.05, 3.6, steel, MAT_STEEL, true);
    for (const t of [a + 0.13, (a + b) / 2, b - 0.13]) piece(t - 0.13, t + 0.13, 0.2, 1.2, -0.3, 3.3, steel, MAT_STEEL);
    for (const m of [a + 1.45, b - 1.45]) {
      const [cx, r] = [x(m), 0.72];
      g.cylinder(wall, cx, 0.52, r, r, 2.6, r, r, 3.32, 12, dark, MAT_STEEL);
      for (const d of [-0.68, 0, 0.68]) bar(m + d - 0.04, m + d + 0.04, 0.8, 0, 2.6);
    }
    // The pale screen over the terrace next door.
    piece(glass + 0.3, span, 0.3, 0.52, -1.5, HEAD - 1.8, screen);
    for (let t = glass + 1; t < span - 0.2; t += 0.55) bar(t, t + 0.14, 0.74, 0.3, HEAD - 2.05, pale);
  } else {
    // Metal cladding round the way in for trucks.
    piece(glass, 28.5, 0.25, 0.52, -1.5, SILL - 0.05, screen);
    piece(28.5, 37.8, 0.25, 0.52, 4.55, SILL - 0.05, screen, MAT_STONE, false, false);
    piece(37.8, span, 0.25, 0.52, -1.5, SILL - 0.05, screen);
    piece(28.5, 37.8, 0.15, 0.32, -1.5, 4.55, dark, MAT_STEEL, false, false);
    for (let z = 0.35; z < 4.4; z += 0.5) bar(28.5, 37.8, 0.52, z, z + 0.06);
  }
  // The white edge of the soffit, round the corner in one line.
  const [l, r] = flip ? [0, span + 1.35] : [0.45, span];
  slab(g, wall, l, r, -0.45, 1.35, HEAD, HEAD + 0.75, white, MAT_STONE, flip ? true : "right", true);
}
