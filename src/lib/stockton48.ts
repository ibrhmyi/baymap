import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { boss, levels, metal, stone, tarred, teeth } from "./oldPaint";

/**
 * 48 Stockton Street, built for Newman & Levinson in 1909 by Lansburgh &
 * Joseph, later Joseph Magnin and then Barneys. The measured elevations in the
 * city's case file 2020-007798CUA/OFA give the bays, the storeys and nearly
 * every ornament: paneled piers from the ground to the sixth floor, windows in
 * threes and fours under a second row of lights, spandrels with roundels, a
 * fluted course, and an arcade whose cross vaults swell out to carry the
 * cornice. The shops and the office door at 77 O'Farrell are as proposed in
 * 2020. Barneys' sign is left off. The survey splits off the southernmost bay
 * on Stockton Street, so it is missing here. Guesses: the shades, and the back.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2020-007798CUA_OFA.pdf
 */
const W = 0.34, PIER = 1.02, OUT = W + 0.2;
/** The bays in feet from left to right, as the elevations number them. */
const FARRELL = [22.1, 19.8, 19.8, 24.4], STOCKTON = [24.4, 18.2, 20.5, 18.2];

function store(kit: Kit) {
  const cream = stone(0xcfc7b5), trim = stone(0xd6cfbf), sunk = stone(0xb9b09d), shade = stone(0xa39a88), sash = metal(0xc2baa8), dark = metal(0x1f2124), navy = metal(0x23262e), coping = metal(0xa49d8f), door = metal(0x33363a);
  const z = levels(kit, [0, 3.6, 5.3, 7.95, 12.7, 18.1, 23.5, 28.14]), rim = kit.deck + 0.05;
  const storeys = [[8.15, 10.5, 12.1], [13.35, 15.8, 17.45], [18.8, 21.1, 22.85]];

  /** A field with a raised edge. */
  const panel = (f: Front, u0: number, u1: number, lo: number, hi: number, v: number, edge = 0.06) => {
    f.rect(u0, u1, lo, hi, v + 0.012, sunk);
    for (const [a, b, c, d] of [[u0 - edge, u1 + edge, lo - edge, lo], [u0 - edge, u1 + edge, hi, hi + edge], [u0 - edge, u0, lo, hi], [u1, u1 + edge, lo, hi]]) f.block(a, b, c, d, v, v + 0.05, trim);
  };
  /** The vault between two windows: a rib that widens as it swells out. */
  const vault = (f: Front, u: number, reach: number, lo: number, hi: number, paint: Paint, left = true, right = true) => {
    const steps = 6, at = (i: number) => {
      const t = i / steps, a = (t * Math.PI) / 2;
      return { z: lo + (hi - lo) * Math.sin(a), v: W + 0.08 + 0.9 * (1 - Math.cos(a)), w: 0.14 + (reach - 0.14) * (1 - Math.sqrt(1 - t * t * 0.999)) };
    };
    for (let i = 0; i < steps; i++) {
      const [p, q] = [at(i), at(i + 1)], [pl, pr, ql, qr] = [left ? p.w : 0, right ? p.w : 0, left ? q.w : 0, right ? q.w : 0];
      f.quad([[u - pl, p.v, p.z], [u + pr, p.v, p.z], [u + qr, q.v, q.z], [u - ql, q.v, q.z]], paint, i > steps - 3 ? 8 : kit.heading(f.n), [[0, p.z], [1, p.z], [1, q.z], [0, q.z]]);
      for (const [s, on] of [[-1, left], [1, right]] as const) if (on)
        f.quad([[u + s * p.w, W, p.z], [u + s * p.w, p.v, p.z], [u + s * q.w, q.v, q.z], [u + s * q.w, W, q.z]], shade, i ? 8 : kit.heading([f.dir[0] * s, f.dir[1] * s]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  };

  const street = (f: Front, feet: number[], farrell: boolean) => {
    const k = f.span / feet.reduce((a, b) => a + b, 0), lines = [0];
    for (const n of feet) lines.push(lines[lines.length - 1] + n * k);
    const bays = feet.map((n, i) => {
      const u0 = lines[i] + (i ? PIER / 2 : PIER), u1 = lines[i + 1] - (i < feet.length - 1 ? PIER / 2 : PIER);
      return { u0, u1, w: u1 - u0, four: n > 23 };
    });
    // The shops: glass over an awning, set in dark metal between the piers.
    const shops: Hole[] = [], door0 = farrell;
    bays.forEach(({ u0, u1, w }, i) => {
      shops.push({ u: u0 + 0.22, w: w - 0.44, lo: 0.05, hi: z(6.16), back: 0.04 });
      const a = u0 + 0.22, b = u1 - 0.22, wide = i === 0 || i === feet.length - 1, inset = wide ? 0.08 : 0.75;
      f.glaze({ u: a + 0.08, w: b - a - 0.16, lo: z(4.45), hi: z(6.05), back: 0.07, sash: { cols: wide ? 3 : 2, rows: 1, shop: true } });
      f.block(a, b, z(4.2), z(4.45), 0.04, 0.2, dark);
      f.glaze({ u: a + inset, w: b - a - 2 * inset, lo: 0.35, hi: 2.92, back: 0.07, sash: { cols: wide ? 5 : 1, rows: 1, shop: true } });
      for (const [l, r, lo, hi] of [[a, a + inset, 0.05, z(4.2)], [b - inset, b, 0.05, z(4.2)], [a + inset, b - inset, 2.92, z(4.2)], [a, b, z(6.05), z(6.16)], [a, a + 0.08, z(4.45), z(6.05)], [b - 0.08, b, z(4.45), z(6.05)]]) f.rect(l, r, lo, hi, 0.07, dark);
      f.rect(a + inset, b - inset, 0.05, 0.35, 0.07, wide ? dark : door);
      if (i === 0 && door0) {
        f.block(a, b, 2.92, 3.25, 0.04, 0.3, dark);
        for (const u of [0, 1]) {
          const x = (a + b) / 2 - 0.24 + u * 0.27;
          f.rect(x, x + 0.2, 3.62, 3.68, 0.09, trim);
          f.bar(x + 0.06, 3.3, x + 0.14, 3.62, 0.06, 0.04, 0.09, trim);
        }
      } else f.awning(a + inset, b - inset, z(4.15), 3.15, 0.2, 1.25, navy);
    });
    f.wall(-1.2, z(6.45), W, cream, shops);
    f.wall(z(6.45), z(8.15), W, cream);
    f.wall(z(22.85), z(24.2), W, cream);
    // Three storeys of windows: a row of lights over taller ones.
    storeys.forEach(([lo, rail, hi], i) => {
      f.wall(z(lo), z(hi), W, cream, bays.map(({ u0, w }) => ({ u: u0, w, lo: z(lo), hi: z(hi), back: 0.05 })));
      bays.forEach(({ u0, u1, w, four }) => {
        const parts = four ? [1, 1.62, 1.62, 1] : [1, 2.1, 1], unit = w / parts.reduce((a, b) => a + b, 0);
        let u = u0;
        parts.forEach((part, n) => {
          const next = u + part * unit, l = u + (n ? 0.09 : 0.06), r = next - (n < parts.length - 1 ? 0.09 : 0.06);
          for (const [p, q] of [[z(lo) + 0.08, z(rail) - 0.07], [z(rail) + 0.07, z(hi) - 0.08]]) f.glaze({ u: l, w: r - l, lo: p, hi: q, back: 0.05, sash: { cols: 1, rows: 1 } });
          if (n) f.block(u - 0.09, u + 0.09, z(lo), z(hi), 0.05, W - 0.06, sash);
          // Roundels stand under the mullions, sunk panels between them.
          if (i < 2) {
            const s0 = z(hi), s1 = z(storeys[i + 1][0]), mid = (s0 + s1) / 2, tall = 0.27;
            if (n) { boss(f, u, mid, 0.31, W, 0.07, trim); boss(f, u, mid, 0.2, W + 0.02, 0.08, sunk); }
            panel(f, u + (n ? 0.45 : 0.14), next - (n < parts.length - 1 ? 0.45 : 0.14), mid - tall, mid + tall, W);
          }
          u = next;
        });
        for (const [a, b, c, d] of [[u0, u0 + 0.08, z(lo), z(hi)], [u1 - 0.08, u1, z(lo), z(hi)], [u0, u1, z(lo), z(lo) + 0.1], [u0, u1, z(hi) - 0.1, z(hi)]]) f.block(a, b, c, d, 0.05, 0.13, sash);
        f.block(u0, u1, z(rail) - 0.07, z(rail) + 0.07, 0.05, W - 0.1, sash);
        f.block(u0, u1, z(lo) - 0.12, z(lo), W, W + 0.1, trim);
        if (i < 2) { f.wall(z(hi), z(storeys[i + 1][0]), W, cream, [], u0, u1); f.block(u0, u1, z(hi), z(hi) + 0.12, W, W + 0.06, trim); }
      });
    });
    // Piers, in two lengths, with a belt cornice between base and shaft.
    lines.forEach((line, i) => {
      const first = !i, last = i === lines.length - 1, u0 = first ? 0 : last ? f.span - PIER : line - PIER / 2, u1 = u0 + PIER;
      for (const [lo, hi] of [[storeys[0][2], storeys[1][0]], [storeys[1][2], storeys[2][0]]]) f.wall(z(lo), z(hi), W, cream, [], first ? undefined : u0, last ? undefined : u1);
      const [a, b] = [first ? f.ends(OUT)[0] : u0, last ? f.ends(OUT)[1] : u1];
      const [c, d] = [first ? f.ends(OUT + 0.1)[0] : u0 - 0.08, last ? f.ends(OUT + 0.1)[1] : u1 + 0.08];
      for (const [lo, hi] of [[-1.2, z(6.45)], [z(7.95), z(23.9)]]) f.block(a, b, lo, hi, W, OUT, cream);
      for (const [lo, hi] of [[-1.2, 0.5], [z(6.1), z(6.45)], [z(7.95), z(8.9)], [z(14.42), z(14.78)], [z(23.5), z(24.1)]]) f.block(c, d, lo, hi, W, OUT + 0.1, trim);
      for (const [lo, hi] of [[0.85, z(5.85)], [z(9.2), z(14.2)]]) panel(f, u0 + 0.24, u1 - 0.24, lo, hi, OUT, 0.05);
      f.block(u0 + 0.2, u1 - 0.2, z(24.1), z(25.3), W, W + 0.14, cream);
      boss(f, (u0 + u1) / 2, z(24.25), 0.24, W + 0.14, 0.2, trim);
    });
    f.band(z(6.45), z(6.62), W, W + 0.3, trim);
    f.band(z(7.45), z(7.66), W, W + 0.32, trim);
    f.band(z(7.66), z(7.95), W, W + 0.52, trim);
    // The fluted course, then the arcade.
    f.band(z(23.98), z(24.2), W, W + 0.16, trim);
    const spring = z(25.55), crown = z(26.35), soffit = z(27);
    const arches: Hole[] = [];
    bays.forEach(({ u0, u1, w }, b) => {
      teeth(f, u0 + 0.04, u1 - 0.04, 0.2, 0.1, z(23.3), z(23.86), W, W + 0.07, trim);
      const n = Math.round(w / 1.4), pitch = w / n, open = pitch - 0.42;
      for (let i = 0; i < n; i++) arches.push({ u: u0 + (i + 0.5) * pitch - open / 2, w: open, lo: z(24.25), hi: crown, arch: open / 2, back: 0.06, sash: { cols: 1, rows: 1 } });
      for (let i = 1; i < n; i++) {
        f.block(u0 + i * pitch - 0.14, u0 + i * pitch + 0.14, z(24.2), spring, W, W + 0.08, trim);
        f.block(u0 + i * pitch - 0.18, u0 + i * pitch + 0.18, spring - 0.16, spring, W, W + 0.13, trim);
        vault(f, u0 + i * pitch, pitch / 2, spring, soffit, cream);
      }
      vault(f, u0, pitch / 2, spring, soffit, cream, false, true);
      vault(f, u1, pitch / 2, spring, soffit, cream, true, false);
      // Over the pier the vaults run together.
      const next = bays[b + 1];
      if (next) f.quad([[u1, W + 0.1, spring], [next.u0, W + 0.1, spring], [next.u0, W + 0.98, soffit], [u1, W + 0.98, soffit]], cream, 8, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    });
    f.wall(z(24.2), soffit, W, cream, arches);
    for (const [near, far, v] of [[0, 1, W + 0.98]] as const) for (const end of [near, far]) {
      const u = end ? f.ends(0)[1] - PIER : PIER, e = f.ends(v)[end], low = f.ends(W + 0.1)[end];
      const pts: [number, number, number][] = [[u, W + 0.1, spring], [low, W + 0.1, spring], [e, v, soffit], [u, v, soffit]];
      f.quad(end ? pts : [pts[1], pts[0], pts[3], pts[2]], cream, 8, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    f.band(soffit, soffit + 0.34, W, W + 1.02, trim);
    f.band(soffit + 0.34, soffit + 0.78, 0.16, W + 1.3, trim);
    f.wall(soffit + 0.78, rim, 0.16, cream);
    f.band(rim - 0.3, rim - 0.12, 0.16, 0.28, trim);
    f.parapet(0.16, kit.top, rim, 0.35, cream, coping);
  };

  const fronts = kit.fronts.filter((f) => f.faces(351, 15) && f.span > 20 || f.faces(261, 15) && f.span > 20);
  kit.square(fronts, 0.3);
  for (const f of kit.fronts) {
    if (fronts.includes(f)) {
      const farrell = f.faces(351, 15);
      street(f, farrell ? FARRELL : STOCKTON, farrell);
      f.close(W, -1.2, z(27), cream);
      // The surveyed outline has a small spur at the party wall.
      if (farrell) f.block(-0.75, 0.1, -1.2, rim, -1, W - 0.01, cream);
    } else {
      f.wall(-1.2, rim, 0.3, shade);
      f.parapet(0.3, kit.top, rim, 0.35, shade, tarred);
    }
  }
}

export const stocktonDesign: Record<string, Design> = { "b-48-stockton-st": { floors: 6, build: store } };
