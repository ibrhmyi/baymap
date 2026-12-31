import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, metal, stone, tarred } from "./oldPaint";

/**
 * 539 Bryant Street, the Shreve & Company factory of 1912 by Nathaniel
 * Blaisdell. The photograph in the city's Central SoMa survey shows the corner
 * of Zoe Street: four tall storeys painted buff over a plinth, nine bays to
 * Bryant Street, steel windows of many panes, hoods with keystones over flat
 * arches on the second storey, a course above them that drops at every pier,
 * and a cornice on scrolled brackets. Guesses: the shades, the door in the last
 * bay, Zoe Street beyond the seven bays in view, and Welsh Street, drawn the
 * same. The billboard on the roof in the photograph is left out.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/Central%20SoMa.pdf
 */
const W = 0.32, OPEN = 3.72;

function factory(kit: Kit) {
  const buff = stone(0xc7b48e), trim = stone(0xcdbb97), shade = stone(0xa8966f), dark = metal(0x24272a), wood = metal(0x5b3a2a);
  const rim = kit.deck + 0.05, s = kit.storey;
  // Sill, head and arch of each storey; the opened building has the map's five.
  const rows: [number, number, number][] = kit.bare
    ? Array.from({ length: kit.floors }, (_, i) => [(i + 0.22) * s, (i + 0.86) * s, i === 1 ? 0.6 : 0])
    : [[1.85, 5.35, 0], [6.6, 9.2, 0.72], [10.4, 13.45, 0], [14.55, 17.55, 0]];
  const cuts = rows.map(([lo], i) => (i ? (lo + rows[i - 1][1]) / 2 : -1.2)), course = rows[2][0] - 0.75;

  const street = (f: Front, bays: number, door: boolean) => {
    const pitch = f.span / bays, wide = Math.min(OPEN, pitch - 0.9);
    rows.forEach(([lo, hi, arch], i) => {
      const holes: Hole[] = Array.from({ length: bays }, (_, k) => {
        const u = (k + 0.5) * pitch - wide / 2;
        if (!i && door && k === bays - 1) return { u: u + 0.6, w: wide - 1.2, lo: 0, hi: 3.5, back: 0.06, fill: wood };
        return { u, w: wide, lo, hi, arch, back: 0.05, sash: { cols: 6, rows: 6, group: 2 } };
      });
      f.wall(cuts[i], cuts[i + 1] ?? rim, W, buff, holes);
      for (const { u, w, fill } of holes) if (!fill) f.block(u - 0.08, u + w + 0.08, lo - 0.16, lo, W, W + 0.1, trim);
      if (!arch) return;
      const r = ((wide * wide) / 4 + arch * arch) / (2 * arch), half = Math.asin(wide / 2 / r);
      for (const { u } of holes) {
        archivolt(f, u + wide / 2, hi - r, r + 0.1, r + 0.36, W, 0.13, trim, half);
        f.block(u + wide / 2 - 0.13, u + wide / 2 + 0.13, hi + 0.06, course, W, W + 0.2, trim);
        for (const x of [u - 0.3, u + wide + 0.04]) f.block(x, x + 0.26, lo, hi - arch, W, W + 0.07, trim);
      }
    });
    f.band(course, course + 0.22, W, W + 0.14, trim);
    f.band(rows[0][0] - 0.42, rows[0][0] - 0.2, W, W + 0.08, trim);
    for (let k = 0; k <= bays; k++) {
      const u = Math.min(f.span - 0.3, Math.max(0.3, k * pitch));
      f.block(u - 0.26, u + 0.26, course - 0.34, course, W, W + 0.1, trim);
      // A scroll under the cornice: a deep head on a leaner foot.
      f.block(u - 0.22, u + 0.22, rim - 1.35, rim - 0.62, W, W + 0.72, shade);
      f.block(u - 0.18, u + 0.18, rim - 2.15, rim - 1.35, W, W + 0.36, shade);
      f.block(u - 0.27, u + 0.27, rim - 1.02, rim - 0.6, W, W + 0.86, trim);
      if (k < bays && k % 2) f.rect(k * pitch + 0.9, k * pitch + 2.6, 0.15, 0.5, W + 0.02, dark);
    }
    f.band(rim - 0.62, rim - 0.36, W, W + 0.95, trim);
    f.band(rim - 0.36, rim, W, W + 1.2, buff);
  };

  const long = kit.fronts.filter((f) => (f.faces(315, 20) && f.span > 30) || (f.faces(45, 20) && f.span > 45) || (f.faces(139, 20) && f.span > 16 && f.a[0] > 10));
  kit.square(long, 0.1);
  for (const f of kit.fronts) {
    if (long.includes(f)) street(f, Math.round(f.span / 4.7), f.faces(315, 20));
    else {
      f.wall(-1.2, rim, 0.1, buff);
      for (const cut of cuts.slice(1)) f.band(cut - 0.03, cut + 0.03, 0.1, 0.13, shade);
    }
    if (long.includes(f)) f.close(W, -1.2, rim, buff);
    f.parapet(long.includes(f) ? W : 0.1, kit.top, rim, 0.3, buff, tarred);
  }
}

export const bryant539Design: Record<string, Design> = { "b-539-bryant-st": { floors: 4, build: factory } };
