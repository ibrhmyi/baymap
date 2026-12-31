import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { spaced, steel } from "./workshop";

/**
 * 2445 16th Street at Florida, built for W. E. W. Bennett in 1924: one storey of
 * concrete under two gabled roofs side by side. The city's Showplace Square
 * survey (case 2010.0485U) describes and shows it: six bays on 16th Street with
 * garages in the second and fourth, a door cut into the fifth and small panes in
 * the sixth, under a parapet that follows both gables; seven bays on Florida
 * Street, the first filled in, panelled doors under a transom in the second, a
 * loading door in the sixth and tall steel windows in the rest; white over blue
 * grey, with a red line between them. Guesses: the shades, the measures and the
 * other two sides. The painted signs are left off, and heights are in proportion
 * to the map's building, which is taller than the real one.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14;

function garage(kit: Kit) {
  const white = stone(0xd6d6d2), blue = stone(0x8b949b), red = metal(0xa3543f), sash = metal(0x9aa19f), wood = metal(0x8f969a), panel = metal(0x7e868b), dark = metal(0x232527), trim = stone(0xc3c4c1), filled = stone(0xcbcbc8), glassDoor = metal(0x6f777b);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05, line = z(3.35);

  /** White above and blue-grey below, whatever is cut through both. */
  const skin = (f: Front, holes: Hole[]) => {
    f.wall(-1.2, line, W, blue, holes.filter((h) => h.lo < line).map((h) => ({ ...h, hi: Math.min(h.hi, line) })));
    f.wall(line, rim, W, white, holes.filter((h) => h.hi > line).map((h) => ({ ...h, lo: Math.max(h.lo, line) })));
  };
  const sill = (f: Front, h: Hole) => f.block(h.u - 0.1, h.u + h.w + 0.1, h.lo - 0.18, h.lo, W, W + 0.12, trim);

  const sixteenth = (f: Front) => {
    const pitch = f.span / 6, bays = spaced(0, f.span, 6, pitch - 1.5, z(1.6), z(4.7)).map((h, k): Hole => (k === 1 || k === 3 ? { ...h, u: h.u - 0.2, w: h.w + 0.4, lo: 0.02, hi: z(4.9) } : h));
    skin(f, bays);
    bays.forEach((h, k) => {
      if (k === 1 || k === 3) {
        // Sliding doors of wood; the fourth bay stands open.
        f.rect(h.u, h.u + h.w, 0.02, h.hi, 0.03, k === 1 ? wood : dark);
        if (k === 1) for (let i = 0; i < 6; i++) for (const [lo, hi] of [[0.3, h.hi * 0.45], [h.hi * 0.5, h.hi - 0.3]]) f.rect(h.u + 0.12 + (i * h.w) / 6, h.u + ((i + 1) * h.w) / 6 - 0.12, lo, hi, 0.045, panel);
        else f.rect(h.u, h.u + 1.1, 0.02, h.hi, 0.06, wood);
        f.block(h.u, h.u + h.w, h.hi, h.hi + 0.16, W, W + 0.1, trim);
        return;
      }
      if (k < 4) { steel(f, h, sash, { cols: 6, rows: 5, bars: [1 / 3, 2 / 3], rails: [0.6] }); return sill(f, h); }
      f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, filled);
      if (k === 4) {
        f.rect(h.u + 1, h.u + 2.1, 0.02, 2.4, W + 0.02, glassDoor);
        f.block(h.u + 0.88, h.u + 2.22, 2.4, 2.52, W, W + 0.08, trim);
      } else {
        f.block(h.u + 0.2, h.u + h.w - 0.2, h.lo + 0.1, h.lo + 1.75, 0.03, 0.09, red);
        f.glaze({ u: h.u + 0.32, w: h.w - 0.64, lo: h.lo + 0.22, hi: h.lo + 1.63, back: 0.1, sash: { cols: 2, rows: 1 } });
      }
      sill(f, h);
    });
    f.block(0, f.span, z(5.35), z(5.35) + 0.12, W, W + 0.03, red);
    // The parapet: a gable over each half, and a flat end at either corner.
    const q = f.span, low = rim + 0.35, high = rim + 1.75;
    f.gable([[0, low], [q * 0.05, low], [q * 0.27, high], [q * 0.49, low], [q * 0.51, low], [q * 0.73, high], [q * 0.95, low], [q, low]], rim, W, 0.32, white, tarred);
  };
  const florida = (f: Front) => {
    const pitch = f.span / 7, bays = spaced(0, f.span, 7, pitch - 1.7, z(1.55), z(5.35)).map((h, k): Hole => (k === 1 || k === 5 ? { ...h, u: h.u - 0.15, w: h.w + 0.3, lo: k === 1 ? 0.02 : 1.05 } : h));
    skin(f, bays.slice(1));
    bays.forEach((h, k) => {
      if (!k) { for (const [p, q] of [[h.u, h.u + 0.06], [h.u + h.w - 0.06, h.u + h.w]]) f.rect(p, q, h.lo, h.hi, W + 0.012, trim); return; }
      if (k !== 1 && k !== 5) { steel(f, h, sash, { cols: 6, rows: 8, bars: [1 / 3, 2 / 3], rails: [0.375, 0.75] }); return sill(f, h); }
      const head = z(3.75);
      steel(f, { ...h, lo: head + 0.1 }, sash, { cols: 6, rows: 3, bars: [1 / 3, 2 / 3] });
      f.rect(h.u, h.u + h.w, h.lo, head + 0.1, 0.03, k === 1 ? wood : dark);
      f.block(h.u, h.u + h.w, head, head + 0.12, 0.03, 0.14, trim);
      if (k === 1) for (const s of [0, 1, 2, 3]) for (const [lo, hi] of [[0.25, 1.2], [1.35, head - 0.2]]) f.rect(h.u + 0.1 + (s * h.w) / 4, h.u + ((s + 1) * h.w) / 4 - 0.1, lo, hi, 0.045, panel);
      else f.block(h.u - 0.2, h.u + h.w + 0.2, 0.7, 1.05, W, W + 0.5, trim);
    });
    f.block(0, f.span, z(6.35), z(6.35) + 0.16, W, W + 0.1, trim);
    f.gable([[0, rim + 0.35], [f.span, rim + 0.35]], rim, W, 0.32, white, tarred);
  };

  const north = kit.fronts.find((f) => f.faces(356, 20)), west = kit.fronts.find((f) => f.faces(266, 20));
  kit.square([north, west].filter((f) => !!f), 0.3);
  for (const f of kit.fronts) {
    if (f === north) sixteenth(f);
    else if (f === west) florida(f);
    else plainBack(f, kit, rim, filled);
  }
}

export const sixteenth2445: Record<string, Design> = { "b-2445-16th-st": { floors: 2, build: garage } };
