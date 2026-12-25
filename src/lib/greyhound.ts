import type { Design } from "./oldDesigns";
import type { Hole, Kit } from "./oldFronts";
import { metal, stone, tarred } from "./oldPaint";

/**
 * California College of the Arts, in Greyhound's bus garage of 1951 by
 * Skidmore, Owings & Merrill, remade by Leddy Maytum Stacy in 1999. Documented:
 * one long rectangular hall of glass and concrete, full of light. Guesses: the
 * bays, the low wall under the glass, the bars of the sash, where the doors
 * are, the canopy over them, every colour.
 * https://www.sfgate.com/bayarea/article/Noted-architect-to-help-California-College-of-the-10618869.php
 * https://pcad.lib.washington.edu/building/20372
 */
function garage(kit: Kit) {
  const concrete = stone(0xb4b1a8), low = stone(0x96938b), steel = metal(0x43484b), dark = metal(0x2c2f31);
  const W = 0.42, P = 0.74, rim = kit.deck + 0.35, S = kit.storey, sill = 0.95, head = kit.top - 0.75;
  for (const f of kit.fronts) {
    if (f.span < 6) {
      f.wall(-1.2, rim, W, concrete);
      f.parapet(W, kit.top, rim, 0.4, concrete, tarred);
      continue;
    }
    const bays = Math.round(f.span / 6.1), bay = f.span / bays, door = f.faces(225, 20) ? Math.floor(bays / 2) : -9, w = bay - 0.6;
    const at = (k: number, lo: number, hi: number, rows: number, shop = false): Hole => ({ u: k * bay + 0.3, w, lo, hi, back: 0.08, sash: { cols: 5, rows, shop, seed: (k * 53 + Math.round(f.bearing)) % 256 } });
    const all = Array.from({ length: bays }, (_, k) => k), entry = (k: number) => k === door || k === door + 1;
    // One sheet of glass from the low wall to the beam, but for a bar where an opened office has its floor.
    f.wall(-1.2, S - 0.12, W, low, all.map((k) => at(k, entry(k) ? 0 : sill, S - 0.12, 3, true)));
    f.wall(S - 0.12, S + 0.12, W, steel);
    f.wall(S + 0.12, kit.top, W, concrete, all.map((k) => at(k, S + 0.12, head, 3)));
    if (!kit.bare) for (const k of all) for (const t of [0.4, 0.8]) f.block(k * bay + 0.3 + t * w - 0.06, k * bay + 0.3 + t * w + 0.06, entry(k) ? 0 : sill, head, 0.1, 0.3, steel);
    const [left, right] = f.ends(P);
    for (let k = 0; k <= bays; k++) f.block(k ? k * bay - 0.3 : left, k < bays ? k * bay + 0.3 : right, -1.2, kit.top - 0.5, W, P, concrete);
    f.band(kit.top - 0.55, kit.top + 0.05, W, P + 0.16, concrete);
    f.wall(kit.top, rim, W, concrete);
    f.parapet(W, kit.top, rim, 0.4, concrete, tarred);
    if (door > 0) {
      f.block(door * bay - 0.5, (door + 2) * bay + 0.5, 3.1, 3.32, P, P + 2.4, concrete);
      f.block(door * bay - 0.44, (door + 2) * bay + 0.44, 3.16, 3.26, P + 2.4, P + 2.44, dark);
    }
  }
}

export const greyhoundDesign: Record<string, Design> = { "b-1111-8th-st": { floors: 2, build: garage } };
