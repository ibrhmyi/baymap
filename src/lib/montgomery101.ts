import { along, noise, shade } from "./buildingKit";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The front of 101 Montgomery Street, 1984. Documented: walls of precast
 * concrete, bay windows with wrought iron balconies, and a scalloped front
 * along Montgomery Street. Guesses: the shade of the concrete, how many bays
 * there are and how far each swells, that they start over a two-storey foot,
 * and which windows have a balcony.
 * https://www.101mont.com/building-info.html
 * https://m.rofo.com/building/CA/San-Francisco/101-Montgomery-Street-108122.html
 */
export const montgomery101: typeof LANDMARK_BUILDERS = [["101 Montgomery scalloped front", build]];

const concrete: RGB = [0.8, 0.73, 0.65], iron: RGB = [0.07, 0.07, 0.08];
const pane: RGB = [0.31, 0.32, 0.31], room: RGB = [0.72, 0.66, 0.55];
const FLOORS = 30, STOREY = 121 / FLOORS, FOOT = 2, BAYS = 5, LEAVES = 6;

function build(g: GeoBuilder) {
  const f = g.frame(-122.40249935, 37.79044105);
  // The two straight lengths of the front, north to south, in metres.
  const fronts: [Point, Point][] = [[[6.71, 23.1], [10, 2.95]], [[10.48, -0.55], [13.7, -20.8]]];
  fronts.forEach(([a, b], front) => {
    const { wall, span } = along(g, f, a, b);
    const wide = span / BAYS;
    for (let bay = 0; bay < BAYS; bay++) {
      // Each scallop is a shallow arc, and meets the next in a crease.
      const plan = (by: number) => Array.from({ length: LEAVES + 1 }, (_, i): Point => {
        const t = i / LEAVES;
        return [(bay + t) * wide, 0.4 + by + 1.15 * Math.sin(Math.PI * t)];
      });
      const [skin, glass, lip] = [plan(0), plan(-0.16), plan(0.07)];
      const sheet = (line: Point[], i: number, lo: number, hi: number, color: RGB, material: number) =>
        g.panel(wall, [...line[i], lo], [...line[i + 1], lo], [...line[i + 1], hi], [...line[i], hi], color, material);
      const ledge = (inner: Point[], outer: Point[], i: number, z: number, color: RGB) => {
        const at = (line: Point[], k: number): Vec3 => [...line[k], z];
        g.panel(wall, at(inner, i), at(inner, i + 1), at(outer, i + 1), at(outer, i), color, MAT_STONE);
      };
      const back = skin.map(([u]): Point => [u, 0.02]);
      const top = FLOORS * STOREY - 0.25;
      for (let i = 0; i < LEAVES; i++) {
        ledge(back, skin, i, FOOT * STOREY, shade(concrete, 0.5));
        ledge(back, skin, i, top, concrete);
      }
      // The ends of the row, where it leaves the wall.
      for (const i of [...(bay ? [] : [0]), ...(bay === BAYS - 1 ? [LEAVES] : [])]) g.panel(wall, [...back[i], FOOT * STOREY], [...skin[i], FOOT * STOREY], [...skin[i], top], [...back[i], top], shade(concrete, 0.8), MAT_STONE);
      for (let floor = FOOT; floor < FLOORS; floor++) {
        const z = floor * STOREY, sill = z + 0.95, head = z + 3.35;
        const lit = noise(floor + 40 * front, bay) > 0.8;
        const balcony = (floor - FOOT) % 9 === 0;
        for (let i = 0; i < LEAVES; i++) {
          sheet(skin, i, floor === FOOT ? z : z - STOREY + 3.35, sill, concrete, MAT_STONE);
          if (floor === FLOORS - 1) sheet(skin, i, head, top, concrete, MAT_STONE);
          ledge(glass, skin, i, sill, concrete);
          const end = i === 0 || i === LEAVES - 1;
          if (end) { sheet(skin, i, sill, head, concrete, MAT_STONE); continue; }
          const tone = 0.8 + 0.35 * noise(i + 9 * floor, bay + front);
          sheet(glass, i, sill, head, shade(lit ? room : pane, tone * (lit ? 0.8 : 1)), lit ? MAT_EMISSIVE : MAT_STEEL);
          if (!balcony) continue;
          // A shallow balcony: a rail and thin upright bars.
          const [p, q] = [lip[i], lip[i + 1]];
          for (const [lo, hi] of [[sill + 0.1, sill + 0.16], [sill + 0.98, sill + 1.05]]) sheet(lip, i, lo, hi, iron, MAT_STEEL);
          for (let k = 0; k < 5; k++) {
            const mix = (s: number): Point => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
            sheet([mix(k / 5), mix(k / 5 + 0.045)], 0, sill + 0.16, sill + 0.98, iron, MAT_STEEL);
          }
        }
      }
    }
  });
}
