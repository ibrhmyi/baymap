import type { Front, Kit, Paint } from "./oldFronts";
import { tarred } from "./oldPaint";

/**
 * A side nobody has described, behind a front that is known: a bare wall, or a
 * plain grid of windows, one row to each of `rows`.
 */
export function plainBack(f: Front, kit: Kit, rim: number, paint: Paint, windows?: { z: (n: number) => number; rows: [number, number][]; bay: number }, out = 0.3) {
  const v = Math.max(out, f.proud + 0.1), n = kit.fronts.length, i = kit.fronts.indexOf(f);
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
  // It may stand out past a front that stops square at the corner.
  const [a, b] = f.ends(v);
  if (f.left > 0 && kit.fronts[(i + n - 1) % n].stop[1] < Infinity) f.side(a, 0, v, -1.2, rim, paint, -1);
  if (f.right > 0 && kit.fronts[(i + 1) % n].stop[0] < Infinity) f.side(b, 0, v, -1.2, rim, paint, 1);
  f.parapet(v, kit.top, rim, 0.35, paint, tarred);
}
