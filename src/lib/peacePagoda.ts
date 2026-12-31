import type { GeoBuilder, LANDMARK_BUILDERS, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { peacePlaza } from "./peacePlaza";

/**
 * The Peace Pagoda in Japantown, by Yoshiro Taniguchi, 1968, a gift from Osaka.
 * Known: twelve concrete pillars of 65 feet carry five round copper roofs that
 * narrow from 46 to 34 feet across; a bronze spire of nine rings ends in a
 * golden flame and a ball, 100 feet up; eight steps lead to the middle. The
 * roofs' levels are OpenStreetMap's. Guessed: the brackets, the core and the
 * lamps. The plaza round it is in peacePlaza.ts.
 */
export const peacePagoda: typeof LANDMARK_BUILDERS = [["Peace Pagoda", pagoda], ["Peace Plaza", peacePlaza]];

const concrete: RGB = [0.5, 0.485, 0.45];
const copper: RGB = [0.2, 0.245, 0.222];
const bronze: RGB = [0.27, 0.215, 0.125];
const gold: RGB = [0.62, 0.45, 0.17];
const [cx, cy] = [0.35, -0.05];

function pagoda(g: GeoBuilder) {
  const f = g.frame(-122.42986, 37.78507, 9.2), turn = Math.PI * 2, segs = 48;
  // Eight round steps.
  for (let i = 0; i < 8; i++) {
    const r = 8.3 - i * 0.36, z = -0.45 + i * 0.17;
    g.cylinder(f, cx, cy, r, r, i ? z - 0.19 : -3, r, r, z, segs, shade(concrete, 0.72 + i * 0.02), MAT_STONE, shade(concrete, 0.82 + i * 0.02), MAT_STONE);
  }
  const floor = 0.74, reach = 4.15;
  for (let k = 0; k < 12; k++) {
    const t = ((k + 0.5) / 12) * turn;
    g.cylinder(f, cx + reach * Math.cos(t), cy + reach * Math.sin(t), 0.36, 0.36, floor - 0.1, 0.32, 0.32, 18.4, 10, concrete, MAT_STONE);
  }
  // The slim core, with a glow of lamps at its foot.
  g.cylinder(f, cx, cy, 1.95, 1.95, floor - 0.1, 1.95, 1.95, 17.7, 24, shade(concrete, 0.72), MAT_STONE);
  g.cylinder(f, cx, cy, 2.12, 2.12, floor + 0.3, 2.12, 2.12, floor + 0.42, 24, [0.8, 0.6, 0.36], MAT_EMISSIVE, [0.8, 0.6, 0.36], MAT_EMISSIVE);
  [4, 7.5, 11, 14.5, 18].forEach((z, i) => tier(g, f, z, 7.01 - i * 0.457, i === 4, segs));

  // The spire: a bowl, nine rings, the flame and the ball.
  g.cylinder(f, cx, cy, 0.95, 0.95, 19.75, 0.85, 0.85, 20.35, 16, shade(bronze, 0.85), MAT_STEEL, bronze, MAT_STEEL);
  g.dome(f, cx, cy, 0.7, 0.7, 20.3, 0.55, 4, 14, bronze, MAT_STEEL);
  g.cylinder(f, cx, cy, 0.13, 0.13, 20.5, 0.09, 0.09, 29.2, 8, bronze, MAT_STEEL);
  for (let i = 0; i < 9; i++) {
    const [z, r] = [21.5 + i * 0.58, 0.78 - i * 0.045];
    g.cylinder(f, cx, cy, r * 0.8, r * 0.8, z, r, r, z + 0.16, 16, bronze, MAT_STEEL);
    g.cylinder(f, cx, cy, r, r, z + 0.16, r * 0.78, r * 0.78, z + 0.34, 16, shade(bronze, 1.2), MAT_STEEL, shade(bronze, 0.9), MAT_STEEL);
  }
  // Four tongues of gilded flame round the mast.
  for (let k = 0; k < 4; k++) {
    const t = (k / 4) * turn + 0.4, [c, s] = [Math.cos(t), Math.sin(t)];
    const at = (r: number, z: number, side = 0): Vec3 => [cx + r * c - side * s, cy + r * s + side * c, z];
    for (const side of [-0.08, 0.08]) {
      const [a, b, d, e] = [at(0.1, 26.75, side), at(0.62, 27.2, side), at(0.42, 28, side), at(0.1, 28.75, side)];
      if (side < 0) { g.tri(f, a, b, d, gold, MAT_STEEL); g.tri(f, a, d, e, gold, MAT_STEEL); }
      else { g.tri(f, b, a, d, gold, MAT_STEEL); g.tri(f, d, a, e, gold, MAT_STEEL); }
    }
  }
  g.dome(f, cx, cy, 0.3, 0.3, 29.45, 0.42, 5, 12, gold, MAT_STEEL);
  g.cylinder(f, cx, cy, 0.08, 0.08, 29.1, 0.3, 0.3, 29.45, 12, gold, MAT_STEEL);
}

/** One round roof: a shallow copper cone on a thick rim, brackets below. */
function tier(g: GeoBuilder, f: LocalFrame, z: number, r: number, last: boolean, segs: number) {
  const turn = Math.PI * 2, at = (q: number, k: number, up: number): Vec3 => [cx + q * Math.cos((k / segs) * turn), cy + q * Math.sin((k / segs) * turn), up];
  const out = (k: number, tilt: number): Vec3 => { const [c, s] = [Math.cos((k / segs) * turn), Math.sin((k / segs) * turn)], n = Math.hypot(1, tilt); return [c / n, s / n, tilt / n]; };
  // The cone curves a little, steeper towards the middle.
  const rings: [number, number][] = [[r, z + 0.5], [r * 0.72, z + 0.95], [r * 0.45, z + 1.5], [last ? 0.8 : 1.6, z + 2.05]];
  for (let k = 0; k < segs; k++) {
    g.smoothPanel(f, at(r - 0.12, k, z), at(r - 0.12, k + 1, z), at(r, k + 1, z + 0.5), at(r, k, z + 0.5), out(k, 0), out(k + 1, 0), out(k + 1, 0), out(k, 0), shade(concrete, 1.05), MAT_STONE);
    g.panel(f, at(1.8, k, z + 0.35), at(1.8, k + 1, z + 0.35), at(r - 0.12, k + 1, z), at(r - 0.12, k, z), shade(concrete, 0.72), MAT_STONE);
    for (let i = 0; i < 3; i++) {
      const [[p, low], [q, high]] = [rings[i], rings[i + 1]], tilt = (p - q) / (high - low);
      g.smoothPanel(f, at(p, k, low), at(p, k + 1, low), at(q, k + 1, high), at(q, k, high), out(k, tilt), out(k + 1, tilt), out(k + 1, tilt), out(k, tilt), shade(copper, 0.92 + 0.06 * i + (k % 2 ? 0.05 : 0)), MAT_STEEL);
    }
  }
  // A ring beam on the pillars, and an arm of concrete out from each one.
  g.cylinder(f, cx, cy, 4.62, 4.62, z - 0.55, 4.62, 4.62, z + 0.05, 36, shade(concrete, 0.9), MAT_STONE);
  g.cylinder(f, cx, cy, 4.62, 4.62, z - 0.54, 3.7, 3.7, z - 0.55, 36, shade(concrete, 0.62), MAT_STONE);
  for (let k = 0; k < 12; k++) {
    const t = ((k + 0.5) / 12) * turn, [c, s] = [Math.cos(t), Math.sin(t)], reach = r - 0.75;
    const p = (q: number, side: number, up: number): Vec3 => [cx + q * c - side * s, cy + q * s + side * c, up];
    for (const side of [-0.16, 0.16]) {
      const [a, b, d, e] = [p(4.5, side, z - 0.5), p(reach, side, z - 0.12), p(reach, side, z + 0.05), p(4.5, side, z + 0.1)];
      if (side < 0) g.panel(f, a, b, d, e, concrete, MAT_STONE); else g.panel(f, b, a, e, d, concrete, MAT_STONE);
    }
    g.panel(f, p(4.5, 0.16, z - 0.5), p(reach, 0.16, z - 0.12), p(reach, -0.16, z - 0.12), p(4.5, -0.16, z - 0.5), shade(concrete, 0.7), MAT_STONE);
  }
}
