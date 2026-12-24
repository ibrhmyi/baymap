import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_STONE } from "./materials";

/** Fired clay, a little dusty. */
export const clay: RGB = [0.39, 0.225, 0.165];

/** A pitched roof of clay tiles over a rectangle, its ridge along the longer side. */
export function tiled(
  g: GeoBuilder, f: LocalFrame, [x0, y0, x1, y1]: number[], z: number, rise: number,
  { eaves = 0.9, hip = 0, color = clay, wall = [0.7, 0.67, 0.6] as RGB } = {},
) {
  const long = x1 - x0 >= y1 - y0;
  const [a0, a1, b0, b1] = long ? [x0, x1, y0, y1] : [y0, y1, x0, x1];
  const at = (a: number, b: number, h: number): Vec3 => (long ? [a, b, h] : [b, a, h]);
  const mid = (b0 + b1) / 2, half = (b1 - b0) / 2 + eaves, [from, to] = [a0 - eaves, a1 + eaves];
  // Along the ridge a hip leans in by as much as it needs, up to half the length.
  const lean = Math.min(hip, (to - from) / 2 - 0.2);
  const steps = Math.max(1, Math.round((to - from) / 3.2));
  for (const side of [-1, 1])
    for (let i = 0; i < steps; i++) {
      const [s, t] = [i / steps, (i + 1) / steps];
      const [low, high] = [(k: number) => from + (to - from) * k, (k: number) => from + lean + (to - from - 2 * lean) * k];
      g.panel(f, at(low(s), mid + side * half, z), at(low(t), mid + side * half, z), at(high(t), mid, z + rise), at(high(s), mid, z + rise),
        shade(color, hip ? 1 : 0.93 + 0.14 * noise(i + a0, side + b0)), MAT_STONE);
    }
  for (const [a, top] of [[from, from + lean], [to, to - lean]] as Point[]) {
    if (lean) g.tri(f, at(a, mid - half, z), at(a, mid + half, z), at(top, mid, z + rise), shade(color, 0.97), MAT_STONE);
    else {
      const face = a === from ? a0 - 0.05 : a1 + 0.05, up = rise * (1 - (half - eaves) / half);
      g.panel(f, at(face, mid - half + eaves, z), at(face, mid + half - eaves, z), at(face, mid + half - eaves, z + up), at(face, mid - half + eaves, z + up), wall, MAT_STONE);
      g.tri(f, at(face, mid - half + eaves, z + up), at(face, mid + half - eaves, z + up), at(face, mid, z + rise), wall, MAT_STONE);
    }
  }
  // The underside of the eaves, and the ridge.
  g.panel(f, at(from, mid - half, z), at(to, mid - half, z), at(to, mid + half, z), at(from, mid + half, z), shade(wall, 0.55), MAT_STONE);
  const [r0, r1] = [at(from + lean, mid - 0.22, 0), at(to - lean, mid + 0.22, 0)];
  if (to - from > 2 * lean + 1) g.box(f, (r0[0] + r1[0]) / 2, (r0[1] + r1[1]) / 2, Math.abs(r1[0] - r0[0]), Math.abs(r1[1] - r0[1]), z + rise - 0.12, z + rise + 0.22, shade(color, 0.86), MAT_STONE);
}
