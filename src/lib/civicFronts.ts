import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Sash } from "./oldFronts";
import { levels, metal, stone, tarred, teeth } from "./oldPaint";

/** Fronts of civic buildings. */

/** Bays shared out along a front, one opening in the middle of each. */
function bays(f: Front, bay: number, w: number, lo: number, hi: number, sash: Sash, more: Partial<Hole> = {}, end = 1.2): Hole[] {
  const n = Math.floor((f.span - 2 * end) / bay), wide = n ? (f.span - 2 * end) / n : 0;
  return Array.from({ length: n }, (_, i) => ({ u: end + (i + 0.5) * wide - w / 2, w, lo, hi, back: 0.1, sash, ...more }));
}

/**
 * San Francisco Main Library, Pei Cobb Freed with Simon Martin-Vegue
 * Winkelstein Moris, completed in 1995. Known: Sierra White granite from the
 * quarry of the older Civic Center; a classical front in three parts, base,
 * order and attic, on the Civic Center side; plainer and more modern on Grove
 * and Hyde. Guessed: which parts of Larkin and Fulton the order covers, the
 * number of bays, and every size.
 */
function library(kit: Kit) {
  const W = 0.6, rim = kit.deck + 0.9, h = levels(kit, [0, 5.4, 9.4, 13.4, 17.4, 20.6, kit.top]);
  const granite = stone(0xc9c5ba), smooth = stone(0xd6d2c7), shade = stone(0xb3afa4), steel = metal(0x8d9296);
  for (const f of kit.fronts) {
    const civic = f.faces(261) || f.faces(351), small = f.span < 9;
    if (small) f.wall(-1.2, rim, W, granite);
    else if (civic) {
      const n = Math.floor((f.span - 2.4) / 6.2), wide = (f.span - 2.4) / n;
      f.wall(-1.2, h(5.4), W, granite, bays(f, 6.2, 2.5, 0.25, h(4.5), { cols: 3, rows: 4 }));
      // Joints cut across the base.
      for (const z of [1.1, 2, 2.9, 3.8]) for (let i = 0; i <= n; i++)
        f.block(i ? 1.2 + (i - 0.5) * wide + 1.5 : 0, i < n ? 1.2 + (i + 0.5) * wide - 1.5 : f.span, h(z), h(z) + 0.62, W, W + 0.09, smooth);
      f.wall(h(5.4), h(17.4), W, granite, bays(f, 6.2, 3.3, h(6.5), h(16.4), { cols: 4, rows: 12, group: 4 }, { back: -0.15 }));
      f.wall(h(17.4), rim, W, granite, bays(f, 6.2, 2.1, h(20.2), h(22.4), { cols: 2, rows: 2 }));
      for (let i = 0; i <= n; i++) {
        const u = 1.2 + i * wide;
        f.block(u - 0.62, u + 0.62, h(5.9), h(17), W, W + 0.42, smooth);
        f.block(u - 0.8, u + 0.8, h(5.4) + 0.3, h(5.9), W, W + 0.58, smooth);
        f.block(u - 0.8, u + 0.8, h(17), h(17.4), W, W + 0.58, smooth);
        f.block(u - 0.4, u + 0.4, h(19.7), h(22.8), W, W + 0.16, smooth);
      }
      // Steel spandrels where the floors cross the tall windows.
      for (let i = 0; i < n; i++) for (const z of [9.4, 13.4])
        f.block(1.2 + (i + 0.5) * wide - 1.65, 1.2 + (i + 0.5) * wide + 1.65, h(z) - 0.45, h(z) + 0.35, -0.15, 0.12, steel);
    } else {
      f.wall(-1.2, h(5.4), W, granite, bays(f, 7.4, 5.6, 0.3, h(4.4), { cols: 5, rows: 2, shop: true }));
      for (const [lo, hi] of [[5.4, 9.4], [9.4, 13.4], [13.4, 17.4]])
        f.wall(h(lo), h(hi), W, granite, bays(f, 7.4, 5.6, h(lo + 0.95), h(hi - 0.45), { cols: 6, rows: 2, group: 2 }, { back: 0 }));
      f.wall(h(17.4), rim, W, granite, bays(f, 7.4, 5.6, h(19.9), h(22.4), { cols: 6, rows: 1, group: 2 }));
    }
    const out = civic ? 0.85 : 0.4;
    f.band(h(5.4), h(5.4) + 0.3, W, W + out * 0.8, smooth);
    f.band(h(17.4), h(17.4) + 0.75, W, W + 0.3, smooth);
    if (civic && !small) teeth(f, 0, f.span, 0.95, 0.4, h(17.4) + 0.75, h(17.4) + 1.1, W, W + 0.62, shade);
    f.band(h(17.4) + 1.1, h(17.4) + 1.5, W, W + out + 0.25, smooth);
    f.band(kit.top - 0.35, kit.top + 0.05, W, W + 0.35, smooth);
    f.parapet(W, kit.top, rim, 0.5, granite, tarred);
  }
}

export const civic: Record<string, Design> = {
  "b-100-larkin-st": { floors: 6, build: library },
};
