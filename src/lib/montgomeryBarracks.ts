import { barracksYards } from "./barracksYards";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB } from "./landmarks3d";
import { mainParade } from "./mainParade";
import { along, band, bar, facade, hipped, noise, ribbons, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STONE } from "./materials";

/**
 * The five barracks on Montgomery Street at the Presidio's Main Post, 1895 to
 * 1897; one is the Walt Disney Family Museum, another the Lodge. Known: brick
 * in the Colonial Revival, large and symmetrical, overhanging hipped roofs
 * with projecting dormers, red roofs and white porches to the parade ground;
 * the outlines (OpenStreetMap); 12.4 to 13 m surveyed. Guessed: the number of
 * windows, the porches' columns, the chimneys and the museum's glass hall.
 */
const row: [string, number, boolean?][] = [["Walt Disney Family Museum", -3.6, true], ["Presidio Barracks 103", -64.5], ["Presidio Barracks 102", -125.7], ["Presidio Barracks 101", -186], ["Lodge at the Presidio", 58]];

export const montgomeryBarracks: typeof LANDMARK_BUILDERS = [...mainParade, ...barracksYards, ...row.map(([name, y, museum]) => [name, (g) => barracks(g, g.frame(...g.lngLatAt(g.frame(-122.4587, 37.8014, -30), 0, y), -30), !!museum)] as (typeof LANDMARK_BUILDERS)[number])];

const brick: RGB = [0.37, 0.25, 0.205];
const sand: RGB = [0.42, 0.385, 0.33];
const white: RGB = [0.58, 0.565, 0.525];
const red: RGB = [0.265, 0.155, 0.13];
const pane = { glass: [0.1, 0.115, 0.14] as RGB, lamp: [0.88, 0.65, 0.4] as RGB };
const box = (x0: number, x1: number, y0: number, y1: number): Point[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const [base, floor, eaves] = [1.1, 4.8, 8.9];

function barracks(g: GeoBuilder, f: LocalFrame, museum: boolean) {
  const ring: Point[] = [
    [18.9, -23.3], [18.9, -7], [14.2, -7], [14.2, 7], [18.9, 7], [18.9, 23.3], [0.6, 23.3], [0.6, 22.6], [-19, 22.6], [-19, 10.4], [0.6, 10.4],
    [0.6, -10.4], [-19, -10.4], [-19, -22.6], [0.6, -22.6], [0.6, -23.3],
  ];
  band(g, f, ring, 0.2, -3, base, sand);
  facade(g, f, ring, [base - 0.1, floor], 3, 1, { ...pane, color: brick, wide: 0.36, tall: 0.62, deep: 0.36, lit: 0.4 });
  facade(g, f, ring, [floor, eaves], 3, 1, { ...pane, color: brick, wide: 0.36, tall: 0.54, deep: 0.36, lit: 0.35 });
  band(g, f, ring, 0.2, floor - 0.1, floor + 0.14, sand);
  band(g, f, ring, 0.28, eaves - 1.06, eaves - 0.7, white);
  // Stone lintels over the windows would be lost at this size; the eaves carry brackets instead.
  ring.forEach((a, i) => {
    const { wall, span } = along(g, f, a, ring[(i + 1) % ring.length]), n = Math.round(span / 1.5);
    if (span > 5) for (let k = 1; k < n; k++) bar(g, wall, [(k * span) / n - 0.11, (k * span) / n + 0.11], [eaves - 0.88, eaves - 0.48], 0.72, white);
  });

  // The middle, a pavilion at each end, and two wings behind.
  hipped(g, f, [0.6, 14.2], [-9.15, 9.15], eaves, 3.4, red, 0.8);
  for (const s of [-1, 1]) {
    const [y0, y1] = s < 0 ? [-23.3, -7] : [7, 23.3], [n0, n1] = s < 0 ? [-22.6, -10.4] : [10.4, 22.6];
    hipped(g, f, [0.6, 18.9], [y0, y1], eaves + 0.22, 3.9, red, 0.95);
    hipped(g, f, [-19, 7], [n0, n1], eaves + 0.44, 2.9, red, 0.8);
    dormer(g, f, 16.6, s * 15.15, 0);
    dormer(g, f, 9.7, s * 21.2, s * 90);
    for (const x of [-13, -5]) dormer(g, f, x, s * 20.4, s * 90, 0.85);
    chimney(g, f, 6.5, s * 9.6);
    chimney(g, f, -9.5, s * 14);
  }
  for (const y of [-3.6, 3.6]) dormer(g, f, 11.4, y, 0, 0.9);
  porch(g, f);
  if (!museum) return;
  // The museum's hall of glass between its two wings.
  g.prism(f, box(-16.2, 1.2, -9.9, 9.9), -3, 0.8, sand, MAT_STONE, sand, MAT_STONE);
  const glass = along(g, f, [-16.4, 10.1], [-16.4, -10.1]);
  ribbons(g, glass.wall, [0, glass.span], [0.55, 7.5], 2, 1.7, { color: [0.26, 0.265, 0.27], tall: 0.88, deep: 0.2, lit: 0.7, glass: pane.glass, lamp: pane.lamp });
  g.prism(f, box(-16.9, 1.2, -10, 10), 7.4, 7.7, [0.3, 0.3, 0.3], MAT_STONE, [0.2, 0.2, 0.205], MAT_STONE);
}

/** A white dormer whose window looks out of the roof. */
function dormer(g: GeoBuilder, f: LocalFrame, x: number, y: number, turn: number, size = 1) {
  const d = g.frame(...g.lngLatAt(f, x, y), (Math.atan2(f.sin, f.cos) * 180) / Math.PI + turn), [w, z0, z1] = [1.25 * size, eaves + 0.4, eaves + 3.1 * size];
  g.prism(d, box(-3.4, 0, -w, w), z0, z1, white, MAT_STONE, white, MAT_STONE);
  const lit = noise(x, y) < 0.45;
  for (const s of [-0.52, 0.52]) g.panel(d, [0.17, (s - 0.42) * w, z0 + 1.35], [0.17, (s + 0.42) * w, z0 + 1.35], [0.17, (s + 0.42) * w, z1 - 0.25], [0.17, (s - 0.42) * w, z1 - 0.25], lit ? shade(pane.lamp, 0.75) : pane.glass, lit ? MAT_EMISSIVE : MAT_STONE);
  const [e, o, top] = [w + 0.3, 0.4, z1 + 0.95 * size];
  for (const s of [-1, 1]) g.panel(d, [o, s * e, z1], [-0.6, 0, top], [-4.4, 0, top], [-4.4, s * e, z1], shade(red, 0.96 + s * 0.06), MAT_STONE);
  g.tri(d, [o, -e, z1], [o, e, z1], [-0.6, 0, top], red, MAT_STONE);
}

function chimney(g: GeoBuilder, f: LocalFrame, x: number, y: number) {
  g.box(f, x, y, 1, 1.6, eaves + 1, eaves + 5.4, shade(brick, 0.92), MAT_STONE);
  g.box(f, x, y, 1.35, 1.95, eaves + 5.4, eaves + 5.75, sand, MAT_STONE);
}

/** Two storeys of white porch between the pavilions, with the way in. */
function porch(g: GeoBuilder, f: LocalFrame) {
  const [x0, x1, w] = [14.03, 17.7, 5.95], n = 6;
  g.prism(f, box(x0, x1, -w, w), -3, base - 0.2, sand, MAT_STONE, shade(white, 0.7), MAT_STONE);
  g.prism(f, box(x0, x1, -w, w), floor - 0.65, floor - 0.3, white, MAT_STONE, shade(white, 0.75), MAT_STONE);
  g.deck(f, box(x0, x1, -w, w), floor - 0.65, shade(white, 0.6), MAT_STONE);
  g.panel(f, [x1 + 0.45, -w, eaves - 0.35], [x1 + 0.45, w, eaves - 0.35], [x0, w, eaves + 0.75], [x0, -w, eaves + 0.75], red, MAT_STONE);
  g.prism(f, box(x1 - 0.35, x1 + 0.2, -w, w), eaves - 0.9, eaves - 0.42, white, MAT_STONE, white, MAT_STONE);
  for (let i = 0; i <= n; i++) {
    const y = -w + 0.3 + (i * (w - 0.3) * 2) / n;
    for (const [a, b] of [[base - 0.2, floor - 0.65], [floor - 0.3, eaves - 0.9]]) {
      g.cylinder(f, x1 - 0.25, y, 0.17, 0.17, a, 0.14, 0.14, b, 8, white, MAT_STONE);
      g.box(f, x1 - 0.25, y, 0.44, 0.44, b - 0.36, b - 0.16, white, MAT_STONE);
    }
  }
  for (const z of [base - 0.2, floor - 0.3]) for (let i = 0; i < n; i++) {
    if (z < 1 && (i === 2 || i === 3)) continue;
    const [a, b] = [i, i + 1].map((k) => -w + 0.3 + (k * (w - 0.3) * 2) / n);
    for (const [u, v] of [[0.15, 0.24], [0.88, 0.98]]) g.panel(f, [x1 - 0.25, a, z + u], [x1 - 0.25, b, z + u], [x1 - 0.25, b, z + v], [x1 - 0.25, a, z + v], white, MAT_STONE);
    for (let k = 1; k < 7; k++) { const y = a + ((b - a) * k) / 7; g.panel(f, [x1 - 0.25, y - 0.04, z + 0.24], [x1 - 0.25, y + 0.04, z + 0.24], [x1 - 0.25, y + 0.04, z + 0.88], [x1 - 0.25, y - 0.04, z + 0.88], white, MAT_STONE); }
  }
  const way = g.frame(...g.lngLatAt(f, x1 + 2.4, 0), (Math.atan2(f.sin, f.cos) * 180) / Math.PI + 90);
  stairs(g, way, [-2, 2], [0, 2.4], [-0.2, base - 0.2], 6, sand, -3);
}
