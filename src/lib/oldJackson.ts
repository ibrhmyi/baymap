import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Hole, Kit, Paint } from "./oldFronts";
import { archivolt, brick, levels, metal, stone, tarred, teeth } from "./oldPaint";
import { stack } from "./oldTowers";

/** Offices of the Jackson Square landmark district, after the city's case reports. */

/**
 * 755 Sansome, 1927, much altered in 1959. The city's 2010 case report has it
 * in words and photographs: six storeys of concrete, four bays on Sansome and
 * eight on Pacific between flat pilasters that run on above the parapet, two
 * smaller ones to a bay at the top, ornamental panels between small pilasters
 * in the base, shallow angled bay windows with chrome uprights above it, and a
 * white side wall. The storey heights and the base's small windows are judged
 * from the photographs; the west wall is a guess.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/sf-planning.org/ftp/files/Commission/HPCPackets/2010.0957A.pdf
 */
function sansome(kit: Kit) {
  const grey = stone(0xb5ab99), pale = stone(0xc4baa8), white = stone(0xd6d3ca), chrome = metal(0xb9bcbd), dark = metal(0x2f3133);
  const W = 0.28, P = 0.68, rim = kit.top + 1.35, floors = stack(kit, [0, 3.3, 6.6], 4, kit.top, []), h = levels(kit, floors);
  const glassy = (cols: number): Paint => ({ hex: 1 + 32 * cols + 1024 * Math.floor(kit.random() * 256), skin: "glass" });
  for (const f of kit.fronts) {
    const east = f.faces(80, 12), north = f.faces(351, 12);
    if (!east && !north) {
      const holes = (i: number): Hole[] => (f.faces(170, 12) && i > 1 ? [f.span - 4.6, f.span - 9, f.span - 15].map((u) => ({ u, w: 1.7, lo: h(floors[i] + 0.9), hi: h(floors[i] + 2.8), back: 0.08, sash: { cols: 3, rows: 4 } })) : []);
      for (let i = 0; i < floors.length - 1; i++) f.wall(i ? h(floors[i]) : -1.3, i === floors.length - 2 ? rim - 0.4 : h(floors[i + 1]), W, white, holes(i));
      f.parapet(W, kit.top, rim - 0.4, 0.3, white, tarred);
      continue;
    }
    const bays = east ? 4 : 8, pitch = f.span / bays, half = 0.62, [left, right] = f.ends(W), [near, far] = f.ends(P);
    const cells = Array.from({ length: bays }, (_, i) => {
      const a = i ? i * pitch + half : 1.15, b = i < bays - 1 ? (i + 1) * pitch - half : f.span - 1.15;
      return [a, b - a] as Point;
    });
    // The base: three narrow lights to a bay, on two storeys.
    const lights = cells.flatMap(([a, w], i) => (east && !i ? [] : [0, 1, 2].map((k): Point => [a + 0.2 + (k * (w - 0.2)) / 3, (w - 0.2) / 3 - 0.36])));
    const door = cells[0];
    f.wall(-1.3, h(3.3), W, grey, [
      ...(east ? [{ u: door[0] + 0.35, w: door[1] - 0.7, lo: 0.05, hi: h(3.3), back: 0.05 }] : []),
      ...lights.map(([u, w]) => ({ u, w, lo: 1.1, hi: h(2.55), back: 0.05, sash: { cols: 1, rows: 1 } })),
    ]);
    f.wall(h(3.3), h(6.6), W, grey, [
      ...(east ? [{ u: door[0] + 0.35, w: door[1] - 0.7, lo: h(3.3), hi: h(5.7), arch: 0.7, back: 0.05 }] : []),
      ...lights.map(([u, w]) => ({ u, w, lo: h(3.75), hi: h(5.85), back: 0.05, sash: { cols: 1, rows: 2 } })),
    ]);
    if (east) {
      f.glaze({ u: door[0] + 0.35, w: door[1] - 0.7, lo: 0.05, hi: h(5.7), arch: 0.7, back: 0.05, sash: { cols: 4, rows: 3, shop: true } });
      f.block(door[0] + 0.35, door[0] + door[1] - 0.35, 2.5, 2.72, 0.05, 0.22, dark);
    }
    cells.forEach(([a, w], i) => {
      if (east && !i) return;
      f.carved(a + 0.15, a + w - 0.15, h(2.8), h(3.55), W + 0.04, 0xbfb5a2, 0.75);
      for (let k = 0; k <= 3; k++) {
        const u = a + 0.02 + (k * (w - 0.2)) / 3;
        f.block(u, u + 0.16, 0, h(6.05), W, W + 0.14, pale);
      }
      f.block(a, a + w, h(2.68), h(2.8), W, W + 0.12, pale);
    });
    f.band(-1.3, 0.75, W, W + 0.16, grey);
    f.band(h(6.1), h(6.32), W, W + 0.2, pale);
    // Four storeys of angled windows.
    for (let s = 2; s < floors.length - 1; s++) {
      const last = s === floors.length - 2, lo = h(floors[s] + 0.55), hi = h(floors[s] + 3.0);
      f.wall(h(floors[s]), last ? rim : h(floors[s + 1]), W, grey, cells.map(([a, w]) => ({ u: a + 0.12, w: w - 0.24, lo, hi, back: 0.08 })));
      for (const [a, w] of cells) {
        const u0 = a + 0.12, u1 = a + w - 0.12, x = (u1 - u0) * 0.31, out = W + 0.34, c = u0 + x, d = u1 - x;
        const slant = Math.atan2(out - W, x);
        if (!kit.bare) {
          f.rect(c, d, lo, hi, out - 0.03, dark);
          f.quad([[c, out, lo], [d, out, lo], [d, out, hi], [c, out, hi]], glassy(1), kit.heading(f.n), [[0, 0], [1, 0], [1, 1], [0, 1]]);
          for (const [p, q, s0] of [[u0, c, -1], [d, u1, 1]]) {
            const [vp, vq] = s0 < 0 ? [W, out] : [out, W], n: Point = [f.n[0] * Math.cos(slant) + f.dir[0] * s0 * Math.sin(slant), f.n[1] * Math.cos(slant) + f.dir[1] * s0 * Math.sin(slant)];
            f.quad([[p, vp, lo], [q, vq, lo], [q, vq, hi], [p, vp, hi]], glassy(1), kit.heading(n), [[0, 0], [1, 0], [1, 1], [0, 1]]);
          }
        }
        for (const [z, turn] of [[hi, 7], [lo, 8]]) f.quad([[u0, W, z], [u1, W, z], [d, out, z], [c, out, z]], grey, turn, [[u0, 0], [u1, 0], [d, 1], [c, 1]]);
        for (const u of [c, d]) f.block(u - 0.04, u + 0.04, lo - 0.26, hi + 0.26, W, out + 0.12, chrome);
      }
    }
    f.parapet(W, kit.top, rim, 0.3, grey, pale);
    // Pilasters, and the blocks they end in above the parapet.
    const cap = (a: number, b: number, z: number, out: number) => {
      f.block(a - 0.1, b + 0.1, z, z + 0.24, W - 0.42, out + 0.12, pale);
      f.bar(a - 0.1, z + 0.24, (a + b) / 2, z + 0.52, 0.02, W - 0.42, out + 0.12, pale);
      f.bar((a + b) / 2, z + 0.52, b + 0.1, z + 0.24, 0.02, W - 0.42, out + 0.12, pale);
      f.face([[a - 0.1, z + 0.24], [b + 0.1, z + 0.24], [(a + b) / 2, z + 0.52]], out + 0.12, pale);
    };
    for (let i = 0; i <= bays; i++) {
      const a = i ? (i < bays ? i * pitch - half : f.span - 1.15) : near, b = i < bays ? (i ? i * pitch + half : 1.15) : far;
      f.block(a, b, -1.3, h(6.35), W, P + 0.06, grey);
      f.block(a, b, h(6.35), h(6.6), W, P + 0.16, pale);
      f.block(a, b, h(6.6), rim + 0.75, W, P, grey);
      f.rect(b, a, h(6.6), rim, W, grey);
      cap(i ? a : left, i < bays ? b : right, rim + 0.75, P);
    }
    for (const [a, w] of cells) for (const k of [1, 2]) {
      const u = a + (w * k) / 3 - 0.2;
      f.block(u, u + 0.4, h(floors[floors.length - 2] + 3.15), rim + 0.45, W, W + 0.26, grey);
      cap(u, u + 0.4, rim + 0.45, W + 0.26);
    }
  }
}

/**
 * 727 Sansome, on the corner of Gold Street, 1906, architect unknown. The
 * city's 2012 case report has measured elevations and a photograph: three
 * storeys of buff brick, four bays on Sansome and five on Gold, wide windows
 * under flat arches with keystones on the street, pairs of windows in sunk
 * panels above, round-arched on the third floor, a bracketed cornice and a
 * parapet stepped up in the middle on Sansome. The two rear walls and the
 * cornice's exact green are guesses, and the roof addition approved then is
 * left out, not knowing whether it was built.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2012.0811A.pdf
 */
function gold(kit: Kit) {
  const buff = brick(0xb8986c), worn = brick(0xad9170), trim = stone(0xb79b74), sill = stone(0xa98a62), cream = metal(0xc9c3b0), green = metal(0x55594a), white = metal(0xd8d3c4), wood = metal(0x6d4630);
  const s = kit.top / 13.9, floors = [0, 4.57 * s, 8.6 * s, kit.top], W = 0.42, back = 0.06, rim = Math.max(kit.deck + 0.45, 15.3 * s), h = levels(kit, floors), H = (z: number) => h(z * s);
  const streets = kit.fronts.filter((f) => f.faces(171, 12) || f.faces(81, 12));
  kit.square(streets, W);
  for (const f of kit.fronts) {
    if (!streets.includes(f)) {
      const bays = Math.floor(f.span / 4), p = f.span / bays;
      for (let i = 0; i < 3; i++) f.wall(i ? h(floors[i]) : -1.3, i === 2 ? rim - 0.2 : h(floors[i + 1]), 0.26, worn, i && f.faces(261, 12) ? Array.from({ length: bays }, (_, k) => ({ u: (k + 0.5) * p - 0.6, w: 1.2, lo: h(floors[i] + 1), hi: h(floors[i] + 3), back: 0.08, sash: { cols: 1, rows: 2 } })) : []);
      f.parapet(0.26, kit.top, rim - 0.2, 0.3, worn, tarred);
      continue;
    }
    const sansome = f.faces(81, 12), bays = sansome ? 4 : 5, [left, right] = f.ends(W);
    const edge = f.span * (sansome ? 0.0585 : 0.041), gap = f.span * (sansome ? 0.0325 : 0.0245), wide = (f.span - 2 * edge - (bays - 1) * gap) / bays;
    const us = Array.from({ length: bays }, (_, i) => edge + i * (wide + gap)), door = sansome ? 2 : 0;
    // The street: a wide opening under a flat arch, a bulkhead, a transom.
    f.wall(-1.3, H(4.3), W, buff, us.map((u, i) => ({ u: u + 0.25, w: wide - 0.5, lo: i === door ? 0.05 : 0.2, hi: H(3.75), arch: 0.5, back })));
    us.forEach((u, i) => {
      const a = u + 0.25, b = u + wide - 0.25, w = b - a, c = (a + b) / 2, r = w * w / 4 + 0.25, half = Math.asin((w / 2 + 0.12) / (r + 0.12)), side = w * 0.2;
      f.glaze({ u: a, w, lo: 0.75, hi: H(3.75), arch: 0.5, back, sash: { cols: 1, rows: 1, shop: true } });
      if (i === door) f.block(a + side + 0.1, b - side - 0.1, 0.05, H(2.45), back, back + 0.1, wood);
      else f.block(a, b, 0.2, 0.75, back, back + 0.14, cream);
      if (i === door) {
        for (const k of [a, b - side]) f.block(k, k + side, 0.05, 0.75, back, back + 0.14, cream);
        const m = (b - a - 2 * side - 0.2) / 2;
        for (const k of [0, 1]) f.glaze({ u: a + side + 0.22 + k * m, w: m - 0.24, lo: 0.5, hi: H(2.3), back: back + 0.12, sash: { cols: 1, rows: 1, shop: true } });
      }
      f.block(a, b, H(2.45), H(2.62), back, back + 0.18, cream);
      for (const k of [a, a + side, b - side - 0.1, b - 0.1]) f.block(k, k + 0.1, 0.2, H(3.3), back, back + 0.18, cream);
      if (i !== door) f.block(c - 0.05, c + 0.05, 0.7, H(3.6), back, back + 0.16, cream);
      if (!kit.bare) archivolt(f, c, 3.75 * s - r, r + 0.06, r + 0.3, W, 0.12, trim, half, 12);
      f.block(c - 0.2, c + 0.2, H(3.72), H(4.18), W, W + 0.22, trim);
    });
    f.band(H(4.3), H(4.52), W, W + 0.12, trim);
    f.band(-1.3, 0.2, W, W + 0.05, sill);

    // Two storeys in sunk panels, a pair of windows to each.
    const P = W - 0.14, top = H(12.7), foot = H(4.78), mid = h(floors[2]);
    f.wall(H(4.52), rim, W, buff, us.map((u) => ({ u, w: wide, lo: foot, hi: top, back: P })));
    us.forEach((u) => {
      const w = 1.12 * (wide / 3.6), c = u + wide / 2, pair = [c - 0.17 - w, c + 0.17];
      f.wall(foot, mid, P, buff, pair.map((a) => ({ u: a, w, lo: H(5.2), hi: H(7.75), back, sash: { cols: 1, rows: 2, white: true } })), u, u + wide);
      f.wall(mid, top, P, buff, pair.map((a) => ({ u: a, w, lo: H(9.5), hi: H(12.2), arch: w / 2, back, sash: { cols: 1, rows: 2, white: true } })), u, u + wide);
      f.block(u, u + wide, H(5), H(5.2), P, W + 0.08, sill);
      f.block(u, u + wide, H(9.28), H(9.5), P, W + 0.08, sill);
      f.block(u + 0.4, u + wide - 0.4, H(8.25), H(9), P, P + 0.05, trim);
      f.block(u + 0.52, u + wide - 0.52, H(8.37), H(8.88), P + 0.05, P + 0.06, buff);
      for (const a of pair) {
        f.block(a + w / 2 - 0.12, a + w / 2 + 0.12, H(7.75), H(8.08), P, P + 0.16, trim);
        for (const x of [a - 0.17, a + w]) f.block(x, x + 0.17, H(9.5), H(12.2) - w / 2, P, P + 0.07, trim);
        if (!kit.bare) archivolt(f, a + w / 2, 12.2 * s - w / 2, w / 2, w / 2 + 0.17, P, 0.12, trim);
        f.block(a + w / 2 - 0.1, a + w / 2 + 0.1, H(12.17), H(12.5), P, P + 0.2, trim);
      }
    });
    f.band(H(12.95), H(13.12), W, W + 0.12, trim);
    // The cornice: a dark shelf on pale brackets.
    f.band(H(13.85), H(14), W, W + 0.24, green);
    teeth(f, left - 0.35, right + 0.35, 0.55, 0.2, H(14), H(14.25), W, W + 0.62, white);
    f.band(H(14.25), H(14.42), W, W + 0.8, green);
    f.band(H(14.42), H(14.62), W, W + 0.95, green);
    f.parapet(W, kit.top, rim, 0.35, buff, trim);
    if (sansome) f.block(f.span * 0.37, f.span * 0.63, rim + 0.13, rim + 0.6, W - 0.35, W, buff, trim);
  }
}

export const jackson: Record<string, Design> = {
  "b-755-sansome-st": { floors: 6, build: sansome },
  "b-727-sansome-st": { floors: 3, build: gold },
};
