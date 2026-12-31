import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { metal, stone, tarred } from "./oldPaint";

/**
 * 555 De Haro, Pioneer Square: a wooden soap factory that moved two blocks to
 * this corner in 1917, one of the oldest wooden buildings in trade in the
 * city, offices since about 1980. Only its history and its wood are
 * documented. The boards, the sash, the trim, the eaves and the paint are
 * guesses.
 * https://www.crexi.com/lease/properties/601333/california-555-de-haro-street
 * https://www.bisnow.com/san-francisco/news/office/the-swig-co-sells-potrero-hill-property-80609
 */
const board = stone(0xb9b3a4), shade = stone(0x8f897b), trim = stone(0xd9d4c6), dark = metal(0x4b4a45);

function pioneer(kit: Kit) {
  const S = kit.storey, W = 0.4, G = 0.14, rim = kit.deck + 0.35;
  for (const f of kit.fronts) {
    const bays = f.span < 2.6 ? 0 : Math.max(1, Math.round(f.span / 3.1)), bay = f.span / Math.max(1, bays), w = 1.5;
    for (let i = 0; i < kit.floors; i++) {
      const holes = Array.from({ length: bays }, (_, k): Hole => (
        { u: (k + 0.5) * bay - w / 2, w, lo: (i + 0.27) * S, hi: (i + 0.82) * S, back: G, sash: { cols: 3, rows: 4, group: 0, white: true } }));
      f.wall(i ? i * S : -1.2, (i + 1) * S, W, board, holes);
      if (kit.bare) continue;
      boards(f, i ? i * S : 0.35, (i + 1) * S, W, holes);
      for (const { u, lo, hi } of holes) {
        for (const x of [u - 0.17, u + w]) f.block(x, x + 0.17, lo, hi, W, W + 0.07, trim);
        f.block(u - 0.24, u + w + 0.24, hi, hi + 0.2, W, W + 0.11, trim);
        f.block(u - 0.24, u + w + 0.24, lo - 0.13, lo, W, W + 0.14, trim);
      }
    }
    if (!kit.bare && f.span > 2.6) for (const u of [0, f.span - 0.24]) f.block(u, u + 0.24, 0, kit.top - 0.3, W, W + 0.06, trim);
    f.band(-1.2, 0.35, W, W + 0.08, dark);
    f.band(kit.top - 0.3, kit.top + 0.05, W, W + 0.34, trim);
    f.wall(kit.top, rim, W, board);
    f.parapet(W, kit.top, rim, 0.35, board, tarred);
  }
}

/** The shadow under each board, broken by the windows. */
function boards(f: Front, from: number, to: number, v: number, holes: Hole[]) {
  for (let z = from + 0.32; z < to - 0.06; z += 0.32) {
    let u = 0;
    for (const hole of holes) {
      if (z < hole.lo - 0.16 || z > hole.hi + 0.2) continue;
      f.rect(u, hole.u - 0.17, z, z + 0.045, v + 0.03, shade);
      u = hole.u + hole.w + 0.17;
    }
    f.rect(u, f.span, z, z + 0.045, v + 0.03, shade);
  }
}

export const pioneerDesign: Record<string, Design> = { "b-555-de-haro-st": { floors: 3, build: pioneer } };
