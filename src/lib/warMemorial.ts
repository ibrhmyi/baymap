import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { along, band, bar, grow, noise, openings, shade, stairs } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { memorialCourt } from "./memorialCourt";

/**
 * The War Memorial of 1932 across Van Ness Avenue from City Hall, by Arthur
 * Brown Jr. (the opera house with G. Albert Lansburgh): the Opera House and
 * the Veterans Building are twins either side of a formal court. Known: the
 * outlines, their measured height, the opera house's 44 m stage tower, a
 * colonnade of paired Roman Doric columns before colossal arched windows over
 * a rusticated basement. Guessed: where the stage tower stands, the pitch of
 * the roofs and the dormers.
 */
export const warMemorial: typeof LANDMARK_BUILDERS = [["War Memorial Opera House", opera], ["War Memorial Veterans Building", veterans], ...memorialCourt];

const granite: RGB = [0.535, 0.51, 0.46];
const lead: RGB = [0.2, 0.215, 0.235];
const flat: RGB = [0.3, 0.295, 0.285];
const bronze: RGB = [0.17, 0.13, 0.08];
// Levels: the terrace, the main floor, the entablature, the cornice and the roof.
const levels = [1.1, 7.6, 19.4, 21.4, 22.9, 28.8], [terrace, main, frieze, , parapet] = levels;

const place = (g: GeoBuilder, y = 0) => {
  const f = g.frame(-122.4206, 37.7786, 9.2);
  return g.frame(...g.lngLatAt(f, 0, y), 9.2);
};

const rect = (x0: number, x1: number, y: number): Point[] => [[x0, -y], [x1, -y], [x1, y], [x0, y]];

function opera(g: GeoBuilder) {
  const f = place(g, 1.6);
  block(g, f, [[-78.9, -23.2], [-61.4, -23.2], [-61.4, -27], [-2.62, -27], [-2.62, 27], [-61.4, 27], [-61.4, 23.2], [-78.9, 23.2]], 3);
  // The stage tower.
  const tower = rect(-63, -37, 18.2);
  g.prism(f, tower, parapet, 41.8, shade(granite, 0.92), MAT_STONE, flat, MAT_STONE);
  tower.forEach((a, i) => {
    const { wall, span } = along(g, f, a, tower[(i + 1) % 4]), n = Math.round(span / 5.2);
    for (let k = 0; k < n; k++) bar(g, wall, [(k + 0.18) * (span / n), (k + 0.82) * (span / n)], [30.2, 40.4], 0.25, shade(granite, 1.02));
  });
  band(g, f, tower, 0.5, 41.8, 42.6, granite);
  band(g, f, tower, -0.3, 42.6, 44, granite);
}

function veterans(g: GeoBuilder) {
  block(g, place(g, 109.6), rect(-61.4, -2.62, 25.8), 1);
}

/** Both houses: the front with its two end pavilions, and the rooms behind. */
function block(g: GeoBuilder, f: LocalFrame, rear: Point[], hidden: number) {
  storeys(g, f, rect(-2.4, 22.8, 27.6), rect(-2.4, 20, 27.6), 1, 3);
  for (const s of [-1, 1]) {
    const y: Point = s < 0 ? [-35.9, -27.4] : [27.4, 35.9], ring: Point[] = [[0.8, y[0]], [16.2, y[0]], [16.2, y[1]], [0.8, y[1]]];
    storeys(g, f, ring, ring, 3 + s, s < 0 ? 2 : 0, 0.2);
  }
  storeys(g, f, rear, rear, 7, hidden, -0.2);

  // The colonnade: eight pairs of columns, and a loggia behind them.
  const front = g.frame(...g.lngLatAt(f, 20, -27.6), 99.2), span = 55.2, end = 5.35, bay = (span - 2 * end) / 7, out = -1.75;
  for (let i = 0; i <= 7; i++) for (const s of [-1, 1]) {
    const x = end + i * bay + s * 0.95;
    g.box(front, x, out, 1.68, 1.75, main, main + 0.8, granite, MAT_STONE);
    g.cylinder(front, x, out, 0.68, 0.68, main + 0.8, 0.57, 0.57, frieze - 0.75, 14, shade(granite, 1.08), MAT_STONE);
    g.cylinder(front, x, out, 0.62, 0.62, frieze - 0.75, 0.82, 0.82, frieze - 0.35, 14, granite, MAT_STONE);
    g.box(front, x, out, 1.7, 1.7, frieze - 0.35, frieze + 0.05, granite, MAT_STONE);
  }
  for (let i = 0; i < 7; i++) {
    // Balusters between the pairs, and a bronze lantern in each arch.
    const x = end + (i + 0.5) * bay;
    g.box(front, x, out, bay - 3.7, 0.35, main + 0.75, main + 1.05, granite, MAT_STONE);
    for (let k = 0; k < 6; k++) g.box(front, x + (k - 2.5) * 0.42, out, 0.17, 0.17, main, main + 0.75, shade(granite, 0.9), MAT_STONE);
    g.cylinder(front, x, -0.75, 0.24, 0.24, main + 5.6, 0.3, 0.3, main + 6.5, 6, [0.86, 0.66, 0.4], MAT_EMISSIVE, bronze, MAT_STEEL);
  }
  // The ends of the loggia are solid.
  for (const x of [1.75, span - 1.75]) g.box(front, x, -1.25, 2.9, 2.6, main, frieze + 0.1, granite, MAT_STONE);

  // Doors of bronze and glass on the terrace, with steps down to Van Ness.
  const street = g.frame(...g.lngLatAt(f, 22.8, -27.6), 99.2);
  for (let i = 1; i < 6; i++) {
    const x = end + (i + 0.5) * bay;
    bar(g, street, [x - 2.1, x + 2.1], [6, 6.5], 0.75, granite);
    bar(g, street, [x - 1.74, x + 1.74], [terrace + 0.2, 5.8], 0.36, bronze, MAT_STEEL);
    for (const s of [-1, 1]) bar(g, street, [x + s * 0.72 - 0.52, x + s * 0.72 + 0.52], [terrace + 0.4, 5.4], 0.54, [0.66, 0.47, 0.26], MAT_EMISSIVE);
  }
  g.box(f, 24.4, 0, 3.2, 47, -1.5, terrace - 0.2, shade(granite, 0.82), MAT_STONE);
  stairs(g, g.frame(...g.lngLatAt(f, 28.4, 0), 99.2), [-20, 20], [0, 2.45], [-0.3, terrace - 0.4], 7, shade(granite, 0.8), -1.5);
  for (const y of [-21, 21]) g.box(f, 27.6, y, 2.4, 1.6, -1.5, terrace + 0.7, granite, MAT_STONE);
}

/** One mass from the pavement to the lead roof; the upper floors may stand back. */
function storeys(g: GeoBuilder, f: LocalFrame, low: Point[], high: Point[], seed: number, hidden: number, up = 0) {
  const [terrace, main, frieze, cornice, parapet, roof] = levels.map((z) => z + up);
  const stone = { color: granite, lamp: [0.76, 0.55, 0.33] as RGB, glass: [0.1, 0.115, 0.14] as RGB };
  band(g, f, low, 0.3, -2, terrace, shade(granite, 0.86));
  // Deep joints run round the rusticated basement.
  for (const z of [1.7 + up, 6.25 + up]) band(g, f, low, 0.2, z, z + 0.45, shade(granite, 0.98));
  band(g, f, low, 0.4, main - 0.5, main, granite);
  const plinth = grow(low, -0.6), tall = { ...stone, arch: true, rows: 1, wide: 0.46, tall: 0.86, deep: 0.65, lit: 0.55 }, glass = grow(high, -0.65);
  // The wall that leans on the next mass has no windows.
  plinth.forEach((a, i) => {
    const { wall, span } = along(g, f, a, plinth[(i + 1) % plinth.length]);
    if (i !== hidden) openings(g, wall, [-0.6, span + 0.6], [terrace, main - 0.5], { ...stone, columns: Math.max(1, Math.round(span / 6.3)), rows: 1, color: shade(granite, 0.94), wide: 0.34, tall: 0.56, deep: 0.6, lit: 0.35 });
  });
  glass.forEach((a, i) => {
    if (i === hidden) return;
    const { wall, span } = along(g, f, a, glass[(i + 1) % glass.length]);
    // Behind the columns the seven arches keep step with them.
    const loggia = low !== high && i === 1, rim = loggia ? 4.7 : span < 6 ? 0.65 : -0.65;
    openings(g, wall, [rim, span - rim], [main, frieze], { ...tall, columns: loggia ? 7 : Math.max(1, Math.round((span + 1.3) / 6.37)) });
  });
  high.forEach((a, i) => {
    const { wall, span } = along(g, f, a, high[(i + 1) % high.length]), n = Math.round(span / 6.37);
    if (span < 9 || i === hidden || (low !== high && i === 1)) return;
    for (let k = 0; k <= n; k++) for (const s of k === 0 ? [1] : k === n ? [-1] : [-1, 1]) {
      // None in the corner where the stage meets the hall.
      if (high.length > 4 && ((i === 0 && k === n) || (i === 6 && k === 0))) continue;
      const x = (k * span) / n + s * 0.75;
      bar(g, wall, [x - 0.5, x + 0.5], [main + 0.5, frieze - 0.4], 0.4, shade(granite, 1.06));
      bar(g, wall, [x - 0.67, x + 0.67], [frieze - 0.6, frieze - 0.2], 0.6, granite);
    }
  });
  band(g, f, low, 0.2, frieze, cornice - 0.8, granite);
  band(g, f, low, up < 0 ? 1.1 : 0.95, cornice - 0.8, cornice, shade(granite, 1.08));
  g.prism(f, grow(low, -0.2), cornice, parapet, granite, MAT_STONE, flat, MAT_STONE);
  // The lead roof leans back to a flat top.
  const lean = up > 0 ? 2.9 : 4.6, [a, b] = [grow(low, -1.7), grow(low, -lean)];
  a.forEach((p, i) => {
    const j = (i + 1) % a.length;
    g.panel(f, [...p, parapet] as Vec3, [...a[j], parapet] as Vec3, [...b[j], roof - 0.5] as Vec3, [...b[i], roof - 0.5] as Vec3, shade(lead, 0.95 + 0.1 * noise(i, seed)), MAT_STONE);
    const { wall, span } = along(g, f, p, a[j]), n = Math.round(span / 6.37);
    if (span < 20 || i === hidden) return;
    for (let k = 1; k < n; k++) {
      const x = (k * span) / n;
      // A stone dormer with a round-headed light.
      g.box(wall, x, 0.95, 1.9, 2.1, parapet - 0.2, parapet + 2.3, granite, MAT_STONE);
      g.box(wall, x, 0.9, 2.3, 2.4, parapet + 2.3, parapet + 2.6, shade(granite, 1.08), MAT_STONE);
      const [lng, lat] = g.lngLatAt(wall, x, -0.3);
      openings(g, { ...wall, lng, lat }, [-0.72, 0.72], [parapet + 0.15, parapet + 2.15], { ...tall, columns: 1, wide: 0.7, deep: 0.2, lit: 0 });
    }
  });
  g.prism(f, grow(low, 0.3 - lean), roof - 0.5, roof, shade(lead, 1.2), MAT_STONE, flat, MAT_STONE);
}
