import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { archivolt, boss, levels, metal, stone } from "./oldPaint";
import { plainBack } from "./plainBack";

/**
 * The Koret Building, 611 Mission Street: seven storeys of concrete, 1907,
 * given an Art Deco face later. The survey record in the city's case file
 * 2007.0558MTZU describes and shows it: grey stucco scored into blocks, two
 * wide bays of steel casements under transoms, piers with vertical speed lines,
 * and a frieze with a mural cut into the plaster in the Mayan Deco style, a fan
 * and curls between wavy lines. Guesses: the shades, the measures, how the
 * mural runs in detail, and the sides and back. No sign is drawn on the awning.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2007.0558MTZU.pdf
 */
const W = 0.16, P = 0.36;

function koret(kit: Kit) {
  const grey = stone(0x99908a), pier = stone(0xa0978f), cut = metal(0x4e4844), frame = metal(0x2d3133), black = metal(0x1b1c1e), silver = metal(0x9da0a0), side = stone(0x8f8983), coping = metal(0x7d7670);
  // Seven storeys on a map that counts six: the two lowest share one.
  const marks = [0, 7, 10.3, 13.6, 16.9, 20.2, 25.63], z = levels(kit, marks), rim = kit.deck + 0.05;
  const floors = [3.6, 7, 10.3, 13.6, 16.9, 20.2];

  const street = (f: Front) => {
    const s = f.span, bays = [[0.095, 0.44], [0.56, 0.905]].map(([a, b]) => ({ u: a * s, w: (b - a) * s }));
    const shops = bays.map((b) => ({ ...b, lo: 0.02, hi: z(3.15), back: 0.03 }));
    f.wall(-1.2, z(3.6), W, grey, shops);
    shops.forEach((h, i) => {
      f.glaze({ ...h, lo: 0.4, sash: { cols: 4, rows: 1, shop: true } });
      f.rect(h.u, h.u + h.w, 0.02, 0.4, h.back, black);
      const door = h.u + h.w * (i ? 0.36 : 0.06);
      f.rect(door, door + 1.1, 0.02, 0.4, h.back + 0.02, silver);
      for (const u of [door, door + 1.04]) f.block(u, u + 0.06, 0.02, 2.35, h.back, 0.13, silver);
      f.block(door, door + 1.1, 2.3, 2.38, h.back, 0.13, silver);
      if (i) f.block(h.u - 0.12, h.u + h.w + 0.12, 2.65, z(3.4), W, W + 0.75, black);
      else f.block(h.u, h.u + h.w, 2.7, 2.8, h.back, 0.13, silver);
    });
    floors.forEach((floor, i) => {
      const lo = z(floor + (i ? 0.75 : 0.35)), hi = z(floor + (i ? 2.95 : 3.05)), rail = lo + (hi - lo) * 0.6, top = z(i < 5 ? floors[i + 1] : 23.5);
      f.wall(z(floor), top, W, grey, bays.map((b) => ({ ...b, lo, hi, back: 0.03 })));
      for (const { u, w } of bays) {
        f.glaze({ u, w, lo, hi: rail, back: 0.03, sash: { cols: i ? 8 : 4, rows: 1, group: i ? 2 : 0 } });
        f.glaze({ u, w, lo: rail, hi, back: 0.03, sash: { cols: 4, rows: 1 } });
        f.block(u, u + w, rail - 0.04, rail + 0.04, 0.03, 0.11, frame);
        for (let k = 1; k < 4; k++) f.block(u + (k * w) / 4 - 0.035, u + (k * w) / 4 + 0.035, lo, hi, 0.03, 0.1, frame);
        f.block(u - 0.05, u + w + 0.05, lo - 0.1, lo, W, W + 0.08, pier);
        // The plaster under the windows is scored in four.
        if (i) for (let k = 0; k <= 2; k++) f.rect(u + (k * w) / 2 - 0.012, u + (k * w) / 2 + 0.012, z(floor - 0.3), lo - 0.1, W + 0.012, cut);
      }
    });
    f.wall(z(23.5), rim + 0.35, W, grey);
    // Three piers with their speed lines, which end in rings at the top.
    const piers = [[0, bays[0].u - 0.14], [bays[0].u + bays[0].w + 0.14, bays[1].u - 0.14], [bays[1].u + bays[1].w + 0.14, s]], head = kit.top - 0.35;
    for (const [a, b] of piers) {
      f.block(a, b, -1.2, z(23.5), W, P, pier);
      f.block(a, b, z(23.5), rim + 0.35, W, P, pier);
      const m = (a + b) / 2;
      for (const d of [-0.21, 0, 0.21]) {
        f.rect(m + d - 0.028, m + d + 0.028, z(3.9), head - 0.2 - Math.abs(d) * 1.6, P + 0.012, cut);
        for (let k = 0; k < 2; k++) archivolt(f, m + d, head - 0.62 - k * 0.55 - Math.abs(d) * 1.6, 0.055, 0.085, P, 0.02, cut, Math.PI, 8);
      }
      for (const floor of floors) f.rect(a, b, z(floor) - 0.012, z(floor) + 0.012, P + 0.008, cut);
    }
    // The mural over each bay.
    const foot = z(23.5) + 0.12, crown = kit.top + 0.12, v = W + 0.012, tall = crown - foot;
    for (const { u, w } of bays) {
      const m = u + w / 2, line = (a: number, b: number, lo: number, hi: number) => f.rect(a, b, lo, hi, v, cut);
      line(u, u + 0.045, foot, crown); line(u + w - 0.045, u + w, foot, crown); line(u, u + w, foot - 0.045, foot);
      for (const side of [-1, 1]) {
        [1.95, 1.62, 1.3, 1.02].forEach((d, i) => {
          // Wavy lines: short lengths, each a little to one side of the last.
          const n = 8, top = foot + tall * (0.86 - (i % 2) * 0.12), low = foot + 0.12, step = (top - low) / n;
          for (let k = 0; k < n; k++) { const x = m + side * (d * (w / 4.4) + (i % 2 ? 0 : 0.03 * (k % 2 ? 1 : -1))); line(x - 0.022, x + 0.022, low + k * step, low + (k + 1) * step + 0.01); }
          if (i % 2 && i < 3) line(m + side * d * (w / 4.4) - (side < 0 ? 0.3 : 0), m + side * d * (w / 4.4) + (side < 0 ? 0 : 0.3), top - 0.022, top + 0.022);
        });
        for (const [d, h, r] of [[0.36, 0.42, 0.15], [0.24, 0.16, 0.11], [0.62, 0.62, 0.13], [0.86, 0.88, 0.1]]) archivolt(f, m + side * d, foot + tall * h, r - 0.04, r, W, 0.02, cut, Math.PI, 8);
      }
      // The fan hangs from the top edge.
      for (const r of [0.44, 0.62, 0.8]) for (let k = 0; k < 8; k++) {
        const at = (t: number): [number, number] => [m + Math.sin(t) * r, crown - 0.1 - Math.cos(t) * r * 0.72], [s0, s1] = [k, k + 1].map((q) => -1.35 + (2.7 * q) / 8), [p, q] = [at(s0), at(s1)];
        f.bar(p[0], p[1], q[0], q[1], 0.045, W, v + 0.01, cut);
      }
      for (const t of [-0.8, -0.4, 0, 0.4, 0.8]) f.face([[m + Math.sin(t) * 0.12 - 0.02, crown - 0.1 - Math.cos(t) * 0.1], [m + Math.sin(t) * 0.42 - 0.02, crown - 0.1 - Math.cos(t) * 0.3], [m + Math.sin(t) * 0.42 + 0.02, crown - 0.1 - Math.cos(t) * 0.3], [m + Math.sin(t) * 0.12 + 0.02, crown - 0.1 - Math.cos(t) * 0.1]], v, cut);
      boss(f, m, foot + tall * 0.24, 0.09, W, 0.03, cut);
    }
    f.parapet(W, kit.top, rim + 0.35, 0.4, grey, coping);
  };

  const front = kit.fronts.find((f) => f.faces(315, 25) && f.span > 8);
  if (front) kit.square([front], 0.3);
  for (const f of kit.fronts) {
    if (f === front) street(f);
    else plainBack(f, kit, rim, side, f.faces(135, 25) ? { z, rows: floors.map((m) => [m + 0.8, m + 2.9]), bay: 3 } : undefined);
  }
}

export const koret611: Record<string, Design> = { "b-611-mission-st": { floors: 6, build: koret } };
