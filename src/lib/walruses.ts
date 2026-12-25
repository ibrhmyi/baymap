import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { Side } from "./walls";

/**
 * The six walrus heads at 350 California Street. Known: Sierra granite, looped
 * with rope, saved with a marble frame from the Alaska Commercial Building
 * (Henry Meyers and Clarence Ward, 1908), which stood here until 1975; in a row
 * at the way into a shop, over a few steps, back from the street. The tower is
 * by Skidmore, Owings and Merrill, 1977. Guesses: that the recess at the
 * tower's south-east corner is the place, the order of the row, the size of the
 * heads and the look of the shop.
 * https://www.atlasobscura.com/places/the-walruses-heads-of-the-financial-district
 * https://www.hmdb.org/m.asp?m=71449
 * https://www.sfchronicle.com/bayarea/article/8-buildings-worth-seeking-out-in-Financial-6295926.php
 */
export const walruses: typeof LANDMARK_BUILDERS = [["Walruses of 350 California", build]];

const NOTCH: [Point, Point] = [[17.7, -7.8], [25.5, -6.4]], ROW = 4.75;
const granite: RGB = [0.86, 0.85, 0.82], dark: RGB = [0.5, 0.49, 0.47], rope: RGB = [0.92, 0.88, 0.79], ivory: RGB = [1, 0.98, 0.92], marble: RGB = [0.92, 0.9, 0.85], metal: RGB = [0.16, 0.16, 0.16];

function build(g: GeoBuilder) {
  const f = g.frame(-122.40083215, 37.79339405), s = new Side(g, f, ...NOTCH), long = s.long;
  // Steps, the shop's lit glass and the marble frame round it.
  for (let i = 0; i < 3; i++) s.block(1.1 - i * 0.3, long - 1.1 + i * 0.3, 0, 1.9 - i * 0.55, i * 0.24 - 0.4, 0.24 * (i + 1), [0.5, 0.49, 0.47]);
  for (let i = 0; i < 4; i++) { const w = (long - 3.2) / 4; s.rect(1.6 + i * w, 1.6 + (i + 1) * w, 0.12, 0.72, 3.4, i % 2 ? [0.78, 0.63, 0.42] : [0.86, 0.71, 0.49], MAT_EMISSIVE); }
  for (let i = 1; i < 4; i++) { const u = 1.6 + (i * (long - 3.2)) / 4; s.fin(u - 0.085, u + 0.085, 0.12, 0.3, 0.72, 3.4, metal, MAT_STEEL); }
  for (const u of [0.9, long - 1.6]) s.fin(u, u + 0.7, 0, 0.5, 0.72, 3.4, marble);
  s.block(0.6, long - 0.6, 0, 0.66, 3.4, 3.95, marble);
  // The band the heads look out from.
  s.fin(0.1, long - 0.1, 0, 0.36, 3.95, 5.6, granite);
  s.block(0, long, 0, 0.6, 5.6, 5.85, dark);
  for (let i = 0; i < 6; i++) head(0.85 + (i * (long - 1.7)) / 5);

  function head(mid: number) {
    const at = ([u, v, z]: Vec3) => s.at(mid + u, 0.36 + v, ROW + z);
    /** An egg of stone, smoothly shaded. */
    const egg = ([cu, cv, cz]: Vec3, [ru, rv, rz]: Vec3, color: RGB, around = 10, rings = 6) => {
      const point = (i: number, k: number): [Vec3, Vec3] => {
        const a = (i / around) * 2 * Math.PI, b = (k / rings - 0.5) * Math.PI, x = Math.cos(b) * Math.cos(a), y = Math.cos(b) * Math.sin(a), z = Math.sin(b);
        const p = at([cu + ru * x, cv + rv * y, cz + rz * z]), q = at([cu + ru * x + x / ru * 0.01, cv + rv * y + y / rv * 0.01, cz + rz * z + z / rz * 0.01]);
        return [p, [q[0] - p[0], q[1] - p[1], q[2] - p[2]]];
      };
      for (let i = 0; i < around; i++) for (let k = 0; k < rings; k++) {
        const [a, na] = point(i, k), [b, nb] = point(i + 1, k), [c, nc] = point(i + 1, k + 1), [d, nd] = point(i, k + 1);
        g.smoothPanel(f, a, b, c, d, na, nb, nc, nd, color, MAT_STONE);
      }
    };
    // The collar of rope, a strand light and a strand dark.
    const turns = 20, collar = 0.47, thick = 0.075;
    for (let i = 0; i < turns; i++) {
      const spot = (j: number, side: number): Vec3 => {
        const a = ((j + side * 0.5) / turns) * 2 * Math.PI, r = collar + thick * Math.cos(side * Math.PI);
        return at([Math.cos(a) * r, 0.06, Math.sin(a) * r]);
      };
      const top = (j: number): Vec3 => { const a = ((j + 0.25) / turns) * 2 * Math.PI; return at([Math.cos(a) * collar, 0.17, Math.sin(a) * collar]); };
      const color = i % 2 ? rope : dark;
      g.panel(f, spot(i, 0), top(i), top(i + 1), spot(i + 1, 0), color, MAT_STONE);
      g.panel(f, top(i), spot(i, 1), spot(i + 1, 1), top(i + 1), color, MAT_STONE);
    }
    egg([0, 0.16, 0.06], [0.37, 0.4, 0.4], granite);
    egg([0, 0.36, 0.0], [0.28, 0.28, 0.27], granite);
    for (const side of [-1, 1]) {
      egg([side * 0.13, 0.55, -0.08], [0.16, 0.15, 0.14], granite, 8, 5);
      egg([side * 0.19, 0.45, 0.17], [0.045, 0.045, 0.045], [0.1, 0.1, 0.1], 6, 4);
      egg([side * 0.06, 0.66, 0.03], [0.03, 0.03, 0.022], [0.14, 0.14, 0.14], 5, 3);
      // Tusks, curving in and back a little.
      const path: Vec3[] = [[side * 0.14, 0.56, -0.16], [side * 0.165, 0.6, -0.4], [side * 0.15, 0.58, -0.62], [side * 0.11, 0.52, -0.8]], widths = [0.058, 0.048, 0.034, 0.006];
      for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) {
        const ring = (n: number, j: number): Vec3 => { const a = (j / 6) * 2 * Math.PI, [u, v, z] = path[n]; return at([u + Math.cos(a) * widths[n], v + Math.sin(a) * widths[n], z]); };
        g.panel(f, ring(k, i), ring(k, i + 1), ring(k + 1, i + 1), ring(k + 1, i), ivory, MAT_STONE);
      }
    }
  }
}
