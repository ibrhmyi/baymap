import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Sash } from "./oldFronts";
import { column, levels, metal, stone, surround, tarred, teeth } from "./oldPaint";

/** Fronts of the city's libraries: one of paper, one of everything else. */

/** Bays shared out along a front, one opening in the middle of each. */
function bays(f: Front, bay: number, w: number, lo: number, hi: number, sash: Sash, more: Partial<Hole> = {}, end = 1.2): Hole[] {
  const n = Math.floor((f.span - 2 * end) / bay), wide = n ? (f.span - 2 * end) / n : 0;
  return Array.from({ length: n }, (_, i) => ({ u: end + (i + 0.5) * wide - w / 2, w, lo, hi, back: 0.1, sash, ...more }));
}

/**
 * San Francisco Main Library, Pei Cobb Freed with Simon Martin-Vegue
 * Winkelstein Moris, completed in 1995. Known: Sierra White granite from the
 * quarry of the older Civic Center; a classical front in three parts, base,
 * order and attic, on the Civic Center side; plainer and more modern on Grove
 * and Hyde. Guessed: which parts of Larkin and Fulton the order covers, the
 * number of bays, and every size.
 */
function library(kit: Kit) {
  const W = 0.6, rim = kit.deck + 0.9, h = levels(kit, [0, 5.4, 9.4, 13.4, 17.4, 20.6, kit.top]);
  const granite = stone(0xc9c5ba), smooth = stone(0xd6d2c7), shade = stone(0xb3afa4), steel = metal(0x8d9296);
  for (const f of kit.fronts) {
    const civic = f.faces(261) || f.faces(351), small = f.span < 9;
    if (small) f.wall(-1.2, rim, W, granite);
    else if (civic) {
      const n = Math.floor((f.span - 2.4) / 6.2), wide = (f.span - 2.4) / n;
      f.wall(-1.2, h(5.4), W, granite, bays(f, 6.2, 2.5, 0.25, h(4.5), { cols: 3, rows: 4 }));
      // Joints cut across the base.
      for (const z of [1.1, 2, 2.9, 3.8]) for (let i = 0; i <= n; i++)
        f.block(i ? 1.2 + (i - 0.5) * wide + 1.5 : 0, i < n ? 1.2 + (i + 0.5) * wide - 1.5 : f.span, h(z), h(z) + 0.62, W, W + 0.09, smooth);
      f.wall(h(5.4), h(17.4), W, granite, bays(f, 6.2, 3.3, h(6.5), h(16.4), { cols: 4, rows: 12, group: 4 }, { back: -0.15 }));
      f.wall(h(17.4), rim, W, granite, bays(f, 6.2, 2.1, h(20.2), h(22.4), { cols: 2, rows: 2 }));
      for (let i = 0; i <= n; i++) {
        const u = 1.2 + i * wide;
        f.block(u - 0.62, u + 0.62, h(5.9), h(17), W, W + 0.42, smooth);
        f.block(u - 0.8, u + 0.8, h(5.4) + 0.3, h(5.9), W, W + 0.58, smooth);
        f.block(u - 0.8, u + 0.8, h(17), h(17.4), W, W + 0.58, smooth);
        f.block(u - 0.4, u + 0.4, h(19.7), h(22.8), W, W + 0.16, smooth);
      }
      // Steel spandrels where the floors cross the tall windows.
      for (let i = 0; i < n; i++) for (const z of [9.4, 13.4])
        f.block(1.2 + (i + 0.5) * wide - 1.65, 1.2 + (i + 0.5) * wide + 1.65, h(z) - 0.45, h(z) + 0.35, -0.15, 0.12, steel);
    } else {
      f.wall(-1.2, h(5.4), W, granite, bays(f, 7.4, 5.6, 0.3, h(4.4), { cols: 5, rows: 2, shop: true }));
      for (const [lo, hi] of [[5.4, 9.4], [9.4, 13.4], [13.4, 17.4]])
        f.wall(h(lo), h(hi), W, granite, bays(f, 7.4, 5.6, h(lo + 0.95), h(hi - 0.45), { cols: 6, rows: 2, group: 2 }, { back: 0 }));
      f.wall(h(17.4), rim, W, granite, bays(f, 7.4, 5.6, h(19.9), h(22.4), { cols: 6, rows: 1, group: 2 }));
    }
    const out = civic ? 0.85 : 0.4;
    f.band(h(5.4), h(5.4) + 0.3, W, W + out * 0.8, smooth);
    f.band(h(17.4), h(17.4) + 0.75, W, W + 0.3, smooth);
    if (civic && !small) teeth(f, 0, f.span, 0.95, 0.4, h(17.4) + 0.75, h(17.4) + 1.1, W, W + 0.62, shade);
    f.band(h(17.4) + 1.1, h(17.4) + 1.5, W, W + out + 0.25, smooth);
    f.band(kit.top - 0.35, kit.top + 0.05, W, W + 0.35, smooth);
    f.parapet(W, kit.top, rim, 0.5, granite, tarred);
  }
}

/**
 * The Internet Archive, built as the Fourth Church of Christ, Scientist: Carl
 * Werner, 1923. Known: a white classical front with a prominent portico of
 * Corinthian columns on Funston, chosen because it looked like the Archive's
 * own badge, a Greek temple. The two wings of the portico are in the survey.
 * Guessed: eight columns, the low gable over them, the steps, the windows.
 */
function archive(kit: Kit) {
  const W = 0.45, rim = kit.deck + 0.8, h = levels(kit, [0, 3.2, 7.4, 11.2, kit.top]);
  const white = stone(0xe2ddd0), trim = stone(0xeeeae0), base = stone(0xc4beb0), dark = metal(0x39403c);
  const west = kit.fronts.filter((f) => f.faces(267) && f.span > 5);
  const wide = west.reduce((a, b) => (b.span > a.span ? b : a), west[0]);
  for (const f of kit.fronts) {
    const blank = f.span < 5 || f === wide;
    f.wall(-1.2, h(3.2), W, base, blank || west.includes(f) ? [] : bays(f, 4.4, 1.7, h(1.1), h(2.5), { cols: 2, rows: 1 }));
    const tall = blank ? [] : bays(f, 4.4, 1.9, h(4.6), h(10.2), { cols: 3, rows: 6 }, { arch: 0.95 });
    f.wall(h(3.2), h(11.2), W, white, tall);
    for (const { u, w, lo } of tall) f.block(u - 0.2, u + w + 0.2, lo - 0.24, lo, W, W + 0.2, trim);
    f.wall(h(11.2), rim, W, white);
    f.band(h(3.2), h(3.2) + 0.28, W, W + 0.16, trim);
    f.band(h(11.2), h(11.2) + 0.45, W, W + 0.12, trim);
    f.band(h(12.7), h(12.7) + 0.42, W, W + 0.5, trim);
    f.parapet(W, kit.top, rim, 0.4, white, tarred);
  }
  // The portico stands before every wall that comes forward to Funston.
  if (!wide) return;
  const f = wide;
  const to = (x: number, y: number) => {
    const [dx, dy] = [x - f.a[0], y - f.a[1]];
    return [dx * f.dir[0] + dy * f.dir[1], dx * f.n[0] + dy * f.n[1]];
  };
  const walls = west.map((w) => {
    const [u, v] = to(...w.a), [end] = to(w.a[0] + w.dir[0] * w.span, w.a[1] + w.dir[1] * w.span);
    return { u, end, v };
  });
  const v = Math.max(...walls.map((w) => w.v)), near = walls.filter((w) => w.v > v - 1.8);
  const [u0, u1] = [Math.min(...near.map((w) => w.u)) - 0.3, Math.max(...near.map((w) => w.end)) + 0.3];
  const floor = 1.7, front = v + W + 1.7, beam = h(10.6), frieze = h(12.2), n = 8, r = 0.52;
  kit.solid(f, [u0, u1], [v - 1, front + 0.25], -1.2, floor, base, trim);
  for (let i = 0; i < 6; i++) kit.solid(f, [u0 + 3, u1 - 3], [front, front + 0.25 + (i + 1) * 0.33], -1.2, floor - (i + 1) * 0.26, trim);
  for (const [a, b] of [[u0, u0 + 2.8], [u1 - 2.8, u1]]) kit.solid(f, [a, b], [front, front + 2.3], -1.2, floor - 0.25, base, trim);
  for (let i = 0; i < n; i++) {
    const u = u0 + 1 + ((u1 - u0 - 2) * i) / (n - 1), axis = front - 0.75;
    kit.solid(f, [u - 0.72, u + 0.72], [axis - 0.72, axis + 0.72], floor, floor + 0.35, trim);
    column(f, u, r, floor + 0.35, beam - 1.15, axis, trim, r * 0.86, 7);
    column(f, u, r * 0.86, beam - 1.15, beam - 0.2, axis, trim, r * 1.4, 7);
    f.rect(u - r, u + r, floor, beam, axis - 0.02, base);
    kit.solid(f, [u - 0.78, u + 0.78], [axis - 0.78, axis + 0.78], beam - 0.2, beam, trim);
  }
  kit.solid(f, [u0, u1], [v - 1, front + 0.1], beam, frieze, white);
  kit.solid(f, [u0 - 0.45, u1 + 0.45], [v - 1, front + 0.6], frieze, frieze + 0.4, trim);
  const teethFrom = f.part(u0, u1);
  teeth(teethFrom, 0.1, u1 - u0 - 0.1, 0.7, 0.32, frieze - 0.3, frieze - 0.02, front + 0.1, front + 0.42, trim);
  teethFrom.gable([[-0.45, frieze + 0.42], [(u1 - u0) / 2, frieze + 3], [u1 - u0 + 0.45, frieze + 0.42]], frieze + 0.4, front + 0.2, 2.4, white, trim);
  // Doors in the shade behind the columns.
  const inner = f.part((u0 + u1) / 2 - 6, (u0 + u1) / 2 + 6);
  for (const u of [1, 4.9, 8.8]) {
    inner.rect(u, u + 2.2, floor, floor + 3.9, W + 0.2, dark);
    surround(inner, u, u + 2.2, floor + 0.21, floor + 3.9, 0.28, W, 0.34, trim);
  }
}

export const civic: Record<string, Design> = {
  "b-100-larkin-st": { floors: 6, build: library },
  "b-300-funston-ave": { floors: 4, build: archive },
};
