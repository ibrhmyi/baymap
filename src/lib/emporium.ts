import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB } from "./landmarks3d";
import { along, bar, openings, shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Emporium on Market Street, Albert Pissis, rebuilt in 1908. Only its front
 * and its dome were kept when San Francisco Centre was built behind them. Known:
 * seven storeys in a classical dress; a dome of glass and steel 102 feet across,
 * weighing 500,000 pounds, which was raised 58 feet in 2003. The mall closed in
 * January 2026; front and dome are protected. Where the dome is comes from
 * OpenStreetMap. Guessed: how far it stands over the measured roof, its ribs,
 * and the number of bays and columns of the front.
 */
export const emporium: typeof LANDMARK_BUILDERS = [["The Emporium", front], ["The Emporium dome", dome]];

const stone: RGB = [0.52, 0.5, 0.46];

function front(g: GeoBuilder) {
  const f = g.frame(-122.4064, 37.7841, 45);
  // A skin a little off the measured wall, which runs from x -14.9 to 69.1.
  const [a, b]: Point[] = [[69.6, 78.75], [-15.4, 78.75]];
  const { wall, span } = along(g, f, a, b), bays = 17, bay = span / bays;
  const color = stone;
  openings(g, wall, [0, span], [-1, 6.6], { columns: bays, rows: 1, wide: 0.74, tall: 0.74, color: shade(color, 0.92), lit: 0.5 });
  openings(g, wall, [0, span], [7.4, 11.4], { columns: bays, rows: 1, wide: 0.6, tall: 0.6, color, lit: 0.2 });
  openings(g, wall, [0, span], [12.4, 28.4], { columns: bays, rows: 4, wide: 0.52, tall: 0.62, color, lit: 0.16 });
  openings(g, wall, [0, span], [30.6, 35], { columns: bays * 2, rows: 1, wide: 0.5, tall: 0.55, color, lit: 0.16 });
  const course = (z0: number, z1: number, out: number, by = 1.08) => {
    bar(g, wall, [-0.05, span + 0.05], [z0, z1], out, shade(color, by));
  };
  course(6.6, 7.4, 0.7);
  course(11.4, 12.4, 1.3);
  course(28.4, 30.6, 1.35);
  course(35, 36.4, 1.9, 1.14);
  bar(g, wall, [0.2, span - 0.2], [36.2, 38.6], 0.6, color);
  for (let i = 0; i < bays * 3; i++) bar(g, wall, [(i + 0.3) * (bay / 3), (i + 0.7) * (bay / 3)], [34.4, 34.8], 0.95, shade(color, 1.02), MAT_STONE, -0.36);
  // Giant half columns stand over the middle bays and at both ends.
  for (let i = 0; i <= bays; i++) {
    if (i > 2 && i < 5 || i > bays - 5 && i < bays - 2) continue;
    const x = Math.min(span - 0.9, Math.max(0.9, i * bay));
    g.cylinder(wall, x, -0.75, 0.52, 0.52, 12.9, 0.44, 0.44, 27.2, 12, shade(color, 1.14), MAT_STONE);
    g.box(wall, x, -0.7, 1.35, 1.1, 12.4, 12.95, shade(color, 1.1), MAT_STONE);
    g.frustum(wall, x, -0.7, 0.95, 0.8, 27.1, 1.4, 1.15, 28.2, shade(color, 1.16), MAT_STONE);
  }
  // The way in: a tall arch of light in the middle of the front.
  const mid = span / 2;
  bar(g, wall, [mid - 5.2, mid + 5.2], [-1, 11.6], 1.1, shade(color, 1.06));
  for (let k = 0; k < 12; k++) {
    const p = (n: number): [number, number, number] => [mid - 3.6 * Math.cos((Math.PI * n) / 12), -1.3, 6 + 3.6 * Math.sin((Math.PI * n) / 12)];
    g.tri(wall, [mid, -1.3, 6], p(k), p(k + 1), [0.8, 0.62, 0.4], MAT_EMISSIVE);
  }
  for (let k = 0; k < 6; k++) g.panel(wall, [mid - 3.6 + k * 1.2, -1.3, 0], [mid - 2.5 + k * 1.2, -1.3, 0], [mid - 2.5 + k * 1.2, -1.3, 5.7], [mid - 3.6 + k * 1.2, -1.3, 5.7], shade([0.8, 0.62, 0.4], 0.8 + 0.1 * (k % 3)), MAT_EMISSIVE);
}

function dome(g: GeoBuilder) {
  const f = g.frame(...g.lngLatAt(g.frame(-122.4064, 37.7841, 45), 25.7, 27.1), 45);
  const roof = 38, r = 15.55, sides = 32;
  const metal: RGB = [0.44, 0.47, 0.48];
  g.cylinder(f, 0, 0, r + 2.4, r + 2.4, roof - 0.6, r + 2.4, r + 2.4, roof + 1.2, sides, shade(stone, 0.8), MAT_STONE, [0.4, 0.4, 0.4], MAT_STONE);
  g.cylinder(f, 0, 0, r + 0.5, r + 0.5, roof + 1.2, r + 0.5, r + 0.5, roof + 5.4, sides, stone, MAT_STONE);
  g.cylinder(f, 0, 0, r + 1.1, r + 1.1, roof + 5.4, r + 1.1, r + 1.1, roof + 6.1, sides, shade(stone, 1.15), MAT_STONE, stone, MAT_STONE);
  // Windows round the drum, lit from the rotunda under them.
  for (let i = 0; i < sides; i++) {
    const at = (k: number, z: number): [number, number, number] => {
      const t = ((i + k) / sides) * Math.PI * 2, out = (r + 0.72) * (Math.abs(k - 0.5) > 0.2 ? 1 : 1);
      return [out * Math.cos(t), out * Math.sin(t), z];
    };
    g.panel(f, at(0.24, roof + 2), at(0.76, roof + 2), at(0.76, roof + 4.7), at(0.24, roof + 4.7), shade([0.86, 0.68, 0.44], 0.55 + 0.25 * ((i * 7) % 5) / 5), MAT_EMISSIVE);
  }
  // A shallow shell of glass between steel ribs, glowing a little at night.
  const rise = 9.2, rings = 7, base = roof + 6.1;
  const at = (i: number, k: number, by = 0): [number, number, number] => {
    const up = (k / rings) * 0.44 * Math.PI, t = (i / sides) * Math.PI * 2;
    return [(r * Math.cos(up) + by) * Math.cos(t), (r * Math.cos(up) + by) * Math.sin(t), base + rise * Math.sin(up) + by];
  };
  for (let i = 0; i < sides; i++)
    for (let k = 0; k < rings; k++) {
      const v = ((i * 13 + k * 7) % 11) / 11;
      g.panel(f, at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), shade([0.4, 0.44, 0.42], 0.75 + 0.35 * v), k < 5 ? MAT_EMISSIVE : MAT_STEEL);
    }
  const world = (p: [number, number, number]): [number, number, number] => [...g.lngLatAt(f, p[0], p[1]), p[2]];
  for (let i = 0; i < sides; i += 2)
    for (let k = 0; k < rings; k++) g.strutLngLat(world(at(i, k, 0.12)), world(at(i, k + 1, 0.12)), 0.17, metal, MAT_STEEL);
  for (let k = 1; k < rings; k += 2)
    for (let i = 0; i < sides; i++) g.strutLngLat(world(at(i, k, 0.1)), world(at(i + 1, k, 0.1)), 0.1, metal, MAT_STEEL);
  const crown = base + rise * Math.sin(0.44 * Math.PI) - 0.2;
  g.cylinder(f, 0, 0, 3.1, 3.1, crown, 2.9, 2.9, crown + 1.7, 16, metal, MAT_STEEL);
  g.cylinder(f, 0, 0, 3.3, 3.3, crown + 1.7, 0.2, 0.2, crown + 3.3, 16, shade(metal, 0.85), MAT_STEEL);
  g.cylinder(f, 0, 0, 0.12, 0.12, crown + 3, 0.05, 0.05, crown + 9, 6, metal, MAT_STEEL);
}
