import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { along, band, noise, ribbons, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The San Francisco Federal Building at Seventh and Mission, Morphosis, 2007.
 * Known: a thin slab of eighteen floors and 234 feet; its sunny side hangs
 * behind a scrim of perforated stainless steel that folds over the roof and
 * comes down over the plaza as a canopy; the far side is glass behind upright
 * fins; a sky garden three floors tall opens through it; a four storey annex
 * stands on Mission. Outline from OpenStreetMap. Guessed: the folds, which
 * panels stand open, where along the front the garden is, the canopy's facets.
 */
export const federalBuilding: typeof LANDMARK_BUILDERS = [["San Francisco Federal Building", federal]];

const steel: RGB = [0.4, 0.42, 0.43];
const concrete: RGB = [0.42, 0.42, 0.41];
const glass: RGB = [0.1, 0.13, 0.14];

function federal(g: GeoBuilder) {
  const f = g.frame(-122.4122, 37.779, 45);
  const [x0, x1, top] = [-31.2, 84.2, 80.2], columns = 26, rows = 17, low = 12.5;
  const garden = (i: number, k: number) => i > 13 && i < 19 && k > 8 && k < 12;
  // The scrim is one sheet with creases; it stands off the wall behind it.
  const at = (i: number, k: number): Vec3 => {
    const x = x0 + ((x1 - x0) * i) / columns, z = low + ((top + 1.6 - low) * k) / rows;
    const crease = Math.abs(((i * 0.21 + k * 0.33) % 2) - 1) + 0.6 * Math.abs(((i * 0.13 - k * 0.27 + 9) % 2) - 1);
    return [x, 23.3 - 1.5 * crease - Math.max(0, 4 - k) * 0.55, z];
  };
  const inset = (p: Vec3[], by: number) => {
    const mid = [0, 1, 2].map((n) => p.reduce((sum, q) => sum + q[n] / 4, 0));
    return p.map((q) => q.map((v, n) => v + (mid[n] - v) * by) as unknown as Vec3);
  };
  for (let i = 0; i < columns; i++)
    for (let k = 0; k < rows; k++) {
      if (garden(i, k)) continue;
      const n = noise(i, k + 3), p = inset([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], 0.035);
      if (n > 0.93) continue;
      // Some panels stand open at the foot to let the air through.
      const swing = n < 0.12 ? 1.1 : 0;
      const [a, b] = [p[0], p[1]].map((q) => [q[0], q[1] - swing, q[2] + swing * 0.3] as Vec3);
      g.panel(f, a, b, p[2], p[3], shade(steel, 0.86 + 0.26 * noise(i + 40, k)), MAT_STEEL);
    }
  // Floors and lights behind it show in the gaps and in the garden.
  const { wall, span } = along(g, f, [x0 + 0.5, 23.95], [x1 - 0.5, 23.95]);
  g.panel(wall, [0, 0, -4], [span, 0, -4], [span, 0, top], [0, 0, top], glass, MAT_STONE);
  const [gx0, gx1, gz0, gz1] = [at(14, 0)[0] - x0 - 0.5, at(19, 0)[0] - x0 - 0.5, at(0, 9)[2], at(0, 12)[2]];
  g.panel(wall, [gx0, -0.3, gz0], [gx1, -0.3, gz0], [gx1, -0.3, gz1], [gx0, -0.3, gz1], [0.4, 0.34, 0.26], MAT_EMISSIVE);
  g.box(wall, (gx0 + gx1) / 2, -1.75, gx1 - gx0 + 0.6, 2.5, gz0 - 0.4, gz0 + 0.4, concrete, MAT_STONE);
  g.box(wall, (gx0 + gx1) / 2, -1.75, gx1 - gx0 + 0.6, 2.5, gz1 - 0.2, gz1 + 0.5, concrete, MAT_STONE);
  for (let i = 0; i < 4; i++) g.cylinder(wall, gx0 + 3 + i * 5.4, -1.3, 0.35, 0.35, gz0 + 0.4, 0.35, 0.35, gz1 - 0.2, 8, concrete, MAT_STONE);

  // Over the edge of the roof the sheet folds back, higher at one end.
  const crest = (i: number): Vec3 => { const p = at(i, rows); return [p[0], 31 + 2 * noise(i), top + 2.6 + 1.6 * Math.abs(((i * 0.17) % 2) - 1)]; };
  for (let i = 0; i < columns; i++) {
    const p = inset([at(i, rows), at(i + 1, rows), crest(i + 1), crest(i)], 0.03);
    g.panel(f, p[0], p[1], p[2], p[3], shade(steel, 0.95 + 0.2 * noise(i, 70)), MAT_STEEL);
    const [a, b] = [crest(i), crest(i + 1)];
    g.panel(f, a, b, [b[0], 55, top + 0.6], [a[0], 55, top + 0.6], shade(steel, 0.75 + 0.12 * noise(i, 80)), MAT_STEEL);
  }
  // The canopy: long facets that come down to the plaza and stand on props.
  const edge: Vec3[] = [[18, 6, 9.4], [31, -1, 6.6], [45, 3, 10.5], [58, -6, 7.4], [70, 0, 11], [82.5, 7, 8.6]];
  for (let i = 0; i < 5; i++) {
    const hang = (k: number): Vec3 => { const x = edge[k][0] + 0.8; return [x, 19.5, 14.2 + 1.6 * (k % 2)]; };
    const p = inset([edge[i], edge[i + 1], hang(i + 1), hang(i)], 0.012);
    g.tri(f, p[0], p[1], p[2], shade(steel, 1.02), MAT_STEEL);
    g.tri(f, p[0], p[2], p[3], shade(steel, 0.88), MAT_STEEL);
  }
  const world = (p: Vec3): Vec3 => [...g.lngLatAt(f, p[0], p[1]), p[2]];
  for (const [i, x, y] of [[1, 34, 2], [2, 44, 6], [3, 56, -2], [4, 69, 4]])
    for (const s of [-1.6, 1.6]) g.strutLngLat(world([x + s, y, -4]), world([edge[i][0], edge[i][1] + 1.2, edge[i][2] + 0.5]), 0.2, concrete, MAT_STONE);

  // The cool side: green glass behind fins, with a walkway every three floors.
  const north = along(g, f, [x1, 56], [x0 + 0.6, 56]);
  ribbons(g, north.wall, [0, north.span], [-4, top + 0.4], 19, 4.6, { tall: 0.8, deep: 0.25, color: shade(concrete, 0.8), glass: [0.12, 0.17, 0.17], lit: 0.14 });
  const fins = Math.round(north.span / 2.3);
  for (let i = 0; i <= fins; i++)
    for (let k = 0; k < 6; k++) {
      const n = noise(i, k + 20);
      const x = 0.2 + (i * (north.span - 0.4)) / fins, [z, y] = [6.2 + k * 12.3, 17.9 + k * 12.3];
      g.panel(north.wall, [x, -0.55, z], [x, -1.4, z], [x, -1.4, y], [x, -0.55, y], [0.3 + 0.06 * n, 0.37 + 0.06 * n, 0.37 + 0.06 * n], MAT_STEEL);
    }
  for (let k = 0; k < 7; k++) g.box(north.wall, north.span / 2, -1.02, north.span, 1.1, 5.9 + k * 12.3, 6.2 + k * 12.3, shade(steel, 0.8), MAT_STEEL);
  // The narrow ends are concrete with one strip of glass.
  for (const [a, b] of [[[x1 + 0.1, 24], [x1 + 0.1, 55.9]], [[x0 + 0.3, 55.9], [x0 + 0.3, 24]]] as [Point, Point][]) {
    const e = along(g, f, a, b);
    ribbons(g, e.wall, [12, 20], [-4, top + 0.4], 19, 4, { tall: 0.7, deep: 0.25, color: concrete, lit: 0.3 });
    for (const [l, r] of [[0, 11.9], [20.1, e.span]]) g.panel(e.wall, [l, -0.25, -4], [r, -0.25, -4], [r, -0.25, top + 0.4], [l, -0.25, top + 0.4], concrete, MAT_STONE);
  }
  g.flatPoly(f, [[x0 + 0.4, 24], [x1, 24], [x1, 55.9], [x0 + 0.4, 55.9]], top + 0.2, shade(concrete, 0.6), MAT_STONE);

  // The annex along Mission Street, and a lid of the same steel.
  const annex: Point[] = [[-19.4, -50], [17.4, -50], [17.4, 21], [-19.4, 21]];
  annex.forEach((a, i) => {
    if (i === 2) return;
    const w = along(g, f, a, annex[(i + 1) % 4]);
    ribbons(g, w.wall, [0, w.span], [-3, 21.2], 5, 4.4, { tall: 0.52, deep: 0.35, color: concrete, lit: 0.22 });
  });
  band(g, f, annex, 0.4, 21.2, 21.9, shade(concrete, 1.1));
  for (let i = 0; i < 8; i++) {
    const y = -49 + i * 8.5, lift = i % 2 ? 1.5 : 0.7, next = i % 2 ? 0.7 : 1.5;
    g.panel(f, [-14, y, 22.1 + lift], [12, y, 22.1 + lift * 0.8], [12, y + 8.3, 22.1 + next * 0.8], [-14, y + 8.3, 22.1 + next], shade(steel, 0.85 + 0.15 * noise(i)), MAT_STEEL);
  }
}
