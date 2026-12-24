import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STONE } from "./materials";

// What the models of single buildings share: walls, slabs and lit glass.

export const lamp: RGB = [0.72, 0.57, 0.4];
export const shade = (color: RGB, by: number) => color.map((c) => c * by) as RGB;
export const noise = (i: number, k = 0) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;

/** A frame along the wall from a to b: x runs along it, y to its left. */
export function along(g: GeoBuilder, f: LocalFrame, a: Point, b: Point) {
  const turn = (Math.atan2(f.sin, f.cos) + Math.atan2(b[1] - a[1], b[0] - a[0])) * (180 / Math.PI);
  return { wall: g.frame(...g.lngLatAt(f, ...a), turn), span: Math.hypot(b[0] - a[0], b[1] - a[1]) };
}

/** The seen faces of a block before the wall: no back, or it would flicker. */
export function slab(
  g: GeoBuilder, wall: LocalFrame, l: number, r: number, y0: number, y1: number, lo: number, hi: number, color: RGB, material = MAT_STONE, ends: boolean | "left" | "right" = true, soffit = false,
) {
  g.panel(wall, [l, y1, lo], [r, y1, lo], [r, y1, hi], [l, y1, hi], color, material);
  for (const u of ends === "left" ? [l] : ends === "right" ? [r] : ends ? [l, r] : []) g.panel(wall, [u, y0, lo], [u, y1, lo], [u, y1, hi], [u, y0, hi], color, material);
  for (const z of soffit ? [lo, hi] : [hi]) g.panel(wall, [l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z], color, material);
}

/** Tall glass at dusk with the lights on behind it, brightest at the floor. */
export function litGlass(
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
