import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, balcony, boss, brick, column, iron, letters, levels, metal, stone, surround, tarred, teeth } from "./oldPaint";

/** Old fronts downtown and round Market Street; oldDesigns.ts says how they were judged. */

/**
 * The Kohl Building, 400 Montgomery: Percy & Polk, 1901, partly rebuilt 1907.
 * The Montgomery front follows the laser survey and west elevation in the
 * planning file (2011.0808A): two storeys of banking hall, a rusticated third
 * floor under a course of lions' heads, five plain floors, a two-storey arcade
 * between banded columns, bulls' heads by the attic windows, a deep cornice.
 * The front on California Street is a guess after it, and so is the shade of
 * the Colusa sandstone; the court and rear walls are plain.
 */
function kohl(kit: Kit) {
  const sand = stone(0xbfb29b), trim = stone(0xcabda6), plain = brick(0xa99c88), carve = 0xc4b7a0, bronze = metal(0x3f3a33);
  const W = 0.32;
  const floors = [0, 5.3, 10.6, 14.6, 18.35, 22.05, 25.75, 29.5, 33.2, 36.9, 41.5, 44.9];
  const h = levels(kit, floors);
  const rim = h(46.3);
  const long = kit.fronts.filter((f) => f.faces(260, 8) && f.span > 10), south = kit.fronts.find((f) => f.faces(171, 8) && f.span > 20)!;
  const [north, mid] = [...long].sort((a, b) => a.a[1] - b.a[1]);
  kit.square([north, mid, south], W);

  /** Everything over the banking hall, for a wall with windows at `at`. */
  const upper = (f: Front, at: number[]) => {
    const [left, right] = f.ends(W);
    const holes = (w: number, lo: number, hi: number, more: Partial<Hole> = { sash: { cols: 1, rows: 2 } }) =>
      at.map((c): Hole => ({ u: c - w / 2, w, lo: h(lo), hi: h(hi), back: 0.02, ...more }));
    // The gaps between openings w wide, end to end.
    const gaps = (w: number) => [left, ...at.map((c) => c + w / 2)].map((u, i) => [u, i < at.length ? at[i] - w / 2 : right] as const);
    const frame = (w: number, lo: number, hi: number) => at.forEach((c) => surround(f, c - w / 2, c + w / 2, h(lo), h(hi), 0.3, W, 0.12, trim));

    f.wall(h(10.6), h(13.75), W, sand, holes(1.85, 11.1, 13.1));
    frame(1.85, 11.1, 13.1);
    for (const [a, b] of gaps(2.5)) for (let i = 0; i < 5; i++)
      f.block(i || a !== left ? a : left, b, h(10.75 + i * 0.6), h(10.75 + i * 0.6) + 0.5, W, W + 0.07, sand);
    // The lions, between scrolls.
    f.wall(h(13.75), h(15.0), W, sand);
    f.band(h(13.75), h(13.95), W, W + 0.16, trim);
    f.carved(left, right, h(13.98), h(14.55), W + 0.1, carve);
    teeth(f, left + 0.2, right - 0.2, 1.15, 0.34, h(14.05), h(14.5), W, W + 0.3, trim);
    f.band(h(14.55), h(14.72), W, W + 0.34, trim);
    f.band(h(14.72), h(14.95), W, W + 0.46, trim);

    for (let i = 0; i < 5; i++) {
      const z = 15.0 + i * 3.71;
      f.wall(h(z), h(i < 4 ? z + 3.71 : 32.75), W, sand, holes(1.8, z + 0.38, z + 2.5));
      frame(1.8, z + 0.38, z + 2.5);
    }
    f.band(h(32.7), h(33.0), W, W + 0.2, trim);
    f.band(h(33.0), h(33.35), W, W + 0.42, trim);

    // The arcade.
    f.wall(h(32.75), h(40.15), W, sand, at.map((c) => ({ u: c - 0.9, w: 1.8, lo: h(33.65), hi: h(39.6), arch: 0.89, back: -0.1, sash: { cols: 1, rows: 4 } })));
    for (const c of at) {
      f.block(c - 0.9, c + 0.9, h(36.0), h(37.15), -0.1, W - 0.12, trim);
      f.block(c - 0.95, c + 0.95, h(33.4), h(33.65), W, W + 0.2, trim);
      const spring = h(39.6) - 0.89;
      archivolt(f, c, spring, 0.92, 1.16, W, 0.12, trim);
      archivolt(f, c, spring, 1.16, 1.42, W, 0.24, { hex: carve, skin: "carved" });
      f.block(c - 0.2, c + 0.2, h(39.55), h(40.15), W, W + 0.36, trim);
      for (const side of [-1, 1]) {
        const [a, b] = [c + side * 0.92, c + side * 1.38].sort((p, q) => p - q);
        for (let i = 0; i < 7; i++) f.block(a, b, h(33.4) + (i * (spring - h(33.4))) / 7, h(33.4) + ((i + 0.86) * (spring - h(33.4))) / 7, W, W + 0.12, sand);
        f.block(a - 0.05, b + 0.05, spring - 0.3, spring, W, W + 0.22, trim);
      }
    }
    at.slice(1).forEach((c, i) => {
      const u = (at[i] + c) / 2, foot = h(33.4), head = h(39.05);
      if (c - at[i] > 5) return;
      f.block(u - 0.42, u + 0.42, foot, foot + 0.45, W, W + 0.52, trim);
      column(f, u, 0.32, foot + 0.45, head, W + 0.12, trim);
      for (let k = 1; k < 5; k++) column(f, u, 0.39, foot + k * 1.12, foot + k * 1.12 + 0.36, W + 0.12, sand);
      column(f, u, 0.34, head, h(39.8), W + 0.12, { hex: carve, skin: "carved" }, 0.58);
      f.block(u - 0.6, u + 0.6, h(39.8), h(40.15), W, W + 0.72, trim);
    });
    f.band(h(40.15), h(40.5), W, W + 0.26, trim);
    f.wall(h(40.15), h(43.95), W, sand, holes(1.85, 42.1, 43.45));
    f.band(h(41.15), h(41.45), W, W + 0.26, trim);
    f.band(h(41.45), h(41.75), W, W + 0.5, trim);

    // The attic: bulls' heads hung with fruit between the windows.
    frame(1.85, 42.1, 43.45);
    for (const [a, b] of gaps(2.45)) {
      const u = (a + b) / 2, z = h(42.75), wide = b - a > 1.3;
      f.carved(a + 0.06, b - 0.06, h(41.95), h(43.75), W + 0.05, carve, 0.9);
      f.block(u - 0.17, u + 0.17, z - 0.32, z + 0.3, W, W + 0.34, trim);
      if (!wide) continue;
      for (const side of [-1, 1]) {
        f.bar(...(side < 0 ? [u - 0.5, z + 0.72, u - 0.12, z + 0.18] : [u + 0.12, z + 0.18, u + 0.5, z + 0.72]) as [number, number, number, number], 0.16, W, W + 0.26, trim);
        f.block(u + side * 0.62 - 0.2, u + side * 0.62 + 0.2, z - 0.55, z - 0.1, W, W + 0.24, trim);
      }
    }

    // The cornice.
    f.wall(h(43.95), rim, W, sand);
    f.band(h(43.85), h(44.05), W, W + 0.22, trim);
    teeth(f, left - 0.2, right + 0.2, 0.46, 0.24, h(44.05), h(44.4), W, W + 0.4, trim);
    f.band(h(44.4), h(44.55), W, W + 0.5, trim);
    const [a, b] = f.ends(W + 0.5);
    teeth(f, a, b, 0.92, 0.4, h(44.55), h(44.95), W, W + 1.15, trim);
    f.band(h(44.95), h(45.35), W, W + 1.3, trim);
    f.band(h(45.35), h(45.8), W, W + 1.42, trim);
    f.band(h(45.8), rim, W, W + 1.62, trim);
    f.parapet(W, kit.top, rim, 0.7, plain, tarred);
  };

  /** The banking hall: tall glass between slim shafts, broad piers, an entablature. */
  const hall = (f: Front, bays: [number, number][], piers: [number, number][], door?: number) => {
    const sill = 0.75, head = h(8.45), blank = h(3.6);
    const holes: Hole[] = bays.map(([a, b], i) => ({ u: a, w: b - a, lo: i % 3 === 1 ? 0 : sill, hi: head, back: -0.1 }));
    if (door !== undefined) holes.push({ u: door - 1.9, w: 3.8, lo: 0, hi: h(8.15), arch: 1.89, back: -0.4 });
    f.wall(-1.3, h(10.6), W, sand, holes);
    bays.forEach(([a, b], i) => {
      const lo = i % 3 === 1 ? blank : sill;
      f.glaze({ u: a, w: b - a, lo, hi: head, back: -0.1, sash: { cols: 2, rows: i % 3 === 1 ? 2 : 4, shop: true } });
      if (lo > sill) f.block(a, b, 0, lo, -0.1, 0.06, bronze);
      else f.block(a, b, h(5.15), h(5.45), -0.1, 0, bronze);
    });
    bays.slice(1).forEach(([a], i) => {
      const u = (bays[i][1] + a) / 2;
      if (a - bays[i][1] > 1) return;
      // A slim shaft, a scroll at its head.
      f.block(u - 0.24, u + 0.24, 0, 0.7, W, W + 0.26, trim);
      column(f, u, 0.17, 0.7, h(7.5), W, trim);
      f.block(u - 0.2, u + 0.2, h(7.5), h(8.86), W, W + 0.42, trim);
      f.block(u - 0.28, u + 0.28, h(8.5), h(8.86), W, W + 0.5, trim);
    });
    for (const [a, b] of piers) {
      f.block(a, b, 0.6, h(8.35), W, W + 0.16, sand);
      f.block(a - 0.1, b + 0.1, -1.3, 0.6, W, W + 0.28, trim);
      f.block(a - 0.08, b + 0.08, h(8.35), h(8.86), W, W + 0.3, trim);
      boss(f, (a + b) / 2, h(9.65), 0.3, W + 0.2, 0.1, trim);
    }
    f.band(h(8.86), h(9.25), W, W + 0.3, trim);
    f.band(h(9.25), h(10.1), W, W + 0.2, sand);
    f.band(h(10.1), h(10.35), W, W + 0.5, trim);
    f.band(h(10.35), h(10.75), W, W + 0.75, trim);
    if (door === undefined) return;
    // The door in its own order, under a carved lunette.
    const lintel = h(4.75), spring = h(8.15) - 1.89;
    f.glaze({ u: door - 1.6, w: 3.2, lo: 0, hi: lintel, back: -0.3, sash: { cols: 2, rows: 3, shop: true } });
    f.block(door - 1.6, door + 1.6, 2.9, 3.05, -0.3, -0.1, bronze);
    for (const s of [-1, 1]) {
      const [a, b] = [door + s * 1.55, door + s * 2.1].sort((p, q) => p - q);
      f.block(a, b, 0, lintel, -0.4, W + 0.34, trim);
      f.block(a - 0.05, b + 0.05, lintel - 0.45, lintel, -0.4, W + 0.42, trim);
      f.block(door + s * 2.35 - 0.24, door + s * 2.35 + 0.24, 0, 1.0, W, W + 0.62, sand);
      column(f, door + s * 2.35, 0.14, 1.0, 1.9, W + 0.3, bronze, 0.27);
    }
    f.block(door - 2.2, door + 2.2, lintel, lintel + 0.5, -0.4, W + 0.38, trim);
    f.carved(door - 2.1, door + 2.1, lintel + 0.5, spring - 0.3, W + 0.32, carve);
    f.block(door - 2.1, door + 2.1, lintel + 0.5, spring - 0.3, -0.4, W + 0.3, trim);
    f.block(door - 2.35, door + 2.35, spring - 0.3, spring, -0.4, W + 0.6, trim);
    f.glaze({ u: door - 1.9, w: 3.8, lo: spring, hi: spring + 1.89, arch: 1.89, back: -0.05, fill: { hex: carve, skin: "carved" } });
    archivolt(f, door, spring, 1.86, 2.2, W, 0.24, trim);
    f.block(door - 0.3, door + 0.3, spring + 1.7, h(8.86), W, W + 0.5, trim);
  };

  const pitch = 3.68, edge = 3.1;
  upper(north, [0, 1, 2].map((k) => edge + k * pitch));
  upper(mid, [2, 1, 0].map((k) => mid.span - edge - k * pitch));
  upper(south, Array.from({ length: 7 }, (_, k) => edge + (k * (south.span - 2 * edge)) / 6));
  // The slot between the wings, with a window at its back and more down its sides.
  const i = kit.fronts.indexOf(north), slot = [1, 2, 3].map((k) => kit.fronts[(i + k) % kit.fronts.length]);
  slot.forEach((f, k) => {
    const at = k === 1 ? [f.span / 2] : [f.span * 0.35, f.span * 0.7], w = k === 1 ? 0.95 : 1.3;
    for (let j = 0; j < 9; j++) {
      const lo = j ? h(floors[j + 2]) : h(10.6), hi = j < 8 ? h(floors[j + 3]) : rim;
      f.wall(lo, hi, W, sand, at.map((c) => ({ u: c - w / 2, w, lo: lo + 0.9, hi: lo + 3, back: 0.05, sash: { cols: 1, rows: 2 } })));
    }
    f.parapet(W, kit.top, rim, 0.3, plain, tarred);
  });

  // The hall runs on past the wing to the low annex on the left.
  const total = Math.hypot(mid.at(mid.span, 0, 0)[0] - north.a[0], mid.at(mid.span, 0, 0)[1] - north.a[1]);
  const annex = 6.1, base = north.part(-annex, total);
  Object.defineProperty(base, "right", { value: mid.right });
  base.stop = [W, Infinity];
  const shift = ([a, b]: [number, number]): [number, number] => [a + annex, b + annex];
  hall(base,
    ([[1.7, 4.33], [5, 7.6], [8.27, 10.87], [18.7, 21.3], [22, 24.6], [25.3, 27.9]] as [number, number][]).map(shift),
    ([[-5.95, -5.15], [-0.4, 1.5], [11, 12.35], [17.25, 18.5], [28.1, 29.6]] as [number, number][]).map(shift), annex + 14.8);
  base.close(W, -1.3, h(10.6), sand);
  base.block(0.95, 5.55, h(6.1), h(8.45), W, W + 0.03, bronze);
  for (let k = 0; k < 4; k++) base.glaze({ u: 1 + k * 1.14, w: 1.06, lo: h(6.2), hi: h(8.35), back: W + 0.05, sash: { cols: 1, rows: 1 } });
  base.glaze({ u: 1, w: 2.4, lo: 0.9, hi: 3.3, back: W + 0.02, sash: { cols: 2, rows: 1, shop: true } });
  base.glaze({ u: 3.75, w: 1.8, lo: 0, hi: 3, back: W + 0.02, fill: bronze });
  const n = 7, step = (south.span - 3.6) / n;
  hall(south, Array.from({ length: n }, (_, k): [number, number] => [1.8 + k * step + 0.36, 1.8 + (k + 1) * step - 0.36]), [[0.1, 1.75], [south.span - 1.75, south.span - 0.1]]);

  for (const f of kit.fronts) {
    if ([north, mid, south, ...slot].includes(f)) continue;
    const bays = Math.max(1, Math.round(f.span / 3.9)), p = f.span / bays;
    for (let j = 0; j < 9; j++) {
      const lo = j ? h(floors[j + 2]) : h(10.6), hi = j < 8 ? h(floors[j + 3]) : rim;
      f.wall(j ? lo : -1.3, hi, W, plain, f.span < 4 ? [] : Array.from({ length: bays }, (_, k) => ({ u: (k + 0.5) * p - 0.65, w: 1.3, lo: lo + 1, hi: lo + 2.9, back: 0.05, sash: { cols: 1, rows: 2 } })));
    }
    f.parapet(W, kit.top, rim, 0.7, plain, tarred);
    if (f === kit.fronts[(kit.fronts.indexOf(north) + kit.fronts.length - 1) % kit.fronts.length])
      f.fireEscape(f.span - 4.6, 4, floors.slice(3, 11).map((z) => h(z) + 0.15), W, iron);
  }
}

/**
 * 77 Geary, the Liebes Building: William Mooser, ten storeys at Grant Avenue.
 * After the photographs in the planning file (2015-009163CUA): five bays on
 * Geary and eight on Grant in pale glazed terracotta, wide many-paned steel
 * windows, iron balconies up the third bay over an arched door, I. Magnin's
 * three-storey order at the foot, and two plain later storeys that stand back
 * behind the parapet. The map has those flush with the street, so here the old
 * front stands forward of them instead. The rear walls are a guess.
 */
function geary(kit: Kit) {
  const tile = stone(0xc4c0b3), trim = stone(0xd0ccc0), granite = stone(0x8f8f8c), steel = metal(0x35393b), rail = metal(0x9b9a92), later = stone(0xa8a397), carve = 0xccc7ba;
  const h = levels(kit, [0, 4.6, 8.7, 13, 16.9, 20.8, 24.7, 28.7, 33, 36.2, 39.5, 42.78]);
  const W = 0.95, B = 0.25, foot = 35.1, rim = kit.deck + 0.4;
  const grant = kit.fronts.find((f) => f.faces(261, 8) && f.span > 30)!, geary = kit.fronts.find((f) => f.faces(351, 8) && f.span > 20)!;
  kit.square([grant, geary], W);
  // A small step in the outline at the back, less than a front of its own.
  const back = kit.fronts.find((f) => f.faces(81, 8) && f.span > 20);
  if (back) kit.solid(back, [-6.9, -4.6], [-3.9, -1.2], -1.3, rim - 0.05, later, tarred);
  for (const f of kit.fronts) {
    if (f !== grant && f !== geary) {
      f.wall(-1.3, rim, B, later);
      f.parapet(B, kit.top, rim, 0.5, later, tarred);
      continue;
    }
    const bays = f === grant ? 8 : 5, edge = 0.5, pitch = (f.span - 2 * edge) / bays, pier = 1.3, w = pitch - pier;
    // The door is in the third bay from the corner both ways.
    const middle = 2, at = (k: number) => edge + k * pitch + pier / 2;
    const all = Array.from({ length: bays }, (_, k) => k), rest = all.filter((k) => k !== middle);
    const [left, right] = f.ends(W);
    const each = (lo: number, hi: number, sash: Hole["sash"], ks = all): Hole[] => ks.map((k) => ({ u: at(k), w, lo: h(lo), hi: h(hi), back: W - 0.42, sash }));

    f.wall(-1.3, h(8.7), W, tile, [
      ...each(0, 4.2, undefined, rest),
      { u: at(middle), w, lo: 0, hi: h(6.9), arch: 1.25, back: -0.6, fill: tile },
    ]);
    for (const k of rest) {
      f.glaze({ u: at(k), w, lo: 0.55, hi: h(4.2), back: W - 0.42, sash: { cols: 2, rows: 1, shop: true } });
      f.block(at(k), at(k) + w, 0, 0.55, W - 0.42, W - 0.3, steel);
      f.block(at(k), at(k) + w, h(4.2), h(4.85), W, W + 0.12, steel);
      f.glaze({ u: at(k), w, lo: h(4.95), hi: h(7.25), back: W + 0.03, sash: { cols: 7, rows: 1, shop: true } });
      f.block(at(k) - 0.05, at(k) + w + 0.05, h(4.85), h(4.95), W, W + 0.14, steel);
      f.block(at(k) - 0.05, at(k) + w + 0.05, h(7.25), h(7.4), W, W + 0.14, trim);
      f.carved(at(k) + 0.1, at(k) + w - 0.1, h(7.7), h(8.15), W + 0.06, carve);
    }
    f.glaze({ u: at(middle), w, lo: 0, hi: h(3.7), back: -0.5, sash: { cols: 4, rows: 2, shop: true } });
    f.block(at(middle), at(middle) + w, h(3.7), h(3.95), -0.6, -0.35, steel);
    f.block(at(middle) + w / 2 - 0.3, at(middle) + w / 2 + 0.3, h(6.75), h(7.7), W, W + 0.26, trim);
    f.band(h(8.4), h(8.7), W, W + 0.14, trim);
    f.wall(h(8.7), h(13), W, tile, each(8.95, 12.1, { cols: 9, rows: 4, group: 3 }));
    const piers = [...all, bays].map((k): [number, number] => [k ? at(k - 1) + w + 0.12 : left, k < bays ? at(k) - 0.12 : right]);
    for (const [a, b] of piers) {
      f.block(a, b, -1.3, h(4.2), W, W + 0.2, granite);
      f.block(a, b, h(4.2), h(11.8), W, W + 0.24, tile);
      f.block(a - 0.08, b + 0.08, h(4.2), h(4.5), W, W + 0.32, trim);
      f.block(a - 0.08, b + 0.08, h(11.8), h(12.25), W, W + 0.36, trim);
      boss(f, (a + b) / 2, h(8.05), 0.36, W + 0.24, 0.1, trim);
    }
    f.band(h(12.25), h(12.7), W, W + 0.3, trim);
    f.band(h(12.7), h(13), W, W + 0.5, trim);
    // The shop that had the building made, still cut in the band.
    const name = "I. MAGNIN & CO", long = letters(f, name, 0, 0, 0.34, 0, trim, false);
    letters(f, name, at(middle) + (w - long) / 2, h(12.31), 0.34, W + 0.32, stone(0x77746a));

    // Four storeys of steel and glass between flat piers.
    for (let i = 0; i < 4; i++) {
      const z = 13 + i * 3.93;
      f.wall(h(z), h(z + 3.93), W, tile, each(z + 0.6, z + 3.4, { cols: 9, rows: 4, group: 3 }));
      for (const k of all) {
        f.block(at(k) - 0.06, at(k) + w + 0.06, h(z + 0.45), h(z + 0.6), W, W + 0.16, trim);
        if (i) f.block(at(k) + 0.2, at(k) + w - 0.2, h(z - 0.28), h(z + 0.22), W, W + 0.07, trim);
      }
    }
    for (const [a, b] of piers) {
      f.block(a, b, h(13), h(28.4), W, W + 0.17, tile);
      f.block(a - 0.06, b + 0.06, h(13), h(13.7), W, W + 0.26, trim);
    }
    f.wall(h(28.72), h(33), W, tile, each(29.45, 32, { cols: 9, rows: 4, group: 3 }));
    f.band(h(28.4), h(28.62), W, W + 0.24, trim);
    teeth(f, left, right, 0.42, 0.24, h(28.62), h(28.95), W, W + 0.28, trim);
    f.band(h(28.95), h(29.2), W, W + 0.36, trim);
    for (const [a, b] of piers) {
      f.block(a, b, h(29.2), h(32.2), W, W + 0.14, tile);
      f.carved(a + 0.12, b - 0.12, h(29.5), h(31.9), W + 0.16, carve, 0.6);
    }

    // A carved band, a plain parapet, a thin cap.
    f.wall(h(33), h(foot), W, tile);
    f.band(h(32.2), h(32.4), W, W + 0.26, trim);
    f.carved(left, right, h(32.45), h(33.1), W + 0.1, carve);
    f.band(h(33.1), h(33.3), W, W + 0.34, trim);
    f.band(h(foot - 0.25), h(foot), B, W + 0.2, trim);
    f.close(W, -1.3, h(foot), tile);
    for (const z of [8.95, 13.6, 17.53, 21.46, 25.39, 29.45]) balcony(f, at(middle) - 0.35, w + 0.7, h(z), W + 0.17, 0.95, rail);

    // The later storeys behind.
    const slits: Hole[] = [];
    if (f === grant) {
      for (const [lo, hi] of [[35.9, 38.4], [39.3, 41.8]]) {
        for (let k = 0; k < 9; k++) slits.push({ u: f.span * 0.52 + k * 2.5, w: 0.95, lo: h(lo), hi: h(hi), back: -0.1, sash: { cols: 1, rows: 2 } });
      }
      f.wall(h(foot), h(39), B, later, slits.filter(({ lo }) => lo < h(39)));
      f.wall(h(39), rim, B, later, slits.filter(({ lo }) => lo > h(39)));
    } else {
      // Raked glass under a deep concrete brow.
      f.wall(h(foot), h(39.4), B, later, all.map((k) => ({ u: at(k) - 0.45, w: w + 0.9, lo: h(foot + 0.3), hi: h(39.2), back: 0, sash: { cols: 5, rows: 2 } })));
      f.wall(h(39.4), rim, B, later);
      f.block(0.4, f.span - 0.4, h(39.4), h(41.9), B, B + 0.8, later);
    }
    f.parapet(B, kit.top, rim, 0.5, later, tarred);
  }
}

/**
 * 660 Market: five storeys of 1924, Gothic Revival. The Better Market Street
 * survey (2014.0012E, cultural resources appendix) lists what makes it: light
 * terracotta, Tudor arches at the street, a recessed door under a wide
 * many-paned transom, pairs of Gothic-arched windows, low relief in repeating
 * arches, blue-green tiles, a parapet of terracotta lattice between solid
 * piers. No picture was found, so the bays, their number and the exact
 * colours are guesses; the map counts six floors, kept in an opened office.
 */
function gothic(kit: Kit) {
  const cream = stone(0xd2cab7), trim = stone(0xded7c6), tile = stone(0x4f7f78), plain = brick(0x8f8475), carve = 0xd8d0bd, dark = metal(0x2f3330);
  const n = kit.bare ? kit.floors : 5, S = kit.top / n, W = 0.5, rim = kit.deck + 0.95;
  const street = kit.fronts.filter((f) => f.faces(134, 8) && f.span > 10);
  kit.square(kit.fronts.filter((f) => street.includes(f) || (f.span < 3 && f.faces(44, 8))), W);
  for (const f of kit.fronts) {
    if (!street.includes(f)) {
      const jog = f.span < 3 && f.faces(44, 8), wall = jog ? cream : plain;
      f.wall(-1.3, rim, W, wall);
      f.parapet(W, kit.top, rim, 0.45, wall, tarred);
      continue;
    }
    const bays = 4, pitch = f.span / bays, pier = 0.9, w = pitch - pier, at = (k: number) => k * pitch + pier / 2;
    const door = f === street[0] ? 2 : -1, all = Array.from({ length: bays }, (_, k) => k);
    f.wall(-1.3, S, W, cream, all.map((k) => ({ u: at(k), w, lo: k === door ? 0 : 0.5, hi: 0.86 * S, arch: 0.75, point: 0.3, back: k === door ? -0.9 : 0.1, ...(k === door ? {} : { sash: { cols: 3, rows: 3, shop: true } }) })));
    if (door >= 0) {
      f.glaze({ u: at(door), w, lo: 2.5, hi: 0.86 * S, arch: 0.75, point: 0.3, back: -0.8, sash: { cols: 9, rows: 4, shop: true } });
      f.glaze({ u: at(door) + 0.3, w: w - 0.6, lo: 0, hi: 2.4, back: -0.8, sash: { cols: 4, rows: 2, shop: true } });
      f.block(at(door), at(door) + w, 2.35, 2.5, -0.9, -0.6, dark);
    }
    f.band(0.91 * S, S, W, W + 0.16, trim);
    for (let floor = 1; floor < n; floor++) {
      const z = floor * S, half = (w - 0.34) / 2, holes: Hole[] = [];
      for (const k of all) for (const i of [0, 1])
        holes.push({ u: at(k) + i * (half + 0.34), w: half, lo: z + 0.27 * S, hi: z + 0.9 * S, arch: half * 0.62, point: 0.5, sash: { cols: 2, rows: 5 } });
      f.wall(z, z + S, W, cream, holes);
      for (const k of all) {
        // Tiles and little arches between one window and the next.
        f.block(at(k), at(k) + w, z + 0.03 * S, z + 0.22 * S, W, W + 0.05, tile);
        for (let i = 0; i < 6; i++) {
          const u = at(k) + (i * w) / 6;
          f.block(u, u + 0.09, z + 0.03 * S, z + 0.2 * S, W, W + 0.13, trim);
          f.bar(u + 0.09, z + 0.14 * S, u + w / 12, z + 0.2 * S, 0.07, W, W + 0.13, trim);
          f.bar(u + w / 12, z + 0.2 * S, u + w / 6, z + 0.14 * S, 0.07, W, W + 0.13, trim);
        }
        f.block(at(k) - 0.03, at(k) + w + 0.03, z + 0.22 * S, z + 0.27 * S, W, W + 0.17, trim);
        f.block(at(k) + half + 0.1, at(k) + half + 0.24, z + 0.27 * S, z + 0.88 * S, W, W + 0.16, trim);
      }
    }
    for (let k = 0; k <= bays; k++) {
      // Buttresses, stepped back as they rise.
      const u = Math.min(Math.max(k * pitch, 0.28), f.span - 0.28);
      f.block(u - 0.28, u + 0.28, -1.3, S, W, W + 0.34, trim);
      f.block(u - 0.22, u + 0.22, S, (n - 0.1) * S, W, W + 0.26, trim);
      f.block(u - 0.14, u + 0.14, S, (n - 0.2) * S, W + 0.26, W + 0.36, trim);
      f.block(u - 0.34, u + 0.34, (n - 0.1) * S, rim + 0.35, W - 0.4, W + 0.3, trim);
      f.block(u - 0.18, u + 0.18, rim + 0.35, rim + 0.8, W - 0.25, W + 0.15, trim);
    }
    f.wall(kit.top, kit.deck, W, cream);
    f.band((n - 0.07) * S, kit.top + 0.14, W, W + 0.2, trim);
    f.carved(0.3, f.span - 0.3, kit.top + 0.2, kit.deck - 0.05, W + 0.08, carve);
    // The lattice, open to the sky between the piers.
    const lo = kit.deck, hi = rim - 0.12, tall = hi - lo;
    f.block(0.2, f.span - 0.2, hi, rim + 0.05, W - 0.22, W + 0.1, trim);
    for (const k of all) {
      const from = k * pitch + 0.34, wide = pitch - 0.68, cells = Math.round(wide / tall);
      for (let i = 0; i < cells; i++) {
        const [a, b] = [from + (i * wide) / cells, from + ((i + 1) * wide) / cells];
        f.bar(a, lo, b, hi - 0.1, 0.12, W - 0.14, W + 0.02, trim);
        f.bar(a, hi - 0.1, b, lo, 0.12, W - 0.13, W + 0.03, trim);
      }
    }
  }
}

/**
 * The Chancery Building, 562-566 Market, 1923: seven storeys of concrete with
 * rusticated terracotta on both Market and Sutter Streets. From the Better
 * Market Street survey (2014.0012E): three parts, even bays of three-part
 * windows, unbroken glass across the second storey, a door on each street,
 * recessed windows above, a flat roof and an overhanging cornice. The number
 * of bays and the colour are guesses; the map counts eight floors.
 */
function chancery(kit: Kit) {
  const clay = stone(0xc9bfa9), trim = stone(0xd6cdb9), plain = brick(0x8f8475), bronze = metal(0x3b3a33);
  const n = kit.bare ? kit.floors : 7, S = kit.top / n, W = 0.55, rim = kit.deck + 0.6;
  const market = kit.fronts.find((f) => f.faces(135, 10) && f.span > 20)!, sutter = kit.fronts.find((f) => f.faces(351, 8) && f.span > 15)!;
  kit.square([market, sutter], W);
  for (const f of kit.fronts) {
    if (f !== market && f !== sutter) {
      const bays = f.span > 7 ? Math.round(f.span / 4.6) : 0;
      for (let floor = 0; floor < n; floor++) f.wall(floor ? floor * S : -1.3, floor < n - 1 ? (floor + 1) * S : rim, W, plain,
        floor > 2 ? Array.from({ length: bays }, (_, k) => ({ u: ((k + 0.5) * f.span) / bays - 0.6, w: 1.2, lo: (floor + 0.26) * S, hi: (floor + 0.74) * S, sash: { cols: 1, rows: 2 } })) : []);
      f.parapet(W, kit.top, rim, 0.5, plain, tarred);
      continue;
    }
    const bays = f === market ? 5 : 4, pitch = f.span / bays, pier = 1.05, w = pitch - pier, at = (k: number) => k * pitch + pier / 2;
    const all = Array.from({ length: bays }, (_, k) => k), door = f === market ? bays - 1 : 0, [left, right] = f.ends(W);
    f.wall(-1.3, S, W, clay, all.map((k) => ({ u: at(k), w, lo: k === door ? 0 : 0.45, hi: 0.84 * S, back: k === door ? -0.5 : 0.1, sash: { cols: k === door ? 4 : 3, rows: k === door ? 3 : 2, shop: true } })));
    f.block(at(door) - 0.15, at(door) + w + 0.15, 0.84 * S, 0.93 * S, W, W + 0.55, trim);
    // One ribbon of glass across the second storey.
    f.wall(S, 2 * S, W, clay, [{ u: 0.7, w: f.span - 1.4, lo: 1.2 * S, hi: 1.84 * S, back: 0.12 }]);
    for (const k of all) f.glaze({ u: k ? k * pitch : 0.7, w: pitch - (k && k < bays - 1 ? 0 : 0.7), lo: 1.2 * S, hi: 1.84 * S, back: 0.12, sash: { cols: 6, rows: 2, group: 2 } });
    for (let k = 1; k < bays; k++) f.block(k * pitch - 0.14, k * pitch + 0.14, 1.2 * S, 1.84 * S, 0.12, W - 0.1, bronze);
    f.band(0.95 * S, 1.06 * S, W, W + 0.2, trim);
    f.band(1.9 * S, 1.96 * S, W, W + 0.2, trim);
    f.band(1.96 * S, 2.05 * S, W, W + 0.42, trim);
    for (let floor = 2; floor < n; floor++) {
      const z = floor * S, side = 0.23 * w, mid = w - 2 * side - 0.44, attic = floor === n - 1;
      f.wall(z, z + S, W, clay, all.flatMap((k) => [[0, side], [side + 0.22, mid], [side + mid + 0.44, side]].map(([u, wide], i): Hole => ({ u: at(k) + u, w: wide, lo: z + 0.24 * S, hi: z + 0.8 * S, back: 0, sash: { cols: i === 1 ? 2 : 1, rows: 2 } }))));
      for (const k of all) f.block(at(k) - 0.1, at(k) + w + 0.1, z + 0.19 * S, z + 0.24 * S, W, W + 0.16, trim);
      // Rustication: the piers in courses with a joint between.
      const courses = 6;
      for (let k = 0; k <= bays; k++) {
        const a = k ? at(k - 1) + w + 0.1 : left, b = k < bays ? at(k) - 0.1 : right;
        for (let i = 0; i < courses; i++) f.block(a, b, z + ((i + 0.06) * S) / courses, z + ((i + 0.94) * S) / courses, W, W + 0.1, clay);
      }
      if (attic) f.band(z - 0.05 * S, z + 0.06 * S, W, W + 0.3, trim);
    }
    for (let k = 0; k <= bays; k++) {
      const a = k ? at(k - 1) + w + 0.1 : left, b = k < bays ? at(k) - 0.1 : right;
      for (let i = 0; i < 4; i++) f.block(a, b, i ? (i * 0.93 * S) / 4 + 0.05 : -1.3, ((i + 1) * 0.93 * S) / 4 - 0.05, W, W + 0.14, clay);
    }
    f.wall(kit.top, rim, W, clay);
    f.band(kit.top - 0.42, kit.top - 0.1, W, W + 0.26, trim);
    teeth(f, left - 0.2, right + 0.2, 0.95, 0.36, kit.top - 0.1, kit.top + 0.35, W, W + 1, trim);
    f.band(kit.top + 0.35, kit.top + 0.7, W, W + 1.25, trim);
    f.band(kit.top + 0.7, kit.top + 1.02, W, W + 1.45, trim);
    f.parapet(W, kit.top, rim, 0.5, plain, tarred);
  }
}

/**
 * 979-989 Market, 1907: a six-storey loft in the Market Street Theatre and
 * Loft district. From the Better Market Street survey (2014.0012E): a front
 * in three parts, even bays of fixed windows between opening sashes under
 * transoms, some of them prismatic glass, and a row of engaged Corinthian
 * columns that carry moulded belt courses. The number of bays, the colour and
 * which storeys the columns span are guesses; the map counts seven floors.
 */
function theatre(kit: Kit) {
  const cream = stone(0xbdb29c), trim = stone(0xcbc1ac), plain = brick(0x7d6a5b), wood = metal(0x4b4a42), carve = 0xc4baa4;
  const n = kit.bare ? kit.floors : 6, S = kit.top / n, W = 0.6, rim = kit.deck + 0.7;
  const market = kit.fronts.find((f) => f.faces(315, 12))!;
  kit.square([market], W);
  for (const f of kit.fronts) {
    if (f !== market) {
      const bays = Math.round(f.span / 5.4), rear = f.faces(135, 12);
      for (let floor = 0; floor < n; floor++) f.wall(floor ? floor * S : -1.3, floor < n - 1 ? (floor + 1) * S : rim, W, plain,
        floor && rear ? Array.from({ length: bays }, (_, k) => ({ u: ((k + 0.5) * f.span) / bays - 1.3, w: 2.6, lo: (floor + 0.25) * S, hi: (floor + 0.8) * S, sash: { cols: 4, rows: 4 } })) : []);
      f.parapet(W, kit.top, rim, 0.5, plain, tarred);
      continue;
    }
    const bays = 6, pitch = f.span / bays, pier = 1.15, w = pitch - pier, at = (k: number) => k * pitch + pier / 2, [left, right] = f.ends(W);
    const all = Array.from({ length: bays }, (_, k) => k);
    for (let floor = 0; floor < n; floor++) {
      const z = floor * S, lo = floor ? z + 0.2 * S : 0.45, hi = z + 0.86 * S, bar = hi - 0.24 * (hi - lo);
      f.wall(floor ? z : -1.3, z + S, W, cream, all.map((k) => ({ u: at(k), w, lo, hi, back: 0 })));
      for (const k of all) {
        const u = at(k), side = floor ? 0.24 * w : w / 2;
        // A wide fixed light between two that open, small panes over all.
        f.glaze({ u, w: side, lo, hi: bar, back: 0, sash: { cols: 1, rows: 1, shop: !floor } });
        if (floor) f.glaze({ u: u + side, w: w - 2 * side, lo, hi: bar, back: 0, sash: { cols: 1, rows: 1 } });
        f.glaze({ u: u + w - side, w: side, lo, hi: bar, back: 0, sash: { cols: 1, rows: 1, shop: !floor } });
        f.glaze({ u, w, lo: bar, hi, back: 0, sash: { cols: 12, rows: 3, group: 3, shop: !floor } });
        f.block(u, u + w, bar - 0.07, bar + 0.07, 0, 0.12, wood);
        if (floor) for (const x of [u + side, u + w - side]) f.block(x - 0.06, x + 0.06, lo, bar, 0, 0.12, wood);
        if (floor) f.block(u - 0.08, u + w + 0.08, lo - 0.15, lo, W, W + 0.14, trim);
      }
    }
    // Columns two storeys tall over the shops, and again over the next pair.
    const tiers = n === 6 ? [[1, 3], [3, 5]] : [[1, 3], [3, 6]];
    for (let k = 0; k <= bays; k++) {
      const u = k * pitch, mid = Math.min(Math.max(u, 0.4), f.span - 0.4);
      f.block(Math.max(left, u - 0.5), Math.min(right, u + 0.5), -1.3, 0.86 * S, W, W + 0.2, trim);
      for (const [from, to] of tiers) {
        const lo = from * S + 0.1, hi = to * S - 0.3;
        f.block(mid - 0.46, mid + 0.46, lo, lo + 0.55, W, W + 0.5, trim);
        column(f, mid, 0.34, lo + 0.55, hi - 0.75, W, trim);
        column(f, mid, 0.36, hi - 0.75, hi - 0.15, W, { hex: carve, skin: "carved" }, 0.54);
        f.block(mid - 0.56, mid + 0.56, hi - 0.15, hi, W, W + 0.62, trim);
      }
      f.block(Math.max(left, u - 0.42), Math.min(right, u + 0.42), (n - 1) * S + 0.25, kit.top - 0.5, W, W + 0.16, trim);
    }
    for (const [from] of [...tiers, [n - 1]]) {
      f.band(from * S - 0.3, from * S - 0.02, W, W + 0.5, trim);
      f.band(from * S - 0.02, from * S + 0.14, W, W + 0.68, trim);
    }
    f.wall(kit.top, rim, W, cream);
    f.band(kit.top - 0.5, kit.top - 0.2, W, W + 0.24, trim);
    f.carved(left, right, kit.top - 0.18, kit.top + 0.3, W + 0.08, carve);
    teeth(f, left, right, 0.72, 0.28, kit.top + 0.3, kit.top + 0.6, W, W + 0.62, trim);
    f.band(kit.top + 0.6, kit.top + 0.88, W, W + 0.82, trim);
    f.band(kit.top + 0.88, kit.top + 1.15, W, W + 1, trim);
    f.parapet(W, kit.top, rim, 0.5, plain, tarred);
  }
}

/**
 * 115 Sansome, built for Standard Oil: Benjamin G. McDougall, 1912. Its
 * restorers (ARG Conservation Services) describe Colusa sandstone and pressed
 * brick with glazed terracotta, a front in three parts, two tiers of engaged
 * terracotta columns at the top and a copper cornice. How many bays there
 * are, where each part begins and the shades are guesses, and so are the
 * plain side and rear walls.
 */
function standard(kit: Kit) {
  const sand = stone(0xb9ac94), buff = brick(0xa8957a), clay = stone(0xcfc5b0), plain = brick(0x8d7f6d), copper = metal(0x5f8577), carve = 0xc8bda6;
  const n = kit.floors, S = kit.storey, W = 0.5, rim = kit.deck + 0.9;
  const front = kit.fronts.find((f) => f.faces(81, 12))!;
  kit.square([front], W);
  for (const f of kit.fronts) {
    if (f !== front) {
      const bays = Math.round(f.span / 4.9);
      for (let floor = 0; floor < n; floor++) f.wall(floor ? floor * S : -1.3, floor < n - 1 ? (floor + 1) * S : rim, W, plain,
        floor > 3 ? Array.from({ length: bays }, (_, k) => ({ u: ((k + 0.5) * f.span) / bays - 0.65, w: 1.3, lo: (floor + 0.26) * S, hi: (floor + 0.74) * S, sash: { cols: 1, rows: 2 } })) : []);
      f.parapet(W, kit.top, rim, 0.6, plain, tarred);
      continue;
    }
    const bays = 9, edge = 1.1, pitch = (f.span - 2 * edge) / bays, at = (k: number) => edge + k * pitch, [left, right] = f.ends(W);
    const all = Array.from({ length: bays }, (_, k) => k), middle = 4;
    // Sandstone: two storeys of tall arches, and a plain one over them.
    f.wall(-1.3, 2 * S, W, sand, all.map((k) => ({ u: at(k) + 0.75, w: pitch - 1.5, lo: k === middle ? 0 : 0.5, hi: 1.78 * S, arch: pitch / 2 - 0.76, back: 0, sash: { cols: 4, rows: 7, group: 2, shop: true } })));
    for (const k of all) {
      f.block(at(k) + 0.75, at(k) + pitch - 0.75, 0.9 * S, 1.08 * S, 0, 0.22, copper);
      archivolt(f, at(k) + pitch / 2, 1.78 * S - (pitch / 2 - 0.76), pitch / 2 - 0.75, pitch / 2 - 0.35, W, 0.16, clay);
      f.block(at(k) + pitch / 2 - 0.2, at(k) + pitch / 2 + 0.2, 1.76 * S, 1.93 * S, W, W + 0.3, clay);
    }
    for (let k = 0; k <= bays; k++) for (let i = 0; i < 9; i++)
      f.block(k ? at(k) - 0.62 : left, k < bays ? at(k) + 0.62 : right, i ? i * 0.62 + 0.04 : -1.3, (i + 1) * 0.62, W, W + 0.1, sand);
    f.band(1.95 * S, 2.05 * S, W, W + 0.36, clay);
    const pair = (lo: number, hi: number, z: number): Hole[] => all.flatMap((k) => [0.7, pitch / 2 + 0.2].map((u) => ({ u: at(k) + u, w: pitch / 2 - 0.9, lo: z + lo * S, hi: z + hi * S, sash: { cols: 1, rows: 2 } })));
    for (let floor = 2; floor < n - 4; floor++) {
      const z = floor * S, low = floor < 3;
      f.wall(z, z + S, W, low ? sand : buff, pair(0.25, 0.8, z));
      for (const k of all) f.block(at(k) + 0.6, at(k) + pitch - 0.6, z + 0.19 * S, z + 0.25 * S, W, W + 0.17, clay);
      if (low) f.band(z + 0.92 * S, z + 1.02 * S, W, W + 0.3, clay);
    }
    // Two tiers of columns, each two storeys tall.
    for (const tier of [n - 4, n - 2]) {
      const z = tier * S;
      for (const floor of [tier, tier + 1]) {
        f.wall(floor * S, (floor + 1) * S, W, clay, all.map((k) => ({ u: at(k) + 0.8, w: pitch - 1.6, lo: (floor + 0.22) * S, hi: (floor + 0.82) * S, back: 0, sash: { cols: 3, rows: 2 } })));
      }
      for (const k of all) f.carved(at(k) + 0.85, at(k) + pitch - 0.85, z + 0.86 * S, z + 1.17 * S, W + 0.05, carve);
      f.band(z - 0.12 * S, z - 0.02 * S, W, W + 0.42, clay);
      f.band(z - 0.02 * S, z + 0.05 * S, W, W + 0.66, clay);
      for (let k = 0; k <= bays; k++) for (const s of k && k < bays ? [0] : [k ? 0.5 : -0.5]) {
        const u = at(k) + s, lo = z + 0.05 * S, hi = z + 1.86 * S;
        f.block(u - 0.5, u + 0.5, lo, lo + 0.5, W, W + 0.62, clay);
        column(f, u, 0.4, lo + 0.5, hi - 0.8, W + 0.06, clay);
        column(f, u, 0.42, hi - 0.8, hi - 0.16, W + 0.06, { hex: carve, skin: "carved" }, 0.6);
        f.block(u - 0.62, u + 0.62, hi - 0.16, hi, W, W + 0.66, clay);
      }
    }
    // Green copper over all.
    f.wall(kit.top, rim, W, clay);
    f.band(kit.top - 0.13 * S, kit.top - 0.1, W, W + 0.4, clay);
    f.band(kit.top - 0.1, kit.top + 0.2, W, W + 0.6, copper);
    teeth(f, left - 0.4, right + 0.4, 1.05, 0.42, kit.top + 0.2, kit.top + 0.75, W, W + 1.45, copper);
    f.band(kit.top + 0.75, kit.top + 1.1, W, W + 1.65, copper);
    f.band(kit.top + 1.1, kit.top + 1.5, W, W + 1.9, copper);
    teeth(f, left, right, 1.05, 0.3, kit.top + 1.5, kit.top + 1.85, W + 1.5, W + 1.8, copper);
    f.parapet(W, kit.top, rim, 0.6, plain, tarred);
  }
}

/**
 * The Hobart Building, 582 Market: Willis Polk, 1914, on a crooked polygon of
 * a lot. Known from the landmark and register summaries: a sculpted terracotta
 * skin with Baroque ornament on every side but the lower west wall, which a
 * neighbour hid until 1967; base, shaft and capital; French Renaissance in
 * style. The bays, the storeys each part takes and the ornament itself are
 * guesses in that spirit. The real tower is a lozenge over a wider base; the
 * map has one outline all the way up, and this keeps to it.
 */
function hobart(kit: Kit) {
  const clay = stone(0xcfc4ad), trim = stone(0xdcd2bd), bare = brick(0x9a8a76), carve = 0xd6ccb6, dark = metal(0x35342f);
  const n = kit.floors, S = kit.storey, W = 0.4, rim = kit.deck + 1.1, crown = n - 4;
  const market = kit.fronts.filter((f) => f.faces(135, 8) && f.span > 8);
  for (const f of kit.fronts) {
    const street = market.includes(f), west = f.faces(261, 8) && f.span > 10, hidden = west ? 11 : 0;
    const bays = f.span < 3 ? 0 : Math.max(1, Math.round(f.span / 3.5)), pitch = f.span / Math.max(1, bays), w = Math.min(2, pitch - 1.3);
    const all = Array.from({ length: bays }, (_, k) => k), at = (k: number) => (k + 0.5) * pitch - w / 2, [left, right] = f.ends(W);
    f.wall(-1.3, 2 * S, W, hidden ? bare : clay, street ? all.map((k) => ({ u: at(k) - 0.35, w: w + 0.7, lo: k === Math.floor(bays / 2) ? 0 : 0.5, hi: 1.7 * S, arch: (w + 0.7) / 2 - 0.02, back: -0.1, sash: { cols: 3, rows: 6, shop: true } })) : []);
    if (street) for (const k of all) {
      archivolt(f, at(k) + w / 2, 1.7 * S - (w + 0.7) / 2, (w + 0.7) / 2, (w + 0.7) / 2 + 0.36, W, 0.2, trim);
      f.block(at(k) + w / 2 - 0.22, at(k) + w / 2 + 0.22, 1.66 * S, 1.88 * S, W, W + 0.42, trim);
      f.block(at(k) - 0.35, at(k) + w + 0.35, 0.86 * S, 1.02 * S, -0.1, 0.12, dark);
    }
    for (let floor = 2; floor < n; floor++) {
      const z = floor * S, blind = floor < hidden, top = floor >= crown;
      const arched = floor === n - 2, lo = z + 0.24 * S, hi = z + (arched ? 0.92 : 0.82) * S;
      f.wall(z, z + S, W, blind ? bare : clay, blind ? [] : all.map((k) => ({ u: at(k), w, lo, hi, ...(arched ? { arch: w / 2 - 0.01 } : {}), back: 0.08, sash: { cols: 2, rows: 2 } })));
      if (blind) continue;
      for (const k of all) {
        // A shell or a scroll under every window.
        if (!top || floor === crown) f.carved(at(k), at(k) + w, z + 0.02 * S, z + 0.18 * S, W + 0.07, carve, 0.62);
        f.quad([[at(k) - 0.08, W + 0.16, z + 0.18 * S], [at(k) + w + 0.08, W + 0.16, z + 0.18 * S], [at(k) + w + 0.08, W + 0.16, lo], [at(k) - 0.08, W + 0.16, lo]], trim, kit.heading(f.n), [[0, 0], [w, 0], [w, 0.2], [0, 0.2]]);
        f.flat(at(k) - 0.08, at(k) + w + 0.08, W, W + 0.16, lo, trim);
      }
    }
    if (!bays && f.span < 1.5) { f.wall(kit.top, rim, W, clay); f.parapet(W, kit.top, rim, 0.6, clay, tarred); continue; }
    // Piers from the base to the capital, then columns.
    const foot = (hidden || 2) * S;
    for (let k = 0; k <= bays; k++) {
      const u = Math.min(Math.max(k * pitch, left + 0.35), right - 0.35);
      f.rect(u - 0.35, u + 0.35, foot, crown * S - 0.4, W + 0.16, trim);
      for (const s of [-1, 1] as const) f.side(u + s * 0.35, W, W + 0.16, foot, crown * S - 0.4, trim, s);
      if (street) f.block(u - 0.42, u + 0.42, -1.3, 1.9 * S, W, W + 0.24, trim);
      const lo = crown * S + 0.35, hi = (n - 1) * S - 0.35;
      f.block(u - 0.42, u + 0.42, lo, lo + 0.6, W, W + 0.5, trim);
      column(f, u, 0.32, lo + 0.6, hi - 0.9, W + 0.06, trim, 0.3, 5);
      column(f, u, 0.32, hi - 0.9, hi - 0.15, W + 0.06, { hex: carve, skin: "carved" }, 0.52, 5);
      f.block(u - 0.52, u + 0.52, hi - 0.15, hi + 0.35, W, W + 0.58, trim);
      // Cartouches along the attic.
      boss(f, u, (n - 0.45) * S, 0.42, W, 0.34, trim);
      f.block(u - 0.16, u + 0.16, (n - 0.78) * S, (n - 0.55) * S, W, W + 0.26, trim);
    }
    for (const z of [2 * S, crown * S, (n - 1) * S]) if (z > foot - 1) {
      f.band(z - 0.4, z - 0.05, W, W + 0.34, trim);
      f.band(z - 0.05, z + 0.3, W, W + 0.62, trim);
    }
    f.wall(kit.top, rim, W, clay);
    f.band(kit.top - 0.35, kit.top, W, W + 0.36, trim);
    teeth(f, left - 0.2, right + 0.2, 1, 0.38, kit.top, kit.top + 0.55, W, W + 1.15, trim);
    f.band(kit.top + 0.55, kit.top + 0.95, W, W + 1.35, trim);
    f.band(kit.top + 0.95, kit.top + 1.35, W, W + 1.6, trim);
    f.parapet(W, kit.top, rim, 0.6, clay, tarred);
  }
}

export const downtown: Record<string, Design> = {
  "b-400-montgomery-st": { floors: 11, build: kohl },
  "b-77-geary-st": { floors: 11, build: geary },
  "b-660-market-st": { floors: 5, build: gothic },
  "b-564-market-st": { floors: 7, build: chancery },
  "b-989-market-st": { floors: 6, build: theatre },
  "b-115-sansome-st": { floors: 13, build: standard },
  "b-582-market-st": { floors: 22, build: hobart },
};
