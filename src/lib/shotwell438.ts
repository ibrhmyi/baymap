import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { brick, levels, letters, metal, stone, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter, steel } from "./workshop";

/**
 * 438 Shotwell Street, one of the four buildings of the Old Homestead Bakery,
 * 1918: a single tall storey of brick on heavy timber. The city's Showplace
 * Square survey (case 2010.0485U) describes and shows it: a roll-up door in a
 * middle bay of newer brick, with the number over it; steel windows under
 * transoms on both sides, one of them over a red door behind an iron gate; a
 * moulded brick cornice, and a parapet with a raised middle. Guesses: the
 * shades, the measures, and the sides and back. Heights are drawn in proportion
 * to the map's building, which is taller than the real one.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14;

function bakery(kit: Kit) {
  const red = brick(0x8f4a3e), newer = brick(0x9c5546), deep = brick(0x7f4136), sill = stone(0x8b5a4e), sash = metal(0x2b2d2e), steelGrey = metal(0x8d9092), groove = metal(0x6d7072), door = metal(0x8c2028), black = metal(0x1b1c1d), white = metal(0xdad8d2);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05;

  const street = (f: Front) => {
    const x = (n: number) => n * f.span, lo = z(1.45), hi = z(5.6), rail = 0.6;
    const windows: Hole[] = [[0.06, 0.112], [0.62, 0.125], [0.775, 0.16]].map(([u, w]) => ({ u: x(u), w: x(w), lo, hi, back: 0.03 }));
    const gate: Hole = { u: x(0.205), w: x(0.095), lo: 0.02, hi, back: 0.03 }, dock: Hole = { u: x(0.35), w: x(0.225), lo: 0.02, hi: z(4.05), back: 0.03 };
    f.wall(-1.2, z(4.05), W, red, [...windows.map((h) => ({ ...h, hi: z(4.05) })), { ...gate, hi: z(4.05) }, dock]);
    f.wall(z(4.05), rim, W, red, [...windows, gate].map((h) => ({ ...h, lo: z(4.05) })));
    for (const h of windows) {
      steel(f, { ...h, hi: lo + (hi - lo) * rail - 0.06 }, sash, { cols: 4, rows: 3 });
      steel(f, { ...h, lo: lo + (hi - lo) * rail + 0.06 }, sash, { cols: 4, rows: 2 });
      f.rect(h.u, h.u + h.w, lo + (hi - lo) * rail - 0.06, lo + (hi - lo) * rail + 0.06, 0.08, sash);
      f.block(h.u - 0.1, h.u + h.w + 0.1, lo - 0.2, lo, W, W + 0.1, sill);
    }
    steel(f, { ...gate, lo: lo + (hi - lo) * rail }, sash, { cols: 4, rows: 2 });
    f.rect(gate.u, gate.u + gate.w, 2.7, lo + (hi - lo) * rail, 0.03, black);
    f.rect(gate.u, gate.u + gate.w, 0.02, 2.7, 0.03, black);
    f.rect(gate.u + gate.w * 0.42, gate.u + gate.w - 0.1, 0.05, 2.4, 0.05, door);
    for (let u = gate.u + 0.06; u < gate.u + gate.w; u += 0.16) f.block(u, u + 0.03, 0.05, 2.7, 0.1, 0.13, black);
    shutter(f, dock, steelGrey, groove);
    // The middle bay stands a little forward in its newer brick.
    const a = x(0.318), b = x(0.607), top = rim + 0.45;
    for (const [p, q, l, h] of [[a, dock.u, -1.2, rim - 0.6], [dock.u + dock.w, b, -1.2, rim - 0.6], [dock.u, dock.u + dock.w, dock.hi, rim - 0.6]]) f.block(p, q, l, h, W, W + 0.12, newer);
    for (const u of [dock.u, dock.u + dock.w - 0.1]) f.block(u, u + 0.1, 0.02, dock.hi, 0.03, W + 0.14, black);
    f.block(dock.u, dock.u + dock.w, dock.hi - 0.12, dock.hi, 0.03, W + 0.14, black);
    const m = (a + b) / 2;
    letters(f, "438", m - 0.42, dock.hi + 0.22, 0.42, W + 0.14, white);
    f.block(m - 0.2, m + 0.2, dock.hi + 1.05, dock.hi + 1.35, W + 0.12, W + 0.4, black);
    // Cornice courses, broken at the middle bay, and the stepped parapet.
    for (const [p, q] of [[0, a], [b, f.span]]) {
      f.block(p, q, rim - 1.15, rim - 1, W, W + 0.1, deep);
      f.block(p, q, rim - 0.6, rim - 0.45, W, W + 0.14, deep);
      f.block(p, q, rim - 0.45, rim - 0.3, W, W + 0.22, red);
    }
    for (const [l, h, out] of [[rim - 0.6, rim - 0.45, 0.2], [rim - 0.45, rim - 0.3, 0.28]]) f.block(a, b, l, h, W, W + out, deep);
    f.gable([[0, rim + 0.1], [a, rim + 0.1], [a, top], [a + 0.55, top], [a + 0.55, top + 0.35], [b - 0.55, top + 0.35], [b - 0.55, top], [b, top], [b, rim + 0.1], [f.span, rim + 0.1]], rim, W, 0.35, red, tarred);
  };

  const front = kit.fronts.find((f) => f.faces(86, 25));
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, deep, undefined, 0.55);
  }
}

export const shotwell438: Record<string, Design> = { "b-438-shotwell-st": { floors: 2, build: bakery } };
