import type { Design } from "./oldDesigns";
import type { Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred, teeth } from "./oldPaint";

/**
 * 28 Second, the Schwabacher Building, 1914. Documented by the city's survey:
 * a seven-storey loft of reinforced concrete in the American Commercial style
 * with Renaissance Revival ornament, paired ribbon windows in wood sash with
 * transoms over them, a dentilled cornice of sheet metal, a flat roof.
 * Guesses: three bays to the street, the shopfronts, the mouldings of the
 * piers, the few windows of the side walls, every colour.
 * https://sfplanninggis.org/docs/DPRForms/3707002.pdf
 */
function schwabacher(kit: Kit) {
  const body = stone(0xc9bda6), trim = stone(0xd8cdb8), side = stone(0xaea595), sheet = metal(0xb9ad97), wood = metal(0x5b4636), dark = metal(0x2c2f31);
  const S = kit.storey, n = kit.floors, W = 0.42, P = W + 0.22, rim = kit.deck + 0.8, z = levels(kit, [0, 4.7, ...Array.from({ length: n - 1 }, (_, i) => 4.7 + ((i + 1) * (kit.top - 4.7)) / (n - 1))]);
  const floor = (i: number) => (i ? 4.7 + ((i - 1) * (kit.top - 4.7)) / (n - 1) : 0), T = (kit.top - 4.7) / (n - 1);
  const streets = kit.fronts.filter((f) => f.faces(45, 20) && f.span > 6);
  kit.square(streets, P);
  for (const f of kit.fronts) {
    if (!streets.includes(f)) {
      // Party walls: plain, with a window here and there above the neighbours.
      const count = f.span > 12 ? Math.floor(f.span / 6) : 0;
      for (let i = 0; i < n; i++) f.wall(i ? i * S : -1.2, (i + 1) * S, W, side, i < 3 ? [] : Array.from({ length: count }, (_, k): Hole => ({ u: ((k + 0.5) * f.span) / count - 0.8, w: 1.6, lo: (i + 0.3) * S, hi: (i + 0.8) * S, sash: { cols: 2, rows: 2 } })));
      f.wall(kit.top, rim - 0.4, W, side);
      f.parapet(W, kit.top, rim - 0.4, 0.4, side, tarred);
      continue;
    }
    const bays = 3, bay = f.span / bays, pier = 0.9, [left, right] = f.ends(P);
    f.wall(-1.2, z(4.7), W, trim, Array.from({ length: bays }, (_, k): Hole => ({ u: k * bay + pier / 2, w: bay - pier, lo: k === 1 ? 0 : 0.5, hi: z(4), sash: { cols: 4, rows: 3, shop: true } })));
    for (let i = 1; i < n; i++) {
      const lo = z(floor(i) + 0.22 * T), hi = z(floor(i) + 0.86 * T);
      f.wall(z(floor(i)), z(floor(i) + T), W, body, Array.from({ length: bays }, (_, k): Hole => ({ u: k * bay + pier / 2, w: bay - pier, lo, hi, sash: { cols: 4, rows: 1 } })));
      for (let k = 0; k < bays; k++) {
        const a = k * bay + pier / 2, b = (k + 1) * bay - pier / 2;
        f.block(a, b, lo - 0.18, lo, W, W + 0.13, trim);
        if (kit.bare) continue;
        // Two pairs of sash, a heavier post between them and the transoms above.
        const bar = lo + (hi - lo) * 0.7;
        f.block(a, b, bar, bar + 0.11, 0.12, 0.24, wood);
        f.block(a, b, lo, lo + 0.09, 0.12, 0.22, wood);
        for (const [t, w] of [[0.25, 0.09], [0.5, 0.26], [0.75, 0.09]]) f.block(a + t * (b - a) - w / 2, a + t * (b - a) + w / 2, lo, hi, 0.12, 0.26, wood);
        // A sunk panel under the sill.
        if (i > 1) f.block(a + 0.3, b - 0.3, z(floor(i) + 0.03 * T), lo - 0.32, W, W + 0.05, trim);
      }
    }
    for (let k = 0; k <= bays; k++) {
      const [a, b] = [k ? k * bay - pier / 2 + 0.1 : left, k < bays ? k * bay + pier / 2 - 0.1 : right];
      f.block(a, b, -1.2, z(4.1), W, P + 0.06, trim);
      f.block(a, b, z(4.95), z(kit.top - 0.95), W, P, body);
      f.block(a - 0.06, b + 0.06, z(kit.top - 1.35), z(kit.top - 0.95), W, P + 0.09, trim);
      f.block(a, b, z(floor(n - 1)) - 0.3, z(floor(n - 1)) - 0.05, W, P + 0.07, trim);
    }
    f.band(z(4.1), z(4.75), W, P + 0.1, trim);
    f.band(z(4.75), z(4.95), W, P + 0.28, trim);
    if (!kit.bare) f.rect(0.4, f.span - 0.4, 4.22, 4.62, P + 0.12, dark);
    // The cornice: a frieze, dentils, brackets, and the metal hood over them.
    const top = kit.top;
    f.band(top - 0.85, top - 0.45, W, P + 0.1, sheet);
    teeth(f, 0.05, f.span - 0.05, 0.36, 0.19, top - 0.45, top - 0.2, W, P + 0.26, sheet);
    f.band(top - 0.2, top - 0.02, W, P + 0.34, sheet);
    teeth(f, 0.05, f.span - 0.05, 1.05, 0.26, top - 0.02, top + 0.3, W, P + 0.82, sheet);
    f.band(top + 0.3, top + 0.5, W, P + 0.95, sheet);
    f.band(top + 0.5, top + 0.68, W, P + 1.08, sheet);
    f.wall(top + 0.68, rim, W, body);
    f.parapet(W, kit.top, rim, 0.4, body, tarred);
  }
}

export const schwabacherDesign: Record<string, Design> = { "b-28-2nd-st": { floors: 7, build: schwabacher } };
