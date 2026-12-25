import type { Design } from "./oldDesigns";
import type { Hole, Kit } from "./oldFronts";
import { metal, stone, tarred } from "./oldPaint";

/**
 * 185 Berry, China Basin Landing: three storeys of concrete frame from 1991,
 * and two of steel that HOK set on top of them in 2008. The new floors rest on
 * rubber bearings, and a metal screen the length of the building hides the
 * joint. That much is documented; the windows, the skin of either part and
 * every colour are guesses.
 * https://www.bdcnetwork.com/stacked-185-berry-street-china-basin
 * https://www.hathawaydinwiddie.com/project/china-basin-addition/
 * https://www.sfgate.com/bayarea/article/185-Berry-has-seismic-beauty-not-curb-appeal-3284106.php
 */
function chinaBasin(kit: Kit) {
  const cast = stone(0xc3baa9), base = stone(0xa79e8e), sheet = metal(0xaeb4b6), screen = metal(0x555b5e), dark = metal(0x3a3f42);
  const S = kit.storey, n = kit.floors, joint = Math.round(n * 0.6), W = 0.5, N = 0.28, rim = kit.deck + 0.6;
  for (const f of kit.fronts) {
    const bays = Math.max(1, Math.round(f.span / 6.2)), bay = f.span / bays, plain = f.span < 4;
    for (let i = 0; i < n; i++) {
      const z = i * S, old = i < joint;
      const holes: Hole[] = plain ? [] : Array.from({ length: bays }, (_, k) => (old
        ? { u: k * bay + 0.55, w: bay - 1.1, lo: z + (i ? 0.24 : 0.08) * S, hi: z + 0.84 * S, sash: { cols: 4, rows: i ? 1 : 2, shop: !i } }
        : { u: k * bay + 0.12, w: bay - 0.24, lo: z + 0.2 * S, hi: z + 0.9 * S, sash: { cols: 5, rows: 1 } }));
      f.wall(i ? z : -1.2, z + S, old ? W : N, old ? (i ? cast : base) : sheet, holes);
      if (!plain && old && i) f.band(z - 0.16, z + 0.1, W, W + 0.12, cast);
      if (!plain && !old) for (let k = 0; k <= bays; k++) {
        const u = Math.max(0.06, Math.min(f.span - 0.06, k * bay));
        f.block(u - 0.06, u + 0.06, z + 0.14 * S, z + 0.95 * S, N, N + 0.16, dark);
      }
    }
    // The screen over the joint: louvres, standing out from both.
    const z = joint * S;
    f.flat(0, 0, N, W, z, cast, true, true);
    f.band(z - 0.55, z + 0.5, W, W + 0.2, screen);
    for (let k = 0; k < 4; k++) f.band(z - 0.45 + k * 0.25, z - 0.36 + k * 0.25, W + 0.2, W + 0.29, sheet);
    f.wall(kit.top, rim, N, sheet);
    f.band(rim - 0.35, rim, N, N + 0.22, dark);
    f.parapet(N, kit.top, rim, 0.4, sheet, tarred);
  }
}

export const chinaBasinDesign: Record<string, Design> = { "b-185-berry-st": { floors: 5, build: chinaBasin } };
