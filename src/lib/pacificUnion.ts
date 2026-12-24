import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { along, band, bar, facade, grow, noise, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Pacific-Union Club on Nob Hill, built as James Flood's mansion by
 * Augustus Laver, 1886, and altered by Willis Polk after the fire of 1906.
 * Known: Connecticut brownstone, three storeys, corner quoins, a balustraded
 * roofline, windows between pilasters under pediments, a deep portico on
 * grouped square columns to California Street, the bronze fence on three
 * sides, the outline (OpenStreetMap) and 18 m surveyed to the top. Guessed:
 * each storey's height, the number of windows, and the fence's line.
 */
export const pacificUnion: typeof LANDMARK_BUILDERS = [["Pacific-Union Club", club]];

const brown: RGB = [0.295, 0.24, 0.205];
const pale = shade(brown, 1.16);
const roof: RGB = [0.16, 0.15, 0.145];
const bronze: RGB = [0.19, 0.2, 0.165];
const pane = { glass: [0.09, 0.095, 0.11] as RGB, lamp: [0.86, 0.62, 0.36] as RGB, color: brown };
// The plinth, three storeys, the cornice and the balustrade.
const [plinth, first, second, frieze, cornice, top] = [2.2, 7.4, 12.2, 15.2, 16.6, 18];
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

function club(g: GeoBuilder) {
  const f = g.frame(-122.4114, 37.7921, 9.2);
  // The wings end in half circles; the front and the back step out.
  const bow = (side: number): Point[] => Array.from({ length: 6 }, (_, i) => {
    const t = -Math.PI / 2 + (i * Math.PI) / 5;
    return [side * (26.2 + 4.4 * Math.cos(t)) + 0.4, 10.6 + side * 7.4 * Math.sin(t)];
  });
  const ring: Point[] = [
    [-16.9, 3.2], [-16.9, -5.6], [-7.6, -5.6], [-7.6, -8.2], [8.6, -8.2], [8.6, -5.6], [17.6, -5.6], [17.6, 3.2],
    ...bow(1), [17.6, 18], [17.6, 34.4], [12, 34.4], [12, 43.4], [-3.7, 43.4], [-3.7, 34.4], [-16.9, 34.4], [-16.9, 18], ...bow(-1),
  ];
  band(g, f, ring, 0.35, -5, plinth - 0.35, shade(brown, 0.84));
  band(g, f, ring, 0.55, plinth - 0.35, plinth, pale);
  facade(g, f, grow(ring, -0.05), [plinth - 0.1, first], 3.5, 1, { ...pane, wide: 0.36, tall: 0.6, deep: 0.45, lit: 0.55 });
  facade(g, f, grow(ring, -0.05), [first, second], 3.5, 1, { ...pane, wide: 0.36, tall: 0.6, deep: 0.45, lit: 0.45 });
  facade(g, f, grow(ring, -0.05), [second, frieze], 3.5, 1, { ...pane, wide: 0.36, tall: 0.5, deep: 0.4, lit: 0.3 });
  band(g, f, ring, 0.32, first - 0.3, first + 0.2, pale);
  band(g, f, ring, 0.32, second - 0.3, second + 0.2, pale);
  ring.forEach((a, i) => dress(g, f, a, ring[(i + 1) % ring.length], ring[(i + ring.length - 1) % ring.length]));
  band(g, f, ring, 0.2, frieze - 0.1, cornice - 0.6, shade(brown, 0.96));
  band(g, f, ring, 1, cornice - 0.6, cornice, pale);
  parapet(g, f, ring);
  g.deck(f, grow(ring, -0.6), cornice + 0.25, roof, MAT_STONE);
  portico(g, f);
  // Roof lights, lift house and chimneys, clear of the edge.
  g.box(f, 0.4, 12, 9, 6, cornice, cornice + 1.4, shade(roof, 1.3), MAT_STONE);
  g.frustum(f, 0.4, 12, 8.2, 5.2, cornice + 1.4, 5, 1, cornice + 2.9, [0.3, 0.235, 0.15], MAT_EMISSIVE);
  g.box(f, 0.4, 27, 5, 4, cornice, top + 1.1, shade(brown, 0.8), MAT_STONE);
  for (const [x, y] of [[-12.5, 2], [13.3, 2], [-12.5, 27], [13.3, 27]]) {
    g.box(f, x, y, 1.5, 2.6, cornice, top + 1.7, shade(brown, 0.92), MAT_STONE);
    g.box(f, x, y, 2, 3.1, top + 1.7, top + 2.05, pale, MAT_STONE);
  }
  fence(g, f);
}

/** Pilasters and a pediment at each window, and quoins at the corners. */
function dress(g: GeoBuilder, f: LocalFrame, a: Point, b: Point, before: Point) {
  const { wall, span } = along(g, f, a, b);
  const turn = (a[0] - before[0]) * (b[1] - a[1]) - (a[1] - before[1]) * (b[0] - a[0]);
  if (span < 3) return;
  const bays = Math.max(1, Math.round((span - 1) / 3.5)), bay = (span - 1) / bays;
  for (let i = 0; i < bays; i++) {
    const x = 0.5 + (i + 0.5) * bay, w = bay * 0.18;
    for (const [z0, z1, gable] of [[plinth, first, i % 2 === 0], [first, second, false]] as [number, number, boolean][]) {
      const head = z0 + (z1 - z0) * 0.845;
      for (const s of [-1, 1]) bar(g, wall, [x + s * (w + 0.3) - 0.17, x + s * (w + 0.3) + 0.17], [z0 + 0.8, head], 0.24, pale);
      bar(g, wall, [x - w - 0.62, x + w + 0.62], [head, head + 0.26], 0.54, pale);
      if (gable) {
        const [l, r, z] = [x - w - 0.62, x + w + 0.62, head + 0.26];
        g.tri(wall, [l, -0.54, z], [r, -0.54, z], [x, -0.54, z + 0.52], pale, MAT_STONE);
        g.panel(wall, [l, -0.54, z], [x, -0.54, z + 0.52], [x, 0, z + 0.52], [l, 0, z], shade(pale, 1.08), MAT_STONE);
        g.panel(wall, [x, -0.54, z + 0.52], [r, -0.54, z], [r, 0, z], [x, 0, z + 0.52], shade(pale, 1.08), MAT_STONE);
      }
    }
  }
  // Quoins: long and short blocks on the corners that stick out.
  if (turn > 0.5 && span > 7) for (let k = 0; k < 12; k++) {
    const z = plinth + 0.15 + k * 1.06;
    if (Math.abs(z - first + 0.4) < 0.75 || Math.abs(z - second + 0.4) < 0.75) continue;
    bar(g, wall, [0, k % 2 ? 0.6 : 0.9], [z, z + 0.78], 0.17, shade(pale, 0.96 + 0.08 * noise(k, span)));
  }
}

/** Balusters under a rail, between posts. */
function parapet(g: GeoBuilder, f: LocalFrame, ring: Point[]) {
  const line = grow(ring, 0.1), back = grow(ring, -0.32);
  line.forEach((a, i) => {
    const { wall, span } = along(g, f, a, line[(i + 1) % line.length]);
    const n = Math.max(1, Math.round(span / 0.62));
    for (let k = 1; k < n; k++) {
      const x = (k * span) / n;
      g.panel(wall, [x - 0.13, 0.2, cornice], [x + 0.13, 0.2, cornice], [x + 0.13, 0.2, top - 0.3], [x - 0.13, 0.2, top - 0.3], brown, MAT_STONE);
    }
    g.panel(wall, [0, 0, top - 0.3], [span, 0, top - 0.3], [span, 0, top], [0, 0, top], pale, MAT_STONE);
    const j = (i + 1) % line.length, [b, c, d] = [line[j], back[j], back[i]];
    g.panel(f, [...a, top], [...b, top], [...c, top], [...d, top], shade(pale, 1.06), MAT_STONE);
    g.panel(f, [...d, top - 0.3], [...c, top - 0.3], [...c, top], [...d, top], shade(pale, 0.8), MAT_STONE);
    if (span > 3) for (let k = 1; k < Math.round(span / 3.5); k++) g.box(wall, (k * span) / Math.round(span / 3.5), 0.2, 0.7, 0.75, cornice, top + 0.2, pale, MAT_STONE);
  });
  ring.forEach(([x, y], i) => { if (i < 8 || (i > 13 && i < 22)) g.box(f, x, y, 0.95, 0.95, cornice, top + 0.38, pale, MAT_STONE); });
}

/** The way in: grouped square columns under a balcony, and a broad flight of steps. */
function portico(g: GeoBuilder, f: LocalFrame) {
  const [l, r, y0, y1] = [-4.75, 5.75, -13.2, -7.95], floor = plinth - 0.17, beam = 5.7, deck = beam + 1.42;
  g.prism(f, box(l, r, y0, y1), -5, floor, shade(brown, 0.86), MAT_STONE, shade(pale, 0.95), MAT_STONE);
  for (const [x, y] of [[l + 0.75, y0 + 0.75], [r - 0.75, y0 + 0.75], [l + 0.75, -9.6], [r - 0.75, -9.6], [l + 2.7, y0 + 0.75], [r - 2.7, y0 + 0.75]]) {
    g.box(f, x, y, 0.95, 0.95, floor, beam - 0.35, pale, MAT_STONE);
    g.box(f, x, y, 1.25, 1.25, floor, floor + 0.4, pale, MAT_STONE);
    g.box(f, x, y, 1.3, 1.3, beam - 0.35, beam + 0.05, shade(pale, 1.08), MAT_STONE);
  }
  g.deck(f, box(l + 0.2, r - 0.2, y0 + 0.2, y1), beam + 0.3, shade(brown, 0.7), MAT_STONE);
  g.prism(f, box(l - 0.05, r + 0.05, y0 - 0.05, y1), beam, beam + 0.6, brown, MAT_STONE, brown, MAT_STONE);
  g.prism(f, box(l - 0.5, r + 0.5, y0 - 0.5, y1), beam + 0.6, deck, pale, MAT_STONE, pale, MAT_STONE);
  // The balcony's rail.
  const rail: [Point, Point][] = [[[l, y1], [l, y0]], [[l, y0], [r, y0]], [[r, y0], [r, y1]]];
  for (const [a, b] of rail) {
    const { wall, span } = along(g, f, a, b), n = Math.round(span / 0.55);
    for (let k = 1; k < n; k++) g.panel(wall, [(k * span) / n - 0.12, 0.17, deck], [(k * span) / n + 0.12, 0.17, deck], [(k * span) / n + 0.12, 0.17, deck + 0.85], [(k * span) / n - 0.12, 0.17, deck + 0.85], brown, MAT_STONE);
    bar(g, wall, [0.4, span - 0.4], [deck + 0.85, deck + 1.1], 0.36, pale, MAT_STONE, 0.36);
  }
  for (const x of [l + 0.2, r - 0.2]) g.box(f, x, y0 + 0.2, 0.85, 0.85, deck - 0.05, deck + 1.3, pale, MAT_STONE);
  // Doors in the shade, with a lamp over them.
  g.panel(f, [-0.9, -8.6, floor], [1.9, -8.6, floor], [1.9, -8.6, 5.4], [-0.9, -8.6, 5.4], [0.42, 0.29, 0.16], MAT_EMISSIVE);
  for (const x of [-0.95, 0.5, 1.95]) g.panel(f, [x - 0.09, -8.8, floor], [x + 0.09, -8.8, floor], [x + 0.09, -8.8, 5.4], [x - 0.09, -8.8, 5.4], [0.12, 0.09, 0.07], MAT_STEEL);
  g.cylinder(f, 0.5, -10.8, 0.22, 0.22, 4.7, 0.3, 0.3, 5.35, 8, [0.95, 0.74, 0.45], MAT_EMISSIVE);
  g.box(f, 0.5, -10.8, 0.09, 0.09, 5.35, beam + 0.1, bronze, MAT_STEEL);
  stairs(g, f, [-3, 4], [-22, -13.2], [-1.6, floor], 20, shade(pale, 0.92), -5);
  // Stepped cheeks on both sides of the flight.
  for (const x of [-3.7, 3.8]) for (let k = 0; k < 4; k++) {
    const [y, z] = [-13.2 - k * 2.2, floor + 0.35 - k * 0.92], [n, m] = [y - 2.2, x + 0.9];
    for (const u of [x, m]) g.panel(f, [u, n, -5], [u, y, -5], [u, y, z], [u, n, z], shade(brown, 0.95), MAT_STONE);
    g.panel(f, [x, n, z - 0.92], [m, n, z - 0.92], [m, n, z], [x, n, z], brown, MAT_STONE);
    g.panel(f, [x, n, z], [m, n, z], [m, y, z], [x, y, z], pale, MAT_STONE);
  }
}

/** The bronze fence on a stone kerb; it follows the slope of the hill. */
function fence(g: GeoBuilder, f: LocalFrame) {
  // Corners with the ground beside them, in metres from the mansion's level.
  const west: [number, number, number][] = [[-36, 40, 0.4], [-36, -23, -0.7], [-4.6, -23, -0.8]];
  const east: [number, number, number][] = [[5.6, -23, -0.9], [35, -23, -1.2], [35, 40, -1]];
  for (const line of [west, east]) for (let i = 0; i < 2; i++) {
    const [a, b] = [line[i], line[i + 1]], { wall, span } = along(g, f, [a[0], a[1]], [b[0], b[1]]);
    const z = (x: number) => a[2] + ((b[2] - a[2]) * x) / span;
    const strip = (y: number, low: number, high: number, color: RGB, mat: number) =>
      g.panel(wall, [0, y, z(0) + low], [span, y, z(span) + low], [span, y, z(span) + high], [0, y, z(0) + high], color, mat);
    for (const y of [-0.2, 0.2]) strip(y, -4, 0.55, shade(brown, 0.85), MAT_STONE);
    g.panel(wall, [0, -0.2, z(0) + 0.55], [span, -0.2, z(span) + 0.55], [span, 0.2, z(span) + 0.55], [0, 0.2, z(0) + 0.55], pale, MAT_STONE);
    strip(0, 0.75, 0.87, bronze, MAT_STEEL);
    strip(0, 1.95, 2.07, bronze, MAT_STEEL);
    const posts = Math.round(span / 3.2), bars = posts * 8;
    for (let k = 0; k < bars; k++) {
      const x = ((k + 0.5) * span) / bars;
      g.panel(wall, [x - 0.035, 0, z(x) + 0.87], [x + 0.035, 0, z(x) + 0.87], [x + 0.035, 0, z(x) + 1.95], [x - 0.035, 0, z(x) + 1.95], bronze, MAT_STEEL);
    }
    for (let k = i; k <= posts; k++) {
      const x = (k * span) / posts;
      g.box(wall, x, 0, 0.32, 0.32, z(x) + 0.5, z(x) + 2.3, shade(bronze, 1.15), MAT_STEEL);
    }
  }
}
