import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_GLASS_MOD, MAT_STEEL, MAT_STONE } from "./materials";
import { tree } from "./planting";

/**
 * What stands around the towers of the Financial District north of Market:
 * lobbies, plazas and crowns that a footprint and a height cannot give.
 * Metres from the middle of each building, on the ground under it.
 */
export const financialDistrict: typeof LANDMARK_BUILDERS = [
  ["101 California lobby", california101],
  ["One Sansome conservatory", sansomeBank],
  ["Two Embarcadero Center podium", twoEmbarcadero],
  ["Three Embarcadero Center", threeEmbarcadero],
  ["Called to Rise", calledToRise],
];

const lamp: RGB = [0.72, 0.57, 0.4];
const shade = (color: RGB, by: number) => color.map((c) => c * by) as RGB;
const noise = (i: number, k = 0) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;

/** A frame along the wall from a to b: x runs along it, y to its left. */
function along(g: GeoBuilder, f: LocalFrame, a: Point, b: Point) {
  const turn = (Math.atan2(f.sin, f.cos) + Math.atan2(b[1] - a[1], b[0] - a[0])) * (180 / Math.PI);
  return { wall: g.frame(...g.lngLatAt(f, ...a), turn), span: Math.hypot(b[0] - a[0], b[1] - a[1]) };
}

/** The seen faces of a block before the wall: no back, or it would flicker. */
function slab(
  g: GeoBuilder, wall: LocalFrame, l: number, r: number, y0: number, y1: number, lo: number, hi: number, color: RGB, material = MAT_STONE, ends: boolean | "left" = true, soffit = false,
) {
  g.panel(wall, [l, y1, lo], [r, y1, lo], [r, y1, hi], [l, y1, hi], color, material);
  for (const u of ends === "left" ? [l] : ends ? [l, r] : []) g.panel(wall, [u, y0, lo], [u, y1, lo], [u, y1, hi], [u, y0, hi], color, material);
  for (const z of soffit ? [lo, hi] : [hi]) g.panel(wall, [l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z], color, material);
}

/** Tall glass at dusk with the lights on behind it, brightest at the floor. */
function litGlass(
  g: GeoBuilder, wall: LocalFrame, [left, right]: Point, y: number, [low, high]: Point, columns: number, rows: number, color = lamp,
) {
  const [w, h] = [(right - left) / columns, (high - low) / rows];
  for (let i = 0; i < columns; i++)
    for (let k = 0; k < rows; k++) {
      const [x, z] = [left + i * w, low + k * h];
      const tone = shade(color, (0.95 - (0.5 * k) / rows) * (0.82 + 0.3 * noise(i + left, k)));
      g.panel(wall, [x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h], tone, MAT_EMISSIVE);
    }
}

/** Slabs of paving over a triangle, with open joints between them. */
function pave(g: GeoBuilder, f: LocalFrame, triangle: Point[], slab: number, turn: number, z: number, color: RGB) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const local = triangle.map(([x, y]): Point => [(x * c + y * s) / slab, (y * c - x * s) / slab]);
  const [us, vs] = [local.map((p) => p[0]), local.map((p) => p[1])];
  const gap = 0.03;
  const cut = (ring: Point[], axis: 0 | 1, at: number, sign: number) => ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length];
    const [d, e] = [(p[axis] - at) * sign, (q[axis] - at) * sign];
    const cross: Point[] = d * e < 0 ? [[p[0] + ((q[0] - p[0]) * d) / (d - e), p[1] + ((q[1] - p[1]) * d) / (d - e)]] : [];
    return d >= 0 ? [p, ...cross] : cross;
  });
  for (let u = Math.floor(Math.min(...us)); u < Math.max(...us); u++)
    for (let v = Math.floor(Math.min(...vs)); v < Math.max(...vs); v++) {
      let ring = cut(cut(local, 0, u + gap, 1), 0, u + 1 - gap, -1);
      ring = cut(cut(ring, 1, v + gap, 1), 1, v + 1 - gap, -1);
      if (ring.length < 3) continue;
      const tone = shade(color, 0.93 + 0.12 * noise(u + 90, v));
      const at = ([x, y]: Point): Vec3 => [(x * c - y * s) * slab, (x * s + y * c) * slab, z];
      for (let i = 1; i < ring.length - 1; i += 2)
        g.panel(f, at(ring[0]), at(ring[i]), at(ring[i + 1]), at(ring[Math.min(i + 2, ring.length - 1)]), tone, MAT_STONE);
    }
}

/**
 * 101 California Street, Johnson/Burgee, 1982: a faceted cylinder of granite
 * and glass bands with a seven-storey glass lobby cut into its foot, on a
 * triangular granite plaza with terraced flower beds. The plaza, its three
 * beds and the lobby's glass walls stand where OpenStreetMap maps them. That
 * the cylinder closes above the lobby follows from the descriptions of it; the
 * columns' places, the tiers of the beds and the colours are guesses.
 * https://en.wikipedia.org/wiki/101_California_Street
 */
function california101(g: GeoBuilder) {
  const f = g.frame(-122.397837, 37.792869);
  const granite: RGB = [0.45, 0.375, 0.34], coping: RGB = [0.54, 0.46, 0.42];
  const bronze: RGB = [0.2, 0.18, 0.17];
  const storey = 182.9 / 48, foot = 7 * storey, top = 182.9;
  const [corner, notch, east]: Point[] = [[-72.4, 44.7], [-28.1, 13.1], [-17.2, 28.6]];

  // A glass wall in a deep frame, before the wall the survey has there.
  const curtain = (a: Point, b: Point, high: number, foot: number) => {
    const { wall, span } = along(g, f, a, b);
    const bays = Math.round(span / 3.7);
    litGlass(g, wall, [0, span], 0.25, [0.3, high], bays * 2, Math.round(high / 1.9));
    for (let k = 0; k < bays; k++) g.box(wall, (span * (k + 0.5)) / bays, 0.26, 0.16, 0.34, 0.3, high, bronze, MAT_STEEL);
    for (let k = 0; k <= bays; k++)
      g.box(wall, (span * k) / bays, 0.33, 0.36, 1.06, 0.3, high, bronze, MAT_STEEL);
    for (let z = storey + foot; z < high - 1; z += storey)
      g.box(wall, span / 2, 0.3, span, 0.6, z - 0.09, z + 0.09, bronze, MAT_STEEL);
    g.box(wall, span / 2, 0.6, span + 0.6, 0.8, high, high + 0.7, granite, MAT_STONE, coping);
  };
  curtain(corner, notch, 15.4, 0.3);
  curtain(notch, east, foot - 1.3, 0.6);
  // The same line comes out on the far side, in a low glass wedge.
  g.prism(f, [[-1.2, -25.9], [-0.6, -28.4], [22, -24.6], [11.8, -16.9]], 0, 15.2, [0.4, 0.42, 0.42], MAT_GLASS_MOD, coping, MAT_STONE);
  {
    const { wall, span } = along(g, f, [22, -24.6], [-0.6, -28.4]);
    for (let k = 0; k <= 6; k++) g.box(wall, (span * k) / 6, 0.15, 0.24, 0.8, 0.2, 15, bronze, MAT_STEEL);
    g.box(wall, span / 2, 0.22, span + 0.5, 0.7, 15.4, 16.1, granite, MAT_STONE, coping);
  }

  // Overhead the cylinder is whole again: the survey's sawtooth, carried on.
  const [cx, cy] = [-10.74, 1.12];
  const ring: Point[] = [[-32.3, 16.4]];
  const teeth = 11, from = 145, step = (from - 103.4) / teeth;
  for (let i = 0; i < teeth; i++)
    for (const [t, r] of [[0.12, 28.15], [0.62, 27.2]]) {
      const a = ((from - (i + t) * step) * Math.PI) / 180;
      ring.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  ring[ring.length - 1] = east;
  const pane: RGB = [0.6, 0.575, 0.55];
  for (let i = 0; i < ring.length - 1; i++) {
    const { wall, span } = along(g, f, ring[i], ring[i + 1]);
    const band = (lo: number, hi: number, out: number, color: RGB, material: number) =>
      g.panel(wall, [0, out, lo], [span, out, lo], [span, out, hi], [0, out, hi], color, material);
    for (let floor = 7; floor < 48; floor++) {
      const z = floor * storey, sill = z + 0.42 * storey, head = z + 0.96 * storey;
      band(floor === 7 ? z - 0.9 : z - 0.04 * storey, sill, 0, shade(granite, 1.15), MAT_STONE);
      const suite = noise(floor * 3 + Math.floor(i / 4), 7) > 0.8 && noise(i + floor * 31, 3) > 0.45;
      band(sill, head, 0, suite ? shade([0.8, 0.68, 0.52], 0.6 + 0.4 * noise(i, floor)) : shade(pane, 0.85 + 0.3 * noise(i, floor)), suite ? MAT_EMISSIVE : MAT_STEEL);
    }
    band(top - 0.04 * storey, top + 2.6, 0, granite, MAT_STONE);
  }
  const slice = [...ring, notch];
  g.deck(f, slice, top + 1.6, [0.2, 0.2, 0.21], MAT_STONE);
  g.deck(f, slice, foot - 0.9, [0.62, 0.52, 0.42], MAT_STONE);
  // The columns that carry it stand free before the lobby.
  for (const a of [139, 126, 113]) {
    const [x, y] = [cx + 26.3 * Math.cos((a * Math.PI) / 180), cy + 26.3 * Math.sin((a * Math.PI) / 180)];
    g.cylinder(f, x, y, 1.25, 1.25, 0.2, 1.25, 1.25, 0.8, 20, coping);
    g.cylinder(f, x, y, 0.95, 0.95, 0.8, 0.95, 0.95, foot - 0.2, 20, shade(granite, 1.35));
  }

  // The plaza falls away under its paving, so it meets every kerb.
  const [north, davis, side]: Point[] = [[-69.3, 45.1], [9.4, 57], [14.2, 26.8]];
  const outline: Point[] = [corner, notch, east, [-7.8, 29.1], [-1.6, 27.2], [7.8, 21.6], [13.2, 16], side, davis, north];
  const level = 0.45;
  g.prism(f, outline.map(([x, y]) => [x + 0.02, y + 0.02]), -3, level - 0.2, shade(granite, 0.5), MAT_STONE, shade(granite, 0.95), MAT_STONE);
  const fan: Point[][] = [
    [corner, notch, north], [notch, east, north], [east, davis, north], [east, [-7.8, 29.1], davis],
    [[-7.8, 29.1], [-1.6, 27.2], davis], [[-1.6, 27.2], [7.8, 21.6], davis], [[7.8, 21.6], side, davis], [[7.8, 21.6], [13.2, 16], side],
  ];
  const heading = Math.atan2(notch[1] - corner[1], notch[0] - corner[0]);
  for (const triangle of fan) pave(g, f, triangle, 2.44, heading, level, [0.74, 0.67, 0.63]);

  // Three beds, each in tiers one can sit on.
  const beds: Point[][] = [
    [[-44.1, 45.1], [-30.7, 35.4], [-21.8, 48.6]],
    [[-18.8, 50.7], [-5.6, 41.9], [3.7, 54.5]],
    [[0.3, 44], [11.9, 34.4], [8.8, 55.8]],
  ];
  const blooms: RGB[] = [[0.62, 0.52, 0.5], [0.5, 0.2, 0.22], [0.6, 0.42, 0.44]];
  beds.forEach((bed, i) => {
    const sides = bed.map((p, k) => Math.hypot(bed[(k + 1) % 3][0] - bed[(k + 2) % 3][0], bed[(k + 1) % 3][1] - bed[(k + 2) % 3][1]));
    const total = sides[0] + sides[1] + sides[2];
    const middle = [0, 1].map((k) => bed.reduce((n, p, j) => n + p[k] * sides[j], 0) / total);
    const area = Math.abs((bed[1][0] - bed[0][0]) * (bed[2][1] - bed[0][1]) - (bed[2][0] - bed[0][0]) * (bed[1][1] - bed[0][1])) / 2;
    const reach = (2 * area) / total;
    const inset = (by: number) => bed.map((p): Point => [0, 1].map((k) => p[k] + ((middle[k] - p[k]) * by) / reach) as Point);
    [0, 0.85, 1.7].forEach((by, tier) =>
      g.prism(f, inset(by), level + 0.38 * tier - 0.19, level + 0.38 * (tier + 1), granite, MAT_STONE, coping, MAT_STONE));
    [[1.95, 1.4, [0.17, 0.27, 0.12]], [2.35, 1.62, blooms[i]], [3.1, 1.86, [0.2, 0.3, 0.13]], [3.5, 2.08, blooms[(i + 1) % 3]]]
      .forEach(([by, high, color]) => {
        if ((by as number) < reach - 0.2) g.prism(f, inset(by as number), level + 1, level + (high as number), color as RGB, MAT_FOLIAGE, color as RGB, MAT_FOLIAGE);
      });
  });
}

/**
 * The Anglo & London Paris National Bank, Albert Pissis, 1910, with George
 * Kelham's extension of 1921: a granite temple front kept as the skylit
 * conservatory of One Sansome Street. Documented: the giant Doric order, 38 ft
 * high and granite, five bays on Sansome Street with paired columns around the
 * end ones, two-storey arched openings, a full entablature and a balustrade.
 * Guessed: how the bays divide on Sutter Street, how far everything stands
 * out, and the shape of the glass roof.
 * https://www.loc.gov/item/ca1295/ (HABS CA-2185)
 * https://en.wikipedia.org/wiki/One_Sansome_Street
 */
function sansomeBank(g: GeoBuilder) {
  const f = g.frame(-122.401356, 37.790434, 9);
  const granite: RGB = [0.84, 0.8, 0.735], pale: RGB = [0.93, 0.89, 0.82], deep: RGB = [0.66, 0.625, 0.57];
  const bronze: RGB = [0.17, 0.15, 0.13];
  // The city's own block fills the bank to 14.1 m; the fronts stand before it.
  const [north, corner, west]: Point[] = [[55.1, 22.4], [55.1, -20.5], [26.4, -20.5]];

  const front = (a: Point, b: Point, columns: number[], arches: number[], first: boolean) => {
    const { wall, span } = along(g, f, a, b);
    /** Mouldings run the length of the front and mitre at the corner. */
    const run = (profile: Point[], colors: RGB[], cap = true) => profile.slice(1).forEach(([y, z], i) => {
      const [y0, z0] = profile[i], color = colors[i % colors.length];
      const start = (d: number) => (first ? 0 : -d), end = (d: number) => (first ? span + d : span);
      g.panel(wall, [start(y0), y0, z0], [end(y0), y0, z0], [end(y), y, z], [start(y), y, z], color, MAT_STONE);
      const u = first ? 0 : span;
      if (cap && z - z0 > 0.02) g.panel(wall, [u, 0, z0], [u, y0, z0], [u, y, z], [u, 0, z], color, MAT_STONE);
    });
    const half = 2.05, spring = 6.9, order = 11.6, face = 0.6;
    run([[1.75, -2], [1.75, 0.35], [0, 0.35]], [deep]);
    // Piers between the openings, and the arches that close them.
    const edges = [0, ...arches.flatMap((u) => [u - half, u + half]), span + (first ? face : 0)];
    for (let i = 0; i < edges.length; i += 2) {
      const [l, r] = [edges[i], edges[i + 1]];
      slab(g, wall, l, r, 0, face, 0.36, order, granite);
      const round = first && i === edges.length - 2;
      slab(g, wall, l + (i ? 0.2 : 0), r + (round ? 0.2 : -0.2), round ? 0 : face, face + 0.2, 0.36, 1.3, deep);
    }
    for (const u of arches) {
      const at = (t: number, r: number, y: number): Vec3 => [u - Math.cos(t) * r, y, spring + Math.sin(t) * r];
      for (let i = 0; i < 14; i++) {
        const [s, t] = [(i * Math.PI) / 14, ((i + 1) * Math.PI) / 14];
        const [p, q] = [at(s, half, face), at(t, half, face)];
        g.panel(wall, p, q, [q[0], face, order], [p[0], face, order], granite, MAT_STONE);
        // The reveal, and the moulding round it.
        g.panel(wall, at(s, half, 0.05), at(t, half, 0.05), at(t, half, 0.8), at(s, half, 0.8), deep, MAT_STONE);
        g.panel(wall, at(s, half, 0.8), at(t, half, 0.8), at(t, 2.5, 0.8), at(s, 2.5, 0.8), pale, MAT_STONE);
        g.panel(wall, at(s, 2.5, face), at(t, 2.5, face), at(t, 2.5, 0.8), at(s, 2.5, 0.8), pale, MAT_STONE);
      }
      slab(g, wall, u - 0.31, u + 0.31, face, 1.05, spring + 1.95, spring + 2.95, pale);
      litGlass(g, wall, [u - half, u + half], 0.12, [0.4, spring + 2.1], 4, 7);
      for (const x of [-0.68, 0.68]) slab(g, wall, u + x - 0.09, u + x + 0.09, 0.12, 0.34, 0.4, spring + 1.9, bronze, MAT_STEEL);
      for (const z of [3.5, spring]) slab(g, wall, u - half, u + half, 0.12, 0.52, z - 0.16, z + 0.16, bronze, MAT_STEEL, false, true);
    }
    const cy = 0.95;
    for (const u of columns) {
      const flutes = 18;
      const at = (i: number, z: number, r: number): Vec3 => {
        const a = (i / (2 * flutes)) * Math.PI * 2, out = i % 2 ? r : r * 0.9;
        return [u + Math.cos(a) * out, cy + Math.sin(a) * out, z];
      };
      // Two lengths, for the swelling of the shaft.
      for (const [lo, hi, from, to] of [[0.35, 4.6, 0.6, 0.575], [4.6, 10.75, 0.575, 0.49]])
        for (let i = 0; i < 2 * flutes; i++)
          g.panel(wall, at(i, lo, from), at(i + 1, lo, from), at(i + 1, hi, to), at(i, hi, to), pale, MAT_STONE);
      g.cylinder(wall, u, cy, 0.52, 0.52, 10.75, 0.52, 0.52, 10.98, 20, pale);
      g.cylinder(wall, u, cy, 0.52, 0.52, 10.98, 0.67, 0.67, 11.27, 20, pale);
      slab(g, wall, u - 0.68, u + 0.68, 0.5, 1.63, 11.27, order + 0.3, pale);
    }
    // Architrave, frieze, cornice and the plinth of the balustrade.
    run([[face, order], [1.8, order], [1.8, 12.35], [1.62, 12.35], [1.62, 13.15], [2.1, 13.2], [2.1, 13.4], [2.4, 13.48], [2.4, 13.68], [1.6, 13.72], [1.6, 13.95], [0, 13.95]],
      [deep, granite, pale, granite, deep, pale, deep, pale, pale, granite, granite]);
    const marks = Math.round(span / 1.72);
    for (let k = 0; k <= marks; k++)
      for (const x of [-0.21, 0.21]) {
        const u = 0.8 + (k * (span - 1.6)) / marks + x;
        slab(g, wall, u - 0.1, u + 0.1, 1.4, 1.8, 12.38, 13.12, pale);
      }
    for (let u = 0.6; u < span; u += 0.52) g.cylinder(wall, u, 1.2, 0.13, 0.13, 13.95, 0.09, 0.09, 14.65, 6, pale);
    for (const u of columns) slab(g, wall, u - 0.42, u + 0.42, 0.7, 1.66, 13.97, 15.05, granite);
    run([[0.92, 14.65], [1.48, 14.65], [1.48, 14.86], [0.92, 14.86], [0.92, 14.65]], [deep, pale, pale, granite], false);
  };
  // Corner bays between paired columns; single columns across the middle.
  const sansome = north[1] - corner[1], sutter = corner[0] - west[0];
  const mid = sansome / 2, pair = (u: number) => [u - 0.86, u + 0.86];
  front(north, corner, [...pair(1.95), ...pair(10.3), mid - 3.45, mid + 3.45, ...pair(sansome - 10.3), ...pair(sansome - 1.95)],
    [6.12, mid - 6.9, mid, mid + 6.9, sansome - 6.12], true);
  front(corner, west, [...pair(1.95), ...pair(10.3), 18.4, ...pair(sutter - 1.95)], [6.12, 14.3, 22.4], false);

  // A glass vault over the banking hall, lit from below.
  const [cx, lo, hi, reach, rise] = [40.6, -15.5, 17, 9, 4.6];
  g.box(f, cx, (lo + hi) / 2, 2 * reach + 0.8, hi - lo + 0.8, 13.9, 14.9, granite, MAT_STONE, bronze);
  const skin = (t: number, y: number, r: number): Vec3 => [cx - Math.cos(t) * reach * r, y, 14.9 + Math.sin(t) * rise * r];
  const across = 14, bays = 13, slice = Math.PI / across, bay = (hi - lo) / bays;
  for (let i = 0; i < across; i++) {
    const [s, t] = [i * slice, (i + 1) * slice];
    g.panel(f, skin(s, lo, 0.96), skin(t, lo, 0.96), skin(t, hi, 0.96), skin(s, hi, 0.96), [0.24, 0.25, 0.25], MAT_STEEL);
    for (let k = 0; k < bays; k++) {
      const [y0, y1] = [lo + k * bay + 0.09, lo + (k + 1) * bay - 0.09];
      const low = Math.min(i, across - 1 - i) / (across / 2);
      const tone = shade([0.5, 0.465, 0.39], (1 - 0.42 * low) * (0.86 + 0.2 * noise(i, k)));
      g.panel(f, skin(s + 0.012, y0, 1), skin(t - 0.012, y0, 1), skin(t - 0.012, y1, 1), skin(s + 0.012, y1, 1), tone, MAT_EMISSIVE);
    }
    for (const y of [lo, hi]) {
      const foot = (a: number): Vec3 => [cx - Math.cos(a) * reach, y, 14.9];
      g.panel(f, foot(s + 0.012), foot(t - 0.012), skin(t - 0.012, y, 1), skin(s + 0.012, y, 1), shade([0.5, 0.465, 0.39], 0.8 + 0.2 * noise(i, 5)), MAT_EMISSIVE);
    }
  }
}

// Embarcadero Center: its concrete, tile and the levels its podiums share.
const concrete: RGB = [0.86, 0.8, 0.7], pale: RGB = [0.92, 0.865, 0.765], deep: RGB = [0.66, 0.61, 0.53];
const tile: RGB = [0.46, 0.33, 0.27], metal: RGB = [0.13, 0.13, 0.13], roof: RGB = [0.2, 0.2, 0.205];
const promenade = 5.4, level = 4.1;

/** What the podiums are made of: planters, parapets and blocks of shops. */
function podium(g: GeoBuilder, f: LocalFrame) {
  // Planting in a concrete box, with a seat's edge round it.
  const planter = (x: number, y: number, w: number, d: number, z: number, seed: number, trees = 0) => {
    g.box(f, x, y, w, d, z - 0.05, z + 0.62, pale, MAT_STONE, [0.16, 0.13, 0.1]);
    const n = Math.max(2, Math.round((w * d) / 1.6));
    for (let i = 0; i < n; i++) {
      const [u, v] = [x + (noise(i, seed) - 0.5) * (w - 0.9), y + (noise(i, seed + 5) - 0.5) * (d - 0.9)];
      const r = 0.4 + 0.3 * noise(i, seed + 9);
      g.cylinder(f, u, v, r, r, z + 0.5, 0.2, 0.2, z + 0.9 + 0.55 * noise(i, seed + 3), 6, [0.13 + 0.05 * noise(i), 0.24, 0.12], MAT_FOLIAGE);
    }
    for (let i = 0; i < trees; i++) {
      const s = (i + 0.5) / trees - 0.5;
      tree(g, f, w > d ? [x + s * w, y] : [x, y + s * d], seed + i, 0.55, z + 0.5);
    }
  };
  const rail = (a: Point, b: Point, z: number) => {
    const { wall, span } = along(g, f, a, b);
    g.box(wall, span / 2, 0, span, 0.44, z - 0.9, z + 1.05, concrete, MAT_STONE, pale);
  };

  // Two blocks of shops, three levels each, under planted terraces.
  const shops = (x0: number, x1: number, y0: number, y1: number, seed: number) => {
    const top = promenade + 2 * level;
    const ring: Point[] = [[x0, y0], [x0, y1], [x1, y1], [x1, y0]];
    ring.forEach((a, k) => {
      const { wall, span } = along(g, f, a, ring[(k + 1) % 4]);
      const bays = Math.round(span / 4.4), pitch = span / bays;
      [0, promenade, promenade + level].forEach((z, i) => {
        const head = i ? z + level - 0.95 : promenade - 0.95;
        litGlass(g, wall, [1.5, span - 1.5], -1.5, [z, head], bays * 2, 2, shade(lamp, i === 1 ? 1 : 0.8));
        // The floor's edge runs all round, mitred at the corners.
        const out = 0.2 + 0.35 * i, lid = head + (i === 2 ? 1.95 : 1.2), color = i === 2 ? pale : concrete;
        g.panel(wall, [-out, out, head], [span + out, out, head], [span + out, out, lid], [-out, out, lid], color, MAT_STONE);
        for (const [z, y] of [[head, -1.5], [lid, i === 2 ? -0.4 : -1.5]])
          g.panel(wall, [-out, out, z], [span + out, out, z], [span + y, y, z], [-y, y, z], color, MAT_STONE);
        if (i === 2) g.panel(wall, [0.4, -0.4, top], [span - 0.4, -0.4, top], [span - 0.4, -0.4, lid], [0.4, -0.4, lid], color, MAT_STONE);
        for (let j = 1; j < 2 * bays; j++) {
          const u = 1.5 + (j * (span - 3)) / (2 * bays);
          slab(g, wall, u - 0.09, u + 0.09, -1.5, -1.3, z, head, metal, MAT_STEEL);
        }
      });
      for (let j = 0; j < bays; j++) g.box(wall, j * pitch + 0.5, -0.5, 0.9, 0.9, -1, top - 0.7, concrete);
    });
    g.flatPoly(f, ring, top - 0.1, deep);
    pave(g, f, [[x0, y0], [x1, y0], [x1, y1]], 1.8, 0, top + 0.1, tile);
    pave(g, f, [[x0, y0], [x1, y1], [x0, y1]], 1.8, 0, top + 0.1, tile);
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    planter(cx, y0 + 1.9, x1 - x0 - 3, 1.8, top + 0.1, seed);
    planter(x0 + 1.9, cy + 1, 1.8, y1 - y0 - 6, top + 0.1, seed + 11, 2);
    planter(x1 - 1.9, cy + 1, 1.8, y1 - y0 - 6, top + 0.1, seed + 23, 2);
    g.box(f, cx, cy + 1, 7, 5, top, top + 3, concrete, MAT_STONE, roof);
  };
  return { planter, rail, shops };
}

/**
 * The podium of Two Embarcadero Center, John Portman, 1974. The tower is an
 * office of the map; this is what stands at its foot. The two three-level
 * blocks of shops, the promenade between them and the tower, the stairs up
 * from Davis Street and the bridges over Davis and Front Streets are where
 * OpenStreetMap has them. The levels' heights, the court between the blocks
 * and where the planting stands are guesses, as next door.
 * https://www.openstreetmap.org/way/132121557
 */
function twoEmbarcadero(g: GeoBuilder) {
  // The frame that Three Embarcadero Center stands in.
  const f = g.frame(-122.398451, 37.794896, 9);
  const { planter, rail, shops } = podium(g, f);
  shops(-41.3, -15.2, -46.5, -15.4, 7);
  shops(6.1, 33.4, -46, -27, 29);

  // The promenade: along the tower, round the stairs and up to the shops.
  const deck = (x0: number, x1: number, y0: number, y1: number, sides: string) => {
    g.flatPoly(f, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], promenade - 0.6, deep);
    pave(g, f, [[x0, y0], [x1, y0], [x1, y1]], 1.2, 0, promenade, tile);
    pave(g, f, [[x0, y0], [x1, y1], [x0, y1]], 1.2, 0, promenade, tile);
    const edge = (a: Point, b: Point) => g.panel(f, [...a, promenade - 0.6], [...b, promenade - 0.6], [...b, promenade], [...a, promenade], concrete, MAT_STONE);
    if (sides.includes("s")) edge([x0, y0], [x1, y0]);
    if (sides.includes("e")) edge([x1, y0], [x1, y1]);
    if (sides.includes("n")) edge([x1, y1], [x0, y1]);
    if (sides.includes("w")) edge([x0, y1], [x0, y0]);
  };
  deck(-39.6, -14.7, -14.9, -7, "swn");
  deck(-14.7, 21.5, -17.2, -7, "sn");
  deck(21.5, 34.4, -17.2, -7, "sen");
  deck(6.2, 21.5, -26.5, -17.2, "swe");
  deck(21.5, 34.4, -26.5, -23.4, "sen");
  g.panel(f, [-14.7, -17.2, promenade - 0.6], [-14.7, -14.9, promenade - 0.6], [-14.7, -14.9, promenade], [-14.7, -17.2, promenade], concrete, MAT_STONE);
  // Parapets hang over the edges of the deck.
  rail([-14.5, -17.2], [5.8, -17.2], promenade);
  rail([6.2, -16.8], [6.2, -26.3], promenade);
  rail([21.7, -17.2], [34, -17.2], promenade);
  rail([34, -23.4], [21.7, -23.4], promenade);
  rail([34.4, -12.8], [34.4, -7.2], promenade);
  rail([34.4, -26.3], [34.4, -23.6], promenade);
  rail([-39.6, -14.7], [-39.6, -11.2], promenade);
  for (const x of [-37, -29, -21, -12, -4, 4, 12, 20, 32]) g.cylinder(f, x, -12, 0.45, 0.45, -1, 0.45, 0.45, promenade - 0.55, 14, concrete);
  planter(-27, -12.6, 12, 2, promenade, 101, 3);
  planter(-3, -13.6, 11, 2.2, promenade, 107, 3);
  planter(13.4, -21, 2.2, 7, promenade, 113, 2);

  // Stairs up from Davis Street.
  const steps = 30, [foot, run, rise] = [34.8, 13.2 / 30, (promenade - 0.15) / 30];
  for (let i = 0; i < steps; i++) {
    const x = foot - i * run, z = 0.15 + i * rise;
    g.panel(f, [x, -22.9, z], [x, -17.7, z], [x, -17.7, z + rise], [x, -22.9, z + rise], concrete, MAT_STONE);
    g.panel(f, [x, -22.9, z + rise], [x, -17.7, z + rise], [x - run, -17.7, z + rise], [x - run, -22.9, z + rise], pale, MAT_STONE);
  }

  // Bridges: two over Davis Street to Three Embarcadero Center, the second
  // from door to door, and one over Front Street.
  for (const [x0, x1, y, w] of [[34.6, 67.2, -15, 3.9], [36.4, 59.1, 14.4, 3], [-73.8, -39.8, -9.1, 3.6]]) {
    g.box(f, (x0 + x1) / 2, y, x1 - x0, w, promenade - 0.7, promenade - 0.03, concrete, MAT_STONE, tile);
    g.flatPoly(f, [[x0, y - w / 2], [x1, y - w / 2], [x1, y + w / 2], [x0, y + w / 2]], promenade - 0.72, deep);
    for (const side of [-1, 1]) rail([x0 + 0.3, y + (side * w) / 2], [x1 - 0.3, y + (side * w) / 2], promenade + 0.02);
  }

  // A court open to Sacramento Street between the shops.
  g.prism(f, [[-14.2, -46.5], [5.4, -46.5], [5.4, -17.6], [-14.2, -17.6]], -2, 0.12, deep, MAT_STONE, deep, MAT_STONE);
  pave(g, f, [[-14.2, -46.5], [5.4, -46.5], [5.4, -17.6]], 1.2, 0, 0.28, tile);
  pave(g, f, [[-14.2, -46.5], [5.4, -17.6], [-14.2, -17.6]], 1.2, 0, 0.28, tile);
  planter(-10, -33, 3, 13, 0.28, 121, 2);
  planter(1.2, -33, 3, 13, 0.28, 127, 2);
}

/**
 * Three Embarcadero Center, John Portman, 1976: the one tower of the four that
 * neither the offices nor the city's grey blocks hold. Its outline, its slabs
 * of 29, 31 and 29 storeys, the height of 130 m, the two three-level blocks of
 * shops, the promenade a level above the street and the bridges at either end
 * are OpenStreetMap's; ribs of precast concrete with tall narrow windows,
 * tiled terraces and planting are documented. The spacing of the ribs, the
 * levels' heights, the stairs and where the planting stands are guesses.
 * https://www.openstreetmap.org/way/32612538
 * https://www.docomomo-us.org/register/embarcadero-center-and-the-lobby-of-the-hyatt-regency
 */
function threeEmbarcadero(g: GeoBuilder) {
  // Metres from the middle of Two Embarcadero Center, along the streets.
  const f = g.frame(-122.398451, 37.794896, 9);
  const height = 130, storey = (height - promenade) / 30;
  const low = height - 2 * storey;

  // Each length of the tower's wall, clockwise, from its foot to its top.
  const walls: [Point, Point, number, number][] = [
    [[60.4, 18], [60.4, 27.4], 0, low], [[60.4, 27.4], [130.5, 27.4], 0, low], [[130.5, 27.4], [130.5, 23.8], 0, low],
    [[130.5, 23.8], [138.7, 23.8], 0, low], [[138.7, 23.8], [138.7, 18], 0, low], [[138.7, 18], [138.7, 6.5], 0, height],
    [[138.7, 6.5], [132.2, 6.5], 0, height], [[132.2, 6.5], [132.2, -0.9], 0, low], [[132.2, -0.9], [127.6, -0.9], 0, low],
    [[127.6, -0.9], [127.6, -7.5], 0, low], [[127.6, -7.5], [59.8, -7.5], 0, low], [[59.8, -7.5], [59.8, 6.5], 0, low],
    [[59.8, 6.5], [62.8, 6.5], 0, low], [[62.8, 6.5], [62.8, 18], 0, height], [[62.8, 18], [60.4, 18], 0, low],
    [[62.8, 18], [138.7, 18], low + 1.3, height], [[132.2, 6.5], [62.8, 6.5], low + 1.3, height],
  ];
  walls.forEach(([a, b, foot, top], w) => {
    const { wall, span } = along(g, f, a, b);
    // What stands out from the wall fills each outer corner and stops short of
    // the wall beside it at an inner one.
    const corner = (p: Point, q: Point, s: Point) => (q[0] - p[0]) * (s[1] - q[1]) - (q[1] - p[1]) * (s[0] - q[0]);
    const start = foot ? 0.4 : corner(walls[(w + 14) % 15][0], a, b) < 0 ? -1 : 1;
    const outer = !foot && corner(a, b, walls[(w + 1) % 15][1]) < 0;
    const ends = foot ? true : start < 0 && "left";
    if (span < 4) return slab(g, wall, 0, span, 0, 0.02, foot, top + 1.2, concrete, MAT_STONE, false);
    const bays = Math.max(2, Math.round(span / 2.35)), pitch = span / bays;
    const upper = foot || promenade;
    for (let z = upper; z < top - 1; z += storey) {
      const sill = z + 0.24 * storey;
      slab(g, wall, 0.2 * start, span, 0, 0.2, z - 0.06 * storey, sill, deep, MAT_STONE, false);
      // Suites light up together, as they do next door.
      for (let i = 0; i < bays; i++) {
        const floor = Math.round(z / storey);
        const on = noise(floor * 7 + Math.floor(i / 4), w) > 0.76 && noise(i, floor + w) > 0.4;
        const tone = on ? shade(noise(floor, w + 3) > 0.72 ? [0.66, 0.7, 0.76] : [0.76, 0.65, 0.5], 0.55 + 0.4 * noise(i, floor)) : shade([0.52, 0.5, 0.46], 0.8 + 0.4 * noise(i, floor + w));
        g.panel(wall, [i * pitch, 0.02, sill], [(i + 1) * pitch, 0.02, sill], [(i + 1) * pitch, 0.02, z + 0.94 * storey], [i * pitch, 0.02, z + 0.94 * storey], tone, on ? MAT_EMISSIVE : MAT_STEEL);
      }
    }
    for (let i = 0; i <= bays; i++) {
      if (i ? i === bays && !outer : start >= 0) continue;
      const u = i * pitch, half = i % bays ? 0.46 : 0.6;
      slab(g, wall, i ? u - half : -0.62, i < bays ? u + half : span, 0, 0.62, upper, top - 0.1, concrete, MAT_STONE, i < bays || !outer || "left");
    }
    slab(g, wall, 0.85 * start, outer ? span : span - 0.4, 0, 0.85, top - 0.4, top + 1.2, pale, MAT_STONE, ends, true);
    if (foot) return;
    // The lobby: tall glass between plain columns.
    const halls = Math.max(1, Math.round(span / 6));
    litGlass(g, wall, [0, span], -0.6, [0, promenade], halls * 3, 2, shade(lamp, 0.85));
    slab(g, wall, 0.4 * start, outer ? span : span - 0.25, 0, 0.4, promenade - 0.7, promenade, concrete, MAT_STONE, ends, true);
    for (let i = 1; i <= halls; i++) {
      const u = (i * span) / halls;
      slab(g, wall, u - (i < halls ? 0.55 : 0.85), i < halls ? u + 0.55 : outer ? span + 0.18 : span - 0.45, -0.6, 0.18, -1, promenade - 0.45, concrete);
    }
  });
  g.flatPoly(f, [[60.4, 18], [138.7, 18], [138.7, 23.8], [130.5, 23.8], [130.5, 27.4], [60.4, 27.4]], low + 0.4, roof);
  g.flatPoly(f, [[59.8, -7.5], [127.6, -7.5], [127.6, -0.9], [132.2, -0.9], [132.2, 6.5], [59.8, 6.5]], low + 0.4, roof);
  g.flatPoly(f, [[62.8, 6.5], [138.7, 6.5], [138.7, 18], [62.8, 18]], height + 0.4, roof);
  g.box(f, 101, 12.2, 40, 7, height, height + 3.6, deep, MAT_STONE, roof);
  for (let i = 0; i < 5; i++) g.cylinder(f, 85 + i * 8, 12.2, 1.6, 1.6, height + 3.6, 1.6, 1.6, height + 4.5, 14, metal, MAT_STEEL);

  const { planter, rail, shops } = podium(g, f);
  shops(60.3, 88.4, -46, -26.3, 3);
  shops(111.2, 137.4, -45.5, -16.4, 40);

  // The promenade between them and the tower, on columns over the street.
  const deck: Point[] = [[67.4, -25.9], [67.4, -8.2], [139.6, -8.2], [139.6, -16], [111.7, -16], [111.7, -21], [88.4, -21], [88.4, -25.9]];
  const corners: [Point, Point, Point][] = [
    [[67.4, -25.7], [88.2, -25.7], [88.2, -8.4]], [[67.4, -25.7], [88.2, -8.4], [67.4, -8.4]],
    [[88.2, -20.8], [111.6, -20.8], [111.7, -8.4]], [[88.2, -20.8], [111.7, -8.4], [88.2, -8.4]],
    [[111.7, -15.8], [139.3, -15.8], [139.3, -8.4]], [[111.7, -15.8], [139.3, -8.4], [111.7, -8.4]],
  ];
  g.prism(f, deck, promenade - 0.6, promenade - 0.2, concrete, MAT_STONE, deep, MAT_STONE);
  g.flatPoly(f, deck, promenade - 0.62, deep);
  for (const triangle of corners) pave(g, f, triangle, 1.2, 0, promenade, tile);
  rail([67.4, -25.65], [67.4, -17.2], promenade);
  rail([67.4, -12.8], [67.4, -8.4], promenade);
  rail([111.2, -21], [102.9, -21], promenade);
  rail([97.1, -21], [88.62, -21], promenade);
  for (const x of [70, 78, 86, 94, 102, 110, 118, 126, 134]) g.cylinder(f, x, -13.8, 0.45, 0.45, -1, 0.45, 0.45, promenade - 0.4, 14, concrete);
  planter(78, -13, 9, 2.2, promenade, 61, 2);
  planter(100, -12.6, 12, 2.2, promenade, 67, 3);
  planter(122, -11.6, 9, 1.8, promenade, 71, 2);

  // The bridge over Drumm Street, to Four Embarcadero Center.
  g.box(f, 155.91, -11.2, 32.98, 4.4, promenade - 0.8, promenade, concrete, MAT_STONE, tile);
  g.flatPoly(f, [[139.7, -13.4], [172.3, -13.4], [172.3, -9], [139.7, -9]], promenade - 0.81, deep);
  rail([139.9, -9], [172.6, -9], promenade + 0.02);
  rail([172.6, -13.4], [139.9, -13.4], promenade + 0.02);

  // A court open to Sacramento Street, and broad stairs up from it.
  const court: [Point, Point, Point][] = [[[88.6, -46], [111, -46], [111, -21.2]], [[88.6, -46], [111, -21.2], [88.6, -21.2]]];
  g.prism(f, [[88.6, -46], [111, -46], [111, -21.2], [88.6, -21.2]], -2, 0.12, deep, MAT_STONE, deep, MAT_STONE);
  for (const triangle of court) pave(g, f, triangle, 1.2, 0, 0.28, tile);
  const steps = 30;
  for (let i = 0; i < steps; i++) {
    const [y, z] = [-32.4 + (i * 11.2) / steps, 0.3 + (i * (promenade - 0.3)) / steps], [run, rise] = [11.2 / steps, (promenade - 0.3) / steps];
    g.panel(f, [97.1, y, z], [102.9, y, z], [102.9, y, z + rise], [97.1, y, z + rise], concrete, MAT_STONE);
    g.panel(f, [97.1, y, z + rise], [102.9, y, z + rise], [102.9, y + run, z + rise], [97.1, y + run, z + rise], pale, MAT_STONE);
  }
  for (const x of [97.1, 102.9]) {
    const { wall } = along(g, f, [x, -32.6], [x, -21.2]);
    for (const y of [-0.2, 0.2]) g.panel(wall, [0, y, 0.2], [11.4, y, 0.2], [11.4, y, promenade + 1], [0, y, 1.3], concrete, MAT_STONE);
    g.panel(wall, [0, -0.2, 1.3], [0, 0.2, 1.3], [11.4, 0.2, promenade + 1], [11.4, -0.2, promenade + 1], pale, MAT_STONE);
    g.panel(wall, [0, -0.2, 0.2], [0, 0.2, 0.2], [0, 0.2, 1.3], [0, -0.2, 1.3], concrete, MAT_STONE);
  }
  planter(92.4, -36, 3, 11, 0.28, 81, 2);
  planter(107.2, -36, 3, 11, 0.28, 87, 2);
}

/**
 * "Called to Rise", Thomas Marsh, 1990: a bronze frieze of twenty people from
 * San Francisco's history over the entrance of 235 Pine Street. Documented:
 * the twenty portrait panels, their place over the door, and a bronze plaque
 * under a light on each side of it that says who they are. The survey's
 * outline shows round columns there. All sizes, the order of the columns and
 * the stone's colour are guesses, and the figures are not likenesses.
 * https://www.artandarchitecture-sf.com/called-to-rise.html
 */
function calledToRise(g: GeoBuilder) {
  const f = g.frame(-122.400324, 37.792012, 9);
  const stone: RGB = [0.78, 0.735, 0.67], pale: RGB = [0.86, 0.82, 0.75], bronze: RGB = [0.46, 0.32, 0.19], dark: RGB = [0.17, 0.125, 0.085];
  // Along Pine Street from east to west, which is left to right from outside.
  const { wall, span } = along(g, f, [-5.2, 11], [7.4, 11]);
  const [foot, head] = [6.3, 8.7];
  slab(g, wall, 0, 2.3, 0, 0.45, -1, foot + 0.2, stone);
  slab(g, wall, span - 2.3, span, 0, 0.45, -1, foot + 0.2, stone);
  litGlass(g, wall, [2.3, span - 2.3], 0.05, [0.15, foot], 8, 4);
  for (let i = 1; i < 8; i++) {
    const u = 2.3 + (i * (span - 4.6)) / 8;
    slab(g, wall, u - 0.08, u + 0.08, 0.05, 0.25, 0.1, foot + 0.2, dark, MAT_STEEL);
  }
  slab(g, wall, 2.3, span - 2.3, 0.05, 0.42, 2.7, 3, bronze, MAT_STEEL, false, true);
  slab(g, wall, -0.4, span + 0.4, 0, 1.75, -1, 0.36, pale);
  for (const u of [2.75, 4.95, span - 4.95, span - 2.75]) {
    g.cylinder(wall, u, 1.02, 0.6, 0.6, 0.36, 0.6, 0.6, 0.66, 20, pale);
    g.cylinder(wall, u, 1.02, 0.46, 0.46, 0.66, 0.42, 0.42, foot - 0.3, 20, stone);
    g.cylinder(wall, u, 1.02, 0.46, 0.46, foot - 0.3, 0.62, 0.62, foot + 0.2, 20, pale);
  }
  // The beam, the frieze in it, and a cornice.
  slab(g, wall, -0.2, span + 0.2, 0, 1.75, foot, foot + 0.45, pale, MAT_STONE, true, true);
  slab(g, wall, 0, span, 0, 1.3, foot + 0.3, head + 0.2, dark, MAT_STEEL);
  slab(g, wall, -0.4, span + 0.4, 0, 2, head, head + 0.4, pale, MAT_STONE, true, true);
  const width = (span - 0.3) / 20;
  for (let i = 0; i < 20; i++) {
    const [l, lo, hi] = [0.15 + i * width, foot + 0.58, head - 0.13];
    const [r, u] = [l + width - 0.07, l + width / 2 - 0.035], y = 1.47;
    const tone = shade(bronze, 0.85 + 0.35 * noise(i, 2));
    const face = (points: Point[], base: number, out: number, color: RGB) => {
      const middle: Vec3 = [u, out, points.reduce((n, p) => n + p[1], 0) / points.length];
      points.forEach((p, k) => {
        const q = points[(k + 1) % points.length];
        g.panel(wall, [p[0], base, p[1]], [q[0], base, q[1]], middle, middle, color, MAT_STEEL);
      });
    };
    slab(g, wall, l, r, 1.3, y, lo, hi, shade(tone, 0.8), MAT_STEEL, false);
    // Shoulders and a head, turned a little, in low relief.
    const lean = (noise(i, 4) - 0.5) * 0.1, tall = lo + 1.06 + 0.1 * noise(i, 6), wide = 0.22 + 0.04 * noise(i, 8);
    face([[l + 0.02, lo + 0.03], [r - 0.02, lo + 0.03], [r - 0.02, lo + 0.5], [r - 0.12, lo + 0.68], [u + 0.1 + lean, tall - 0.26], [u - 0.1 + lean, tall - 0.26], [l + 0.12, lo + 0.68], [l + 0.02, lo + 0.5]], y + 0.01, y + 0.2, tone);
    face(Array.from({ length: 10 }, (_, k): Point => {
      const a = (k / 10) * Math.PI * 2;
      return [u + lean + Math.cos(a) * wide * 0.72, tall + Math.sin(a) * wide * 1.15];
    }), y + 0.05, y + 0.3, shade(tone, 1.25));
  }
  // The plaques, each under its lamp.
  for (const u of [1.15, span - 1.15]) {
    slab(g, wall, u - 0.55, u + 0.55, 0.45, 0.62, 1.5, 3.1, bronze, MAT_STEEL);
    for (let k = 0; k < 8; k++) g.panel(wall, [u - 0.42, 0.65, 1.68 + k * 0.16], [u + 0.42 - 0.2 * noise(k, u), 0.65, 1.68 + k * 0.16], [u + 0.42 - 0.2 * noise(k, u), 0.65, 1.73 + k * 0.16], [u - 0.42, 0.65, 1.73 + k * 0.16], dark, MAT_STEEL);
    g.box(wall, u, 0.68, 0.2, 0.46, 3.62, 3.8, dark, MAT_STEEL);
    g.cylinder(wall, u, 0.82, 0.2, 0.2, 3.8, 0.27, 0.27, 4.4, 12, [0.86, 0.72, 0.5], MAT_EMISSIVE);
  }
}
