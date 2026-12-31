import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { boss, brick, levels, metal, stone, tarred, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";
import { steel } from "./workshop";

/**
 * 398 Kansas Street at 17th, built for General Electric in 1912: two storeys of
 * brick on heavy timber. The city's Showplace Square survey (case 2010.0485U)
 * describes and shows it: brick piers between bays of steel windows under low
 * arches; on Kansas Street a tall arched opening through both floors with a
 * sheet-metal sculpture in it; on 17th another at the west end and five bays of
 * windows; the ends of the tie rods in rows; a corbelled brick cornice.
 * Guesses: the shades, the measures, the folds of the sculpture, and the other
 * two sides.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14, P = 0.36;

function electric(kit: Kit) {
  const red = brick(0x8b4d3a), deep = brick(0x7a4333), sill = stone(0x9b9184), sash = metal(0xb4b8ae), tie = metal(0xcfccc2), silver = metal(0xb3b8ba), grey = metal(0x868c8f), dark = metal(0x1d1f20);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05;

  /** Bays from the left; the tall opening stands in the one named. */
  const street = (f: Front, bays: number[], tall: number, shut: boolean) => {
    const total = bays.reduce((a, b) => a + b, 0), pier = 0.9, edges = [0];
    for (const b of bays) edges.push(edges[edges.length - 1] + (b / total) * f.span);
    const low: Hole[] = [], high: Hole[] = [], gate: Hole = { u: 0, w: 0, lo: 0.02, hi: z(6.9), arch: 0.7, back: 0.02 };
    bays.forEach((_, k) => {
      const a = edges[k] + pier / 2 + 0.25, w = edges[k + 1] - edges[k] - pier - 0.5;
      if (k === tall) { gate.u = a - 0.1; gate.w = w + 0.2; return; }
      low.push({ u: a, w, lo: z(0.95), hi: z(3.45), arch: 0.45, back: 0.03 });
      high.push({ u: a, w, lo: z(4.55), hi: z(6.85), arch: 0.5, back: 0.03 });
    });
    // The tall arch runs through both floors, so the wall is laid in one piece.
    f.wall(-1.2, z(4), W, red, [...low, { ...gate, hi: z(4), arch: 0 }]);
    f.wall(z(4), rim, W, red, [...high, { ...gate, lo: z(4) }]);
    for (const h of [...low, ...high]) {
      steel(f, h, sash, { cols: 9, rows: 5, bars: [1 / 3, 2 / 3], rails: [0.5] });
      f.block(h.u - 0.12, h.u + h.w + 0.12, h.lo - 0.16, h.lo, W, W + 0.12, sill);
      ring(f, h, 0.32, deep);
    }
    ring(f, gate, 0.36, deep);
    f.rect(gate.u, gate.u + gate.w, 0.02, gate.hi - gate.arch!, 0.02, dark);
    f.glaze({ ...gate, lo: gate.hi - gate.arch!, fill: dark });
    if (shut) {
      // Folded sheets of steel, and the gate before them.
      const { u, w } = gate, top = gate.hi - 0.25;
      for (const [a, b, lo, hi, out, paint] of [[0.3, 0.44, 2.4, top, 0.14, silver], [0.46, 0.66, 2.4, top + 0.1, 0.2, silver], [0.7, 0.97, 2.4, top - 0.35, 0.16, grey]] as const) f.block(u + w * a, u + w * b, lo, hi, 0.03, out, paint);
      for (let i = 0; i < 6; i++) f.block(u + 0.05, u + w * (0.56 - i * 0.05), 2.4 + i * 0.26, 2.62 + i * 0.26, 0.03, 0.24, i % 2 ? grey : silver);
    }
    for (let q = gate.u + 0.08; q < gate.u + gate.w; q += 0.24) f.block(q, q + 0.05, 0.05, 2.3, 0.05, 0.13, grey);
    for (const q of [0.15, 1.2, 2.25]) f.block(gate.u, gate.u + gate.w, q, q + 0.08, 0.05, 0.14, grey);

    edges.forEach((e, k) => f.block(k ? e - pier / 2 : 0, k < bays.length ? e + pier / 2 : f.span, -1.2, z(7.3), W, P, red));
    // Tie rods end in small plates at each floor and under the cornice.
    for (const q of [4.05, 7.12]) edges.forEach((e, k) => { for (const d of [-0.28, 0.28]) { const u = Math.min(f.span - 0.2, Math.max(0.2, e + d + (k ? 0 : 0.45) - (k < bays.length ? 0 : 0.45))); boss(f, u, z(q), 0.08, P, 0.05, tie); } });
    bays.forEach((_, k) => { if (k !== tall) for (const t of [0.25, 0.5, 0.75]) boss(f, edges[k] + (edges[k + 1] - edges[k]) * t, z(4.05), 0.08, W, 0.05, tie); });
    // Each course of the cornice stands out past the one below.
    f.band(z(7.3), z(7.42), W, P + 0.02, deep);
    teeth(f, 0.05, f.span - 0.05, 0.46, 0.22, z(7.42), z(7.6), W, P + 0.1, red);
    f.wall(z(7.42), z(7.6), W + 0.01, deep);
    f.band(z(7.6), z(7.74), W, P + 0.16, red);
    f.band(z(7.74), z(7.9), W, P + 0.24, deep);
    f.parapet(W, kit.top, rim, 0.35, red, tarred);
  };
  /** Bricks on end round the head of a low arch. */
  const ring = (f: Front, { u, w, hi, arch = 0 }: Hole, tall: number, paint: typeof red) => {
    const m = u + w / 2, at = (t: number, up: number): [number, number] => [m + t * (w / 2 + up * 0.35), hi - arch * t * t + up];
    for (let i = 0; i < 10; i++) { const s = -1 + i / 5, t = s + 0.2; f.face([at(s, 0), at(t, 0), at(t, tall), at(s, tall)], W + 0.04, paint); }
  };

  const kansas = kit.fronts.find((f) => f.faces(85, 25)), south = kit.fronts.find((f) => f.faces(176, 25));
  kit.square([kansas, south].filter((f) => !!f), 0.3);
  for (const f of kit.fronts) {
    if (f === kansas) street(f, [1, 1.15, 0.8], 1, true);
    else if (f === south) street(f, [1, 1, 1, 1, 1, 1], 0, false);
    else plainBack(f, kit, rim, deep);
  }
}

export const kansas398: Record<string, Design> = { "b-398-kansas-st": { floors: 2, build: electric } };
