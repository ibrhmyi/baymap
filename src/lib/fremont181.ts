import {
  FREMONT_LEVELS, fremontShell,
  type GeoBuilder, type LANDMARK_BUILDERS, type RGB, type Vec3,
} from "./landmarks3d";
import { MAT_EMISSIVE, MAT_FOLIAGE, MAT_GLASS_MOD, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * 181 Fremont up close: Heller Manus with Arup, 2018. Known: the braces are
 * three members side by side, clad in aluminium, and end at six steel corner
 * columns; the glass stands in a saw-tooth so each mullion shades its pane;
 * a two-storey terrace opens the tower at level 39; a bridge at level 7 leads
 * to Salesforce Park (OpenStreetMap maps it); the roof is 213 m up, the screen
 * around it 227 and the spire 244.6. Guesses: the profile of the braces, the
 * fold above the terrace, the spacing of the mullions, what stands on the roof and which corner the
 * spire rises from.
 */
export const fremont181: typeof LANDMARK_BUILDERS = [["181 Fremont", build]];

const glass: RGB = [0.55, 0.62, 0.69];
const cladding: RGB = [0.72, 0.75, 0.78];
const shadowed: RGB = [0.3, 0.33, 0.37];
const mullion: RGB = [0.5, 0.55, 0.6];
const lamp: RGB = [0.72, 0.57, 0.38];
const ROOF = 213.4;

const mix = (a: Vec3, b: Vec3, t: number) => a.map((v, k) => v + (b[k] - v) * t) as Vec3;
const unit = (v: number[]) => v.map((c) => c / (Math.hypot(...v) || 1)) as Vec3;
const cross = (a: number[], b: number[]): Vec3 =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const less = (a: Vec3, b: Vec3) => a.map((v, k) => v - b[k]);
const along = (p: Vec3, ...steps: [Vec3, number][]) =>
  steps.reduce((q, [d, by]) => q.map((v, k) => v + d[k] * by) as Vec3, p);

function build(g: GeoBuilder) {
  /** A box from a to b, `wide` across the wall and standing `out` from it. */
  const beam = (a: Vec3, b: Vec3, face: Vec3, wide: number, back: number, out: number, color: RGB, shift = 0) => {
    const run = unit(less(b, a)), side = cross(face, run);
    const corner = (p: Vec3, u: number, v: number) => along(p, [side, shift + u * wide / 2], [face, v]);
    const ends = [a, b].map((p) => [corner(p, -1, out), corner(p, 1, out), corner(p, 1, back), corner(p, -1, back)]);
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      g.panel(f, ends[0][k], ends[0][n], ends[1][n], ends[1][k], color, MAT_STEEL);
    }
  };
  const outward = (i: number): Vec3 => {
    const [a, b] = [FREMONT_LEVELS[0][i], FREMONT_LEVELS[0][(i + 1) % 6]];
    return unit([b[1] - a[1], a[0] - b[0], 0]);
  };

  const braces: [Vec3, Vec3, number][] = [];
  const f = fremontShell(g, glass, (a, b, i) => braces.push([a, b, i]));
  for (const [a, b, i] of braces) {
    const face = outward(i);
    // Eight carry the tower. Over the terrace only the fold goes on, trimmed.
    if (Math.min(a[2], b[2]) > 150) {
      beam(a, b, face, 0.5, -0.5, 0.6, mullion);
      continue;
    }
    beam(a, b, face, 0.95, -0.7, 0.85, cladding);
    for (const side of [-1, 1]) beam(a, b, face, 0.34, -0.7, 0.5, mullion, side * 1.05);
  }

  // Mullions down the whole height, bent where the wall folds.
  for (const tier of [0, 1, 2, 4]) {
    const lo = FREMONT_LEVELS[tier], hi = FREMONT_LEVELS[tier + 1];
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6, face = outward(i);
      const [a, b, c, d] = [lo[i], lo[j], hi[j], hi[i]];
      const bays = Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.95);
      const rises = (tier === 1) === (i % 4 > 0);
      for (let k = 1; k < bays; k++) {
        const t = k / bays, foot = mix(a, b, t), head = mix(d, c, t);
        const fold = rises ? mix(a, c, t) : mix(d, b, t);
        const crest = (p: Vec3) => along(p, [face, 0.42]);
        const clear = (k % 2 ? 0 : 1) * 0.12;
        for (const [p, q] of [[foot, fold], [fold, head]])
          g.panel(f, p, along(p, [face, 0.42 + clear]), crest(q), q, mullion, MAT_STEEL);
      }
    }
  }
  // Slab edges every fourth floor read as the lines between lifts of glass.
  for (let i = 0; i < 6; i++) for (let level = 0; level < 5; level++) {
    const [lo, hi] = [FREMONT_LEVELS[level], FREMONT_LEVELS[level + 1]];
    beam(lo[i], hi[i], unit([Math.sign(lo[i][0]), Math.sign(lo[i][1]), 0]), i === 2 ? 0.7 : 1.5, -0.6, i === 2 ? 0.2 : 0.55, cladding);
  }

  // The lobby: glass set back between the columns, under a lit soffit.
  const base = FREMONT_LEVELS[0];
  const ring = (points: Vec3[], inset: number) => points.map(([x, y], i): [number, number] => {
    const inner = i === 2 ? 1 : 0;
    return [x + inset * (x < 0 ? 1 : -1), y + inset * (inner || i === 3 || i === 0 || i === 1 ? 1 : -1)];
  });
  const band = (points: [number, number][], z0: number, z1: number) => points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    g.panel(f, [x, y, z0], [u, v, z0], [u, v, z1], [x, y, z1], lamp, MAT_EMISSIVE);
  });
  g.prism(f, ring(base, 2.6), 0.2, 6.2, glass, MAT_GLASS_MOD, shadowed, MAT_STONE);
  g.flatPoly(f, ring(base, 0.1), 6.45, shadowed, MAT_STONE);
  band(ring(base, 2.1), 5.6, 6);
  base.forEach(([x, y], i) => {
    g.box(f, x + 0.7 * (x < 0 ? 1 : -1), y + 0.7 * (y < 0 ? 1 : -1), i === 2 ? 0.9 : 1.7, i === 2 ? 0.9 : 1.7, 0, 6.2, cladding, MAT_STEEL);
  });

  // The open terrace at level 39: a deck, a glass wall set well back.
  const [deck, head] = [FREMONT_LEVELS[3], FREMONT_LEVELS[4]];
  g.flatPoly(f, ring(deck, 0.05), 149.05, [0.42, 0.4, 0.37], MAT_STONE);
  g.prism(f, ring(deck, 3.4), 149.05, 156.6, glass, MAT_GLASS_MOD, shadowed, MAT_STONE);
  g.flatPoly(f, ring(head, 0.05), 156.95, shadowed, MAT_STONE);
  band(ring(head, 2.9), 156.1, 156.5);
  deck.forEach((a, i) => {
    const b = deck[(i + 1) % 6], face = outward(i);
    for (const [z, wide] of [[150.3, 0.2], [149.1, 0.5]])
      beam([...mix(a, b, 0.02).slice(0, 2), z] as Vec3, [...mix(a, b, 0.98).slice(0, 2), z] as Vec3, face, wide, -0.45, -0.1, cladding);
    for (let k = 1; k < 5 && i !== 1 && i !== 2; k++) {
      const p = along(mix(a, b, k / 5), [face, -1.9]);
      g.box(f, p[0], p[1], 1.5, 1.5, 149.05, 149.7, shadowed, MAT_STONE, [0.15, 0.22, 0.1], MAT_FOLIAGE);
    }
  });

  // The roof lies 14 m below the top of the folded screen around it.
  const [under, rim] = [FREMONT_LEVELS[4], FREMONT_LEVELS[5]];
  const plate = under.map((p, i) => mix(p, rim[i], (ROOF - p[2]) / (rim[i][2] - p[2])));
  g.flatPoly(f, ring(plate, 0.15), ROOF, [0.24, 0.26, 0.29], MAT_STONE);
  g.box(f, -7, 6, 13, 9, ROOF, ROOF + 4.6, shadowed, MAT_STEEL);
  for (const x of [-10, -4]) g.cylinder(f, x, 6, 2, 2, ROOF + 4.6, 1.8, 1.8, ROOF + 5.5, 14, mullion, MAT_STEEL, [0.1, 0.11, 0.12]);
  g.box(f, 5, 11, 7, 5, ROOF, ROOF + 3.2, shadowed, MAT_STEEL);
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % 6];
    beam(a, b, outward(i), 0.7, -0.5, 0.5, cladding);
  });
  // Struts hold the highest corner, where the spire takes over.
  const peak = rim[5];
  const mast: Vec3 = [peak[0] + 0.9, peak[1] - 0.9, 0];
  g.cylinder(f, mast[0], mast[1], 0.75, 0.75, ROOF, 0.6, 0.6, 227.6, 8, cladding, MAT_STEEL);
  g.cylinder(f, mast[0], mast[1], 0.6, 0.6, 227.6, 0.12, 0.12, 244.4, 8, cladding, MAT_STEEL);
  g.cylinder(f, mast[0], mast[1], 0.22, 0.22, 244.3, 0.22, 0.22, 244.6, 6, [1, 0.3, 0.2], MAT_EMISSIVE);

  // The bridge from level 7 to the park.
  g.box(f, -2.35, 22.6, 10.5, 5.4, 20.6, 21.6, cladding, MAT_STEEL, [0.4, 0.39, 0.37], MAT_STONE);
  for (const side of [-1, 1]) {
    g.box(f, -2.35 + side * 5.15, 22.6, 0.3, 5.4, 21.65, 22.8, [0.5, 0.62, 0.7], MAT_STEEL);
    g.box(f, -2.35 + side * 5.15, 22.6, 0.6, 5.4, 22.8, 23, cladding, MAT_STEEL);
  }
}
