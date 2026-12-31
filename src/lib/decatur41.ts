import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { balcony, levels, metal, roll, stone } from "./oldPaint";
import { plainBack } from "./plainBack";
import { spaced, steel } from "./workshop";

/**
 * 41 Decatur Street, built for the National Carbon Coke Company in 1918: two
 * tall storeys of concrete between two alleys. The city's Showplace Square
 * survey (case 2010.0485U) describes the front and shows both ends: four bays
 * between shallow piers, each with one big window of many panes over a stout
 * sill, and a plain gutter for a cornice. On Decatur Street a four-pane window
 * and a metal door in the first bay, panelled double doors in the second,
 * windows in the last two, and an iron balcony at the far end; on Kate Street
 * two windows and a pair of glazed doors under rolled shutters, and a blank bay
 * by the corner. Guesses: the shades, the measures, and the two walls between.
 * The map counts three floors, so heights are in proportion, and the roof, a
 * low gable, is drawn flat. The flagpoles are left off.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14;

function lofts(kit: Kit) {
  const white = stone(0xcac5ba), pier = stone(0xd2cdc3), side = stone(0xb5b0a6), ledge = stone(0x8d877d), sash = metal(0xc3c7c4), wood = metal(0x6a6157), panel = metal(0x574f47), door = metal(0xa9a69c), gutter = metal(0x9c9587), iron = metal(0x5d6365), drum = metal(0x8f9189);
  const z = levels(kit, [0, 3.75, 7.5, 11.24]), rim = kit.deck + 0.05, y = (n: number) => z(n * (kit.bare ? kit.top : rim));
  const mid = y(0.47);

  /** The upper floor both alleys share, on piers, over whatever stands below. */
  const face = (f: Front, low: Hole[], from: number, to: number) => {
    const bay = (to - from) / 4, high = spaced(from, to, 4, bay * 0.72, y(0.545), y(0.84));
    f.wall(-1.2, mid, W, white, low);
    f.wall(mid, rim, W, white, high);
    for (const h of high) {
      steel(f, h, sash, { cols: 6, rows: 5, bars: [1 / 3, 2 / 3], rails: [0.4, 0.8] });
      f.block(h.u - 0.15, h.u + h.w + 0.15, h.lo - 0.24, h.lo, W, W + 0.16, ledge);
    }
    for (let i = 0; i <= 4; i++) {
      const u = Math.max(0, Math.min(f.span - 0.6, from + i * bay - 0.3));
      f.block(u, u + 0.6, -1.2, y(0.9), W, W + 0.09, pier);
    }
    f.block(0, f.span, y(0.9), y(0.9) + 0.12, W, W + 0.09, pier);
    f.gable([[0, rim + 0.05], [f.span, rim + 0.05]], rim, W, 0.32, white, gutter);
    roll(f, 0, f.span, rim - 0.05, 0.17, W, gutter);
    return high;
  };
  /** Two leaves with glass above and a panel below, under a transom. */
  const pair = (f: Front, h: Hole, head: number) => {
    f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, wood);
    f.glaze({ ...h, u: h.u + 0.14, w: h.w - 0.28, lo: head + 0.14, hi: h.hi - 0.12, back: 0.045, sash: { cols: 6, rows: 1 } });
    for (const s of [0, 1]) {
      const u = h.u + 0.14 + (s * h.w) / 2, w = h.w / 2 - 0.28;
      f.glaze({ u, w, lo: h.lo + 1, hi: head - 0.1, back: 0.045, sash: { cols: 3, rows: 2, shop: true } });
      f.block(u, u + w, h.lo + 0.2, h.lo + 0.8, 0.03, 0.075, panel);
    }
    f.block(h.u, h.u + h.w, head, head + 0.12, 0.03, 0.1, panel);
    f.block(h.u + h.w / 2 - 0.05, h.u + h.w / 2 + 0.05, h.lo, head, 0.03, 0.09, panel);
  };

  const decatur = (f: Front) => {
    const bay = f.span / 4, at = (i: number, t: number) => (i + t) * bay, top = y(0.4);
    const four: Hole = { u: at(0, 0.32), w: 1.25, lo: y(0.17), hi: top, back: 0.03 }, way: Hole = { u: at(0, 0.66), w: 1.35, lo: 0.02, hi: y(0.24), back: 0.03, fill: door };
    const both: Hole = { u: at(1, 0.17), w: bay * 0.66, lo: 0.2, hi: top, back: 0.03 };
    const last = [2, 3].map((i): Hole => ({ u: at(i, 0.17), w: bay * 0.66, lo: y(0.1), hi: top, back: 0.03 }));
    const high = face(f, [four, way, both, ...last], 0, f.span);
    steel(f, four, sash, { cols: 2, rows: 2, bars: [0.5], rails: [0.5] });
    f.block(four.u - 0.1, four.u + four.w + 0.1, four.lo - 0.12, four.lo, W, W + 0.1, ledge);
    pair(f, both, y(0.29));
    f.block(both.u - 0.15, both.u + both.w + 0.15, -1.2, 0.2, W, W + 0.3, ledge);
    for (const h of last) steel(f, h, sash, { cols: 6, rows: 5, bars: [1 / 3, 2 / 3] });
    // A thicker foot, cut away at the doors.
    for (const [p, q] of [[0, way.u - 0.1], [way.u + way.w + 0.1, both.u - 0.15], [both.u + both.w + 0.15, f.span]]) f.block(p, q, -1.2, y(0.085), W, W + 0.12, pier);
    const h = high[3];
    balcony(f, h.u - 0.3, h.w + 0.6, h.lo - 0.3, W + 0.1, 0.95, iron);
    for (const u of [h.u + h.w - 0.6, h.u + h.w - 0.15]) f.block(u, u + 0.045, 2.6, h.lo - 0.3, W + 0.85, W + 0.9, iron);
    for (let q = 2.8; q < h.lo - 0.4; q += 0.36) f.block(h.u + h.w - 0.56, h.u + h.w - 0.15, q, q + 0.035, W + 0.855, W + 0.895, iron);
  };

  const kate = (f: Front) => {
    const bay = f.span / 4, at = (i: number, t: number) => (i + t) * bay, top = y(0.38);
    const panes = [0, 1].map((i): Hole => ({ u: at(i, 0.17), w: bay * 0.66, lo: y(0.09), hi: top, back: 0.03 })), both: Hole = { u: at(2, 0.17), w: bay * 0.66, lo: 0.05, hi: top, back: 0.03 };
    face(f, [...panes, both], 0, f.span);
    for (const h of panes) steel(f, h, wood, { cols: 5, rows: 5, bars: [0.5] });
    pair(f, both, y(0.29));
    for (const h of [...panes, both]) {
      roll(f, h.u - 0.2, h.u + h.w + 0.2, top + 0.26, 0.32, W, drum);
      for (const u of [h.u - 0.08, h.u + h.w]) f.block(u, u + 0.08, h.lo, top, W, W + 0.06, drum);
    }
    f.block(at(3, 0.5), at(3, 0.5) + 0.5, y(0.24), y(0.24) + 0.6, W, W + 0.25, metal(0xd5d3cc));
  };

  const west = kit.fronts.find((f) => f.faces(225, 20) && f.span > 15), east = kit.fronts.find((f) => f.faces(45, 20) && f.span > 15);
  if (west) kit.square([west], 0.3);
  if (east) kit.square([east], 0.3);
  for (const f of kit.fronts) {
    if (f === west) decatur(f);
    else if (f === east) kate(f);
    else plainBack(f, kit, rim, side);
  }
}

export const decatur41: Record<string, Design> = { "b-41-decatur-st": { floors: 3, build: lofts } };
