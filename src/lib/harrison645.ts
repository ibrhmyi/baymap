import type { Design } from "./oldDesigns";
import type { Hole, Kit } from "./oldFronts";
import { iron, metal, stone, tarred } from "./oldPaint";

/**
 * 645 Harrison, 1947, by H. C. Baumann. Documented by the city's survey: four
 * storeys of reinforced concrete in the International style, smooth concrete
 * below and textured stucco above, a flat roof, eleven bays to Harrison, doors
 * of metal and glass set back between sidelights under a transom. Guesses: the
 * bands of steel sash, their sills and hoods, which bay the doors are in, the
 * bays to Vassar Place, the plainer walls behind, every colour.
 * https://sfplanninggis.org/docs/DPRForms/3763105.pdf
 */
function harrison(kit: Kit) {
  const stucco = stone(0xc4beb0), smooth = stone(0x8f8c85), lip = stone(0xd6d1c5), post = stone(0xb3ad9f), sash = metal(0x3a4246), dark = metal(0x2c2f31);
  const S = kit.storey, n = kit.floors, W = 0.42, rim = kit.deck + 0.6;
  const streets = kit.fronts.filter((f) => (f.faces(315, 20) || f.faces(45, 20)) && f.span > 6);
  kit.square(streets, W + 0.3);
  for (const f of kit.fronts) {
    if (f.span < 5) {
      f.wall(-1.2, rim, W, stucco);
      f.parapet(W, kit.top, rim, 0.4, stucco, tarred);
      continue;
    }
    const street = streets.includes(f), front = f.faces(315, 20), bays = front ? 11 : Math.round(f.span / 6.4), bay = f.span / bays, pier = street ? 0.5 : 1.7, door = front ? 5 : -1;
    for (let i = 0; i < n; i++) {
      const lo = (i + 0.3) * S, hi = (i + 0.84) * S;
      f.wall(i ? i * S : -1.2, (i + 1) * S, W, i ? stucco : smooth, street || i ? Array.from({ length: bays }, (_, k): Hole => {
        const u = k * bay + pier / 2, w = bay - pier;
        if (!i && k === door) return { u, w, lo: 0, hi, back: 0.02, sash: { cols: 6, rows: 3, shop: true } };
        return { u, w, lo: i ? lo : 0.24 * S, hi, back: 0.16, sash: { cols: 6, rows: i ? 4 : 3, group: 2, shop: !i } };
      }) : []);
      if (!street) continue;
      // A thin sill and a deeper hood run the length of every band of windows.
      if (i) {
        f.band(lo - 0.14, lo, W, W + 0.16, lip);
        f.band(hi, hi + 0.16, W, W + 0.3, lip);
      } else f.band(S - 0.3, S - 0.06, W, W + 0.2, lip);
      if (i && !kit.bare) for (let k = 1; k < bays; k++) f.block(k * bay - pier / 2 + 0.06, k * bay + pier / 2 - 0.06, lo, hi, W, W + 0.07, post);
    }
    if (front) {
      const a = door * bay + pier / 2, b = (door + 1) * bay - pier / 2, hi = 0.84 * S;
      f.block(a - 0.5, b + 0.5, hi + 0.04, hi + 0.26, W, W + 1.5, lip);
      f.block(a - 0.44, b + 0.44, hi + 0.1, hi + 0.2, W + 1.5, W + 1.54, dark);
      if (!kit.bare) {
        for (const t of [0.22, 0.5, 0.78]) f.block(a + t * (b - a) - 0.06, a + t * (b - a) + 0.06, 0, hi, 0.04, 0.16, sash);
        f.block(a, b, 2.45, 2.6, 0.04, 0.18, sash);
      }
    }
    f.wall(kit.top, rim, W, stucco);
    f.parapet(W, kit.top, rim, 0.4, stucco, street ? iron : tarred);
  }
}

export const harrisonDesign: Record<string, Design> = { "b-645-harrison-st": { floors: 4, build: harrison } };
