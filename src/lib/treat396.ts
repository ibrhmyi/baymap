import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";
import { folds, shutter, steel } from "./workshop";

/**
 * 396 Treat Avenue at 17th Street, a frame factory of 1941: corrugated steel on
 * a wood frame under a sawtooth roof. The city's Showplace Square survey (case
 * 2010.0485U) lists it as 3030 17th Street, and describes and shows it: six bays
 * on Treat Avenue, each under a tooth that climbs to the north and drops; paired
 * windows in the first two, double-height truck doors in the third and the
 * fifth; a cut corner with the only door for people, between windows of small
 * panes; and on 17th Street a truck door on the left and three paired windows
 * above. The iron is rusty brown at the south and grey at the north, over a
 * pale painted foot. The photograph is of 2007. Guesses: the shades, the
 * measures, the back, and how far the teeth run into the roof, which is drawn flat
 * behind them; the dust collector that stood on the roof and the old signs are left off.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14, RISE = 1.75;

function sawtooth(kit: Kit) {
  const rust = metal(0x7d6047), rustFold = metal(0x694f3a), iron = metal(0x8b8d8b), ironFold = metal(0x757876), foot = stone(0xa9adac), wood = metal(0xc3b48f), door = metal(0x5e5548), dark = metal(0x232426), shut = metal(0x6f7371), roofing = metal(0x82847f), glass = metal(0x9fb0b6);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05, base = z(3.4);

  /** Iron over a painted foot, its colour changing part way along. */
  const skin = (f: Front, holes: Hole[], turn = f.span) => {
    const [a, b] = f.ends(W);
    f.wall(-1.2, base, W, foot, holes.map((h) => ({ ...h, hi: Math.min(h.hi, base) })).filter((h) => h.lo < base));
    const up = holes.map((h) => ({ ...h, lo: Math.max(h.lo, base) })).filter((h) => h.hi > base);
    f.wall(base, rim, W, rust, up.filter((h) => h.u < turn), a, turn < f.span ? turn : b);
    if (turn < f.span) f.wall(base, rim, W, iron, up.filter((h) => h.u > turn), turn, b);
    folds(f, 0, turn, base, rim, W + 0.012, 0.42, rustFold, up);
    if (turn < f.span) folds(f, turn, f.span, base, rim, W + 0.012, 0.42, ironFold, up);
    f.block(0, f.span, base - 0.06, base + 0.06, W, W + 0.05, foot);
  };
  const pair = (f: Front, h: Hole) => {
    const m = h.u + h.w / 2;
    for (const u of [h.u, m]) steel(f, { ...h, u, w: h.w / 2 }, wood, { cols: 1, rows: 1 });
    f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.12, h.lo, W, W + 0.08, wood);
  };

  const treat = (f: Front) => {
    const bay = f.span / 6, windows = [0.62, 1.55].map((k): Hole => ({ u: k * bay - 1.3, w: 2.6, lo: z(4.3), hi: z(5.75), back: 0.03 }));
    const gates = [2, 4].map((k): Hole => ({ u: k * bay + (k === 2 ? 1.6 : 1.1), w: k === 2 ? bay - 1.8 : 3, lo: 0.02, hi: z(4.7), back: 0.03 }));
    skin(f, [...windows, ...gates], 3 * bay);
    for (const h of windows) pair(f, h);
    for (const h of gates) { shutter(f, h, shut, dark); f.block(h.u - 0.12, h.u + h.w + 0.12, h.hi, h.hi + 0.18, W, W + 0.1, dark); }
    // The teeth: each climbs from left to right, then drops.
    const line: [number, number][] = [];
    for (let k = 0; k < 6; k++) line.push([k * bay, rim + 0.1], [(k + 1) * bay, rim + RISE]);
    f.gable([...line, [f.span, rim + 0.1]], rim, W, 0.3, rust, tarred);
    for (let k = 3; k < 6; k++) f.face([[k * bay, rim], [(k + 1) * bay, rim], [(k + 1) * bay, rim + RISE - 0.02], [k * bay, rim + 0.08]], W + 0.015, iron);
    if (kit.bare) return;
    // Behind them the slopes run back a little way, short of the marks and the plant.
    for (let k = 0; k < 6; k++) {
      const a = k * bay, b = a + bay, back = -2.6, c = k < 5 ? b : b + back * 0.29;
      const at = (u: number) => rim + 0.06 + ((RISE - 0.12) * (u - a)) / bay, behind: [number, number] = [-f.n[0], -f.n[1]];
      f.quad([[a, back, at(a)], [c, back, at(c)], [b, -0.2, at(b)], [a, -0.2, at(a)]], roofing, 7, [[a, back], [c, back], [b, 0], [a, 0]]);
      f.quad([[b, -0.2, kit.deck], [c, back, kit.deck], [c, back, at(c)], [b, -0.2, at(b)]], glass, kit.heading(f.dir), [[0, 0], [1, 0], [1, 1], [0, 1]]);
      f.quad([[a, back, kit.deck], [c, back, kit.deck], [c, back, at(c)], [a, back, at(a)]], iron, kit.heading(behind), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  };
  const corner = (f: Front) => {
    const m = f.span / 2, sides = [-1, 1].map((s): Hole => ({ u: m + s * 1.95 - 0.85, w: 1.7, lo: 1.1, hi: 2.75, back: 0.03 })), way: Hole = { u: m - 0.55, w: 1.1, lo: 0.02, hi: 2.5, back: 0.03 };
    skin(f, [...sides, way]);
    for (const h of sides) steel(f, h, wood, { cols: 4, rows: 4 });
    f.rect(way.u, way.u + way.w, 0.02, way.hi, 0.03, door);
    f.parapet(W, kit.top, rim, 0.3, rust, tarred);
  };
  const seventeenth = (f: Front) => {
    const bay = f.span / 6, gate: Hole = { u: 0.5, w: 3, lo: 0.02, hi: z(4.7), back: 0.03 }, windows = [2, 3, 4].map((k): Hole => ({ u: (k + 0.5) * bay - 1.2, w: 2.4, lo: z(4.3), hi: z(5.75), back: 0.03 }));
    skin(f, [gate, ...windows]);
    shutter(f, gate, shut, dark);
    for (const h of windows) pair(f, h);
    f.parapet(W, kit.top, rim, 0.3, rust, tarred);
  };

  const east = kit.fronts.find((f) => f.faces(101, 18)), cut = kit.fronts.find((f) => f.faces(150, 15)), south = kit.fronts.find((f) => f.faces(176, 11));
  kit.square([east, cut, south].filter((f) => !!f), 0.3);
  for (const f of kit.fronts) {
    if (f === east) treat(f);
    else if (f === cut) corner(f);
    else if (f === south) seventeenth(f);
    else {
      const v = Math.max(0.3, f.proud + 0.1);
      f.wall(-1.2, rim, v, iron);
      folds(f, 0, f.span, 0, rim, v + 0.012, 0.42, ironFold);
      f.parapet(v, kit.top, rim, 0.3, iron, tarred);
      f.close(v, -1.2, rim, iron);
    }
  }
}

export const treat396: Record<string, Design> = { "b-396-treat-ave": { floors: 2, build: sawtooth } };
