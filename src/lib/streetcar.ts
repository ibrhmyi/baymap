import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { shade } from "./masonry";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * One of the F line's streamlined cars of the 1940s: 14 metres long with
 * rounded ends, its front to the right, in a lower and an upper colour.
 */
export function streetcar(g: GeoBuilder, f: LocalFrame, lower: RGB, upper: RGB) {
  // The plan at a distance `off` inside the widest line.
  const plan = (off: number): Point[] => ([-1, 1] as const).flatMap((s) => Array.from({ length: 9 }, (_, k): Point => {
    const a = (k / 8 - 0.5) * Math.PI;
    return [s * (5.7 + (1.35 - off) * Math.cos(a)), s * (1.3 - off) * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6];
  }));
  const layer = (off: number, z0: number, z1: number, color: RGB) => g.prism(f, plan(off), z0, z1, color, MAT_STEEL, shade(color, 1.1), MAT_STEEL);
  layer(0.25, 0.25, 0.5, [0.08, 0.08, 0.085]);
  layer(0, 0.5, 1.45, lower);
  layer(-0.04, 1.45, 1.62, shade(upper, 1.05));
  layer(0.36, 1.62, 2.55, [0.075, 0.085, 0.1]);
  layer(0, 2.55, 2.85, upper);
  layer(0.32, 2.85, 3.08, upper);
  layer(0.62, 3.08, 3.26, shade(upper, 0.85));
  // Lit windows down both sides, between posts of the upper colour.
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) {
    const x = -5.5 + i;
    g.box(f, x, s * 1.2, 0.24, 0.16, 1.62, 2.55, upper, MAT_STEEL);
    if (i < 10) { const pane: [number, number, number][] = [[x + 0.16, s * 1.18, 1.72], [x + 0.84, s * 1.18, 1.72], [x + 0.84, s * 1.18, 2.46], [x + 0.16, s * 1.18, 2.46]]; const [a, b, c, d] = s < 0 ? pane : [pane[1], pane[0], pane[3], pane[2]]; g.panel(f, a, b, c, d, [0.62, 0.45, 0.25], MAT_EMISSIVE); }
  }
  g.dome(f, 7.0, 0, 0.16, 0.16, 1.05, 0.3, 2, 8, [0.95, 0.82, 0.55], MAT_EMISSIVE);
  // The trolley pole leans back from the roof to the wire.
  g.box(f, -1.2, 0, 1.6, 0.5, 3.26, 3.45, [0.2, 0.2, 0.2], MAT_STEEL);
  g.strutLngLat([...g.lngLatAt(f, -1.2, 0), 3.4], [...g.lngLatAt(f, -6.6, 0), 5.6], 0.13, [0.16, 0.16, 0.16], MAT_STONE);
}
