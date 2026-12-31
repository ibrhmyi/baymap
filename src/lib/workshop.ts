import type { Front, Hole, Paint } from "./oldFronts";

/** Pieces the brick and concrete workshops of the 1910s to the 1940s share. */

/** A steel window: fine panes, a frame, and stout bars at these shares of it. */
export function steel(f: Front, hole: Hole, frame: Paint, { cols, rows, bars = [], rails = [] }: { cols: number; rows: number; bars?: number[]; rails?: number[] }) {
  const { u, w, lo, hi, arch = 0, back = 0.03 } = hole, top = hi - arch, out = back + 0.08;
  f.glaze({ ...hole, sash: { cols, rows } });
  for (const a of [u, u + w - 0.07]) f.block(a, a + 0.07, lo, top, back, out, frame);
  f.block(u + 0.07, u + w - 0.07, lo, lo + 0.07, back, out, frame);
  if (!arch) f.block(u + 0.07, u + w - 0.07, hi - 0.07, hi, back, out, frame);
  for (const b of bars) f.block(u + w * b - 0.05, u + w * b + 0.05, lo + 0.07, top - (arch ? 0 : 0.07), back, out, frame);
  for (const r of rails) f.block(u + 0.07, u + w - 0.07, lo + (hi - lo) * r - 0.04, lo + (hi - lo) * r + 0.04, back, out - 0.01, frame);
}

/** A steel shutter in an opening. */
export function shutter(f: Front, { u, w, lo, hi, back = 0.03 }: Hole, paint: Paint, dark: Paint) {
  f.rect(u, u + w, lo, hi, back, paint);
  for (let z = lo + 0.35; z < hi - 0.1; z += 0.35) f.rect(u, u + w, z, z + 0.05, back + 0.012, dark);
}

/** Two doors, glazed or solid, between their posts. */
export function doors(f: Front, u: number, w: number, tall: number, back: number, frame: Paint, leaf?: Paint) {
  if (leaf) f.rect(u, u + w, 0.02, tall, back, leaf);
  else f.glaze({ u, w, lo: 0.05, hi: tall, back, sash: { cols: 2, rows: 1, shop: true } });
  for (const p of [u, u + w / 2 - 0.05, u + w - 0.1]) f.block(p, p + 0.1, 0.02, tall, back, back + 0.08, frame);
  f.block(u, u + w, tall, tall + 0.12, back, back + 0.08, frame);
}

/** `n` openings of width `w`, evenly spaced between two points of the wall. */
export function spaced(from: number, to: number, n: number, w: number, lo: number, hi: number, back = 0.03): Hole[] {
  const pitch = (to - from) / n;
  return Array.from({ length: n }, (_, i) => ({ u: from + (i + 0.5) * pitch - w / 2, w, lo, hi, back }));
}

/** The folds of corrugated iron: thin shaded lines up a wall, clear of `gaps`. */
export function folds(f: Front, from: number, to: number, lo: number, hi: number, v: number, step: number, paint: Paint, gaps: Hole[] = []) {
  for (let u = from + step / 2; u < to; u += step) {
    const cut = gaps.filter((g) => u > g.u - 0.08 && u < g.u + g.w && g.hi > lo && g.lo < hi).sort((a, b) => a.lo - b.lo);
    let z = lo;
    for (const g of cut) { f.rect(u, u + 0.05, z, Math.max(z, g.lo), v, paint); z = Math.max(z, g.hi); }
    f.rect(u, u + 0.05, z, hi, v, paint);
  }
}
