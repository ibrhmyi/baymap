import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { noise, shade } from "./masonry";
import { MAT_STONE } from "./materials";

interface Roof { w: number; d: number; z: number; rise: number; w1: number; d1: number; lift: number; color: RGB; under: RGB; ridge?: boolean }

/** A hipped roof that sags in the middle and turns up at its corners. */
export function sweep(g: GeoBuilder, f: LocalFrame, { w, d, z, rise, w1, d1, lift, color, under, ridge = true }: Roof) {
  const along = 8, up = 4;
  const corners = (t: number): Point[] => {
    const [x, y] = [(w + (w1 - w) * t) / 2, (d + (d1 - d) * t) / 2];
    return [[-x, -y], [x, -y], [x, y], [-x, y]];
  };
  const at = (side: number, s: number, t: number, drop = 0): Vec3 => {
    const ring = corners(t), [a, b] = [ring[side], ring[(side + 1) % 4]];
    const curl = lift * Math.abs(2 * s - 1) ** 3 * (1 - t) ** 2;
    return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, z + rise * (0.62 * t + 0.38 * t * t) + curl - drop];
  };
  for (let side = 0; side < 4; side++) for (let i = 0; i < along; i++) {
    const [s0, s1] = [i / along, (i + 1) / along];
    for (let k = 0; k < up; k++) {
      const tone = shade(color, 0.86 + 0.28 * noise(i + side * 9, k));
      g.panel(f, at(side, s0, k / up), at(side, s1, k / up), at(side, s1, (k + 1) / up), at(side, s0, (k + 1) / up), tone, MAT_STONE);
    }
    // The edge of the eaves, and rafters under it that reach back to the wall.
    g.panel(f, at(side, s0, 0, 0.2), at(side, s1, 0, 0.2), at(side, s1, 0), at(side, s0, 0), shade(under, 1.15), MAT_STONE);
    const back = (s: number): Vec3 => { const [x, y] = at(side, s, 0.62); return [x, y, z - 0.05]; };
    g.panel(f, back(s0), back(s1), at(side, s1, 0, 0.2), at(side, s0, 0, 0.2), shade(under, i % 2 ? 0.5 : 0.62), MAT_STONE);
  }
  if (ridge && w1 > 0.6) {
    g.box(f, 0, 0, w1 + 0.5, 0.34, z + rise - 0.12, z + rise + 0.28, shade(color, 0.75), MAT_STONE);
    for (const s of [-1, 1]) g.frustum(f, s * (w1 / 2 + 0.2), 0, 0.36, 0.5, z + rise - 0.1, 0.22, 0.24, z + rise + 0.46, shade(color, 0.7), MAT_STONE);
  }
}
