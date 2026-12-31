import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { brick, column, levels, metal, stone, tarred, teeth } from "./oldPaint";

/**
 * 98 Battery Street at Pine. A photograph in the city's case file
 * 2016-004046IMP shows both fronts: buff brick, four bays on Battery and six
 * on Pine, wide windows of four lights under four short ones, a row of small
 * windows in the attic with patterned brick between, a deep cornice with
 * dentils, shops under a moulded belt and the office door in the last bay on
 * Battery. Guesses: the shades; the storey heights, stretched to the surveyed
 * height; the shop fittings, as tenants change; and the two walls towards the
 * neighbours, left blank.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2016-004046IMP.pdf
 */
const W = 0.4, FLOORS = [0, 6.9, 12.6, 18.3, 24, 27.77];

function battery(kit: Kit) {
  const buff = brick(0xa98a60), pale = brick(0xb79a70), dark = brick(0x8a6440), trim = stone(0xb39a72), crown = stone(0xbfa981);
  const sash = metal(0x9b9a92), black = metal(0x2b2b2a), canvas = metal(0xcbb68c), lamp = metal(0x4a4438);
  const z = levels(kit, FLOORS), rim = kit.deck + 0.55, base = z(FLOORS[1]), attic = z(FLOORS[4]);
  const streets = kit.fronts.filter((f) => (f.faces(261, 20) || f.faces(351, 20)) && f.span > 20);
  const [first] = streets;

  /** A window of four lights, the upper ones two fifths of its height. */
  const pane = (f: Front, u: number, w: number, lo: number, hi: number, back: number, shop = false) => {
    if (kit.bare) return;
    const bar = lo + (hi - lo) * (shop ? 0.72 : 0.6), frame = shop ? black : sash;
    f.glaze({ u, w, lo, hi: bar, back, sash: { cols: 4, rows: 1, shop, white: !shop } });
    f.glaze({ u, w, lo: bar, hi, back, sash: { cols: 4, rows: 1, shop, white: !shop } });
    f.block(u, u + w, bar - 0.06, bar + 0.06, back, back + 0.07, frame);
    for (let k = 1; k < 4; k++) f.block(u + (k * w) / 4 - 0.045, u + (k * w) / 4 + 0.045, lo, hi, back, back + 0.09, frame);
  };

  for (const f of kit.fronts) {
    if (!streets.includes(f)) {
      f.wall(-1.2, rim, W, buff);
      f.parapet(W, kit.top, rim, 0.4, buff, tarred);
      continue;
    }
    const n = f === first ? 4 : 6, side = 0.9, bay = (f.span - 2 * side) / n, w = bay - 1.65;
    const at = (k: number) => side + (k + 0.5) * bay - w / 2;
    const row = (lo: number, hi: number): Hole[] => Array.from({ length: n }, (_, k) => ({ u: at(k), w, lo, hi, back: 0.08 }));
    for (const i of [1, 2, 3]) {
      const from = z(FLOORS[i]), to = z(FLOORS[i + 1]), lo = from + (i > 1 ? 1.35 : 0.75), hi = to - 0.55;
      f.wall(from, to, W, buff, row(lo, hi));
      for (let k = 0; k < n; k++) {
        const u = at(k), [a, b, c, d] = [u - 0.24, u + w + 0.24, lo - (i > 1 ? 0.24 : 0.2), hi + 0.24];
        pane(f, u, w, lo, hi, 0.08);
        // Two steps of moulded brick frame it, and a panel fills the wall below.
        f.block(a, u, c, d, W, W + 0.09, trim); f.block(u + w, b, c, d, W, W + 0.09, trim);
        f.block(u, u + w, hi, d, W, W + 0.09, trim); f.block(u, u + w, c, lo, W, W + 0.17, trim);
        if (i > 1) f.block(u, u + w, from - 0.1, lo - 0.45, W, W + 0.05, pale);
      }
      // A dark line of headers up each side of every pier.
      for (let k = 1; k < n; k++) for (const s of [-0.42, 0.36]) f.block(side + k * bay + s, side + k * bay + s + 0.06, from, to, W, W + 0.03, dark);
    }

    // The attic: four small windows to a bay, patterned brick between them.
    const count = n * 4, step = (f.span - 2 * side - 0.7) / count, lo = attic + 0.75, hi = attic + 2.85, small = step * 0.5;
    const spot = (k: number) => side + 0.35 + (k + 0.5) * step - small / 2;
    f.wall(attic, rim, W, buff, Array.from({ length: count }, (_, k) => ({ u: spot(k), w: small, lo, hi, back: 0.12, sash: { cols: 1, rows: 1 } })));
    f.band(attic + 0.28, attic + 0.5, W, W + 0.24, trim);
    f.band(attic + 0.5, attic + 0.6, W, W + 0.34, crown);
    for (let k = 1; k < count; k++) f.carved(spot(k) - (step - small) + 0.1, spot(k) - 0.1, lo, hi, W + 0.02, 0x9c7646, 0.45);
    f.band(hi + 0.25, hi + 0.4, W, W + 0.12, trim);
    // The cornice.
    const c = rim - 1.5, [p, q] = f.ends(W + 0.2);
    f.band(c, c + 0.28, W, W + 0.24, trim);
    teeth(f, p, q, 0.42, 0.2, c + 0.28, c + 0.56, W, W + 0.42, crown);
    f.band(c + 0.28, c + 0.56, W, W + 0.2, dark);
    f.band(c + 0.56, c + 0.76, W, W + 0.78, crown);
    f.band(c + 0.76, c + 0.96, W, W + 0.98, crown);
    f.parapet(W, kit.top, rim, 0.4, buff, crown);

    // Shops under a moulded belt; from the corner on Battery the last bay is the door.
    const head = z(5.15), office = f === first ? n - 1 : -1;
    f.wall(-1.2, base, W + 0.1, buff, Array.from({ length: n }, (_, k): Hole => k === office
      ? { u: at(k) + 0.3, w: w - 0.6, lo: 0, hi: head - 0.1, back: 0.02, fill: black }
      : { u: at(k), w, lo: 0.55, hi: head, back: 0.06 }));
    f.band(-1.2, 0.4, W + 0.1, W + 0.2, trim);
    f.band(base - 0.75, base - 0.6, W + 0.1, W + 0.2, trim);
    f.band(base - 0.36, base - 0.12, W + 0.1, W + 0.32, trim);
    f.band(base - 0.12, base + 0.1, W, W + 0.5, crown);
    const [l, r] = f.ends(W + 0.32);
    teeth(f, l, r, 0.5, 0.3, base - 0.58, base - 0.38, W + 0.1, W + 0.24, dark);
    for (let k = 0; k < n; k++) {
      const u = at(k);
      if (k === office) {
        const [a, b] = [u + 0.3, u + w - 0.3];
        for (const e of [a - 0.35, b]) f.block(e, e + 0.35, 0.4, head + 0.25, W + 0.1, W + 0.24, crown);
        f.block(a, b, head - 0.1, head + 0.25, W + 0.1, W + 0.24, crown);
        f.awning(a + 0.05, b - 0.05, head - 0.3, head - 1.35, 0.1, 1.5, canvas);
        if (!kit.bare) f.glaze({ u: a + 0.4, w: b - a - 0.8, lo: 0.1, hi: 2.9, back: 0.05, sash: { cols: 4, rows: 1, shop: true } });
      } else pane(f, u, w, 0.55, head, 0.06, true);
    }
    // Lamps on the piers.
    for (let k = 0; k <= n; k++) {
      const u = k === 0 ? side / 2 + 0.35 : k === n ? f.span - side / 2 - 0.35 : side + k * bay;
      column(f, u, 0.13, head - 0.75, head - 0.2, W + 0.1, lamp, 0.2);
      f.block(u - 0.06, u + 0.06, head - 0.95, head - 0.75, W + 0.1, W + 0.2, lamp);
    }
  }
}

export const batteryDesign: Record<string, Design> = { "b-98-battery-st": { floors: 5, build: battery } };
