import type { Front, Kit, Paint } from "./oldFronts";
import { tarred } from "./oldPaint";

/**
 * A side nobody has described, behind a front that is known: a bare wall, or a
 * plain grid of windows, one row to each of `rows`.
 */
export function plainBack(f: Front, kit: Kit, rim: number, paint: Paint, windows?: { z: (n: number) => number; rows: [number, number][]; bay: number }) {
  const v = 0.3;
  let from = -1.2;
  if (windows && f.span > 5) {
    const bays = Math.max(1, Math.round(f.span / windows.bay)), pitch = f.span / bays;
    for (const [lo, hi] of windows.rows) {
      const next = windows.z(hi) + 0.4;
      f.wall(from, next, v, paint, Array.from({ length: bays }, (_, i) => ({ u: (i + 0.5) * pitch - 0.75, w: 1.5, lo: windows.z(lo), hi: windows.z(hi), back: 0.1, sash: { cols: 1, rows: 2 } })));
      from = next;
    }
  }
  f.wall(from, rim, v, paint);
  f.parapet(v, kit.top, rim, 0.35, paint, tarred);
}
