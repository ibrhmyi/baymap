import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, letters, metal, stone, tarred, teeth } from "./oldPaint";

/** The bulkheads that the Port of San Francisco's piers turn to the Embarcadero. */

const plaster = stone(0xe3ddce), trim = stone(0xefeadd), shade = stone(0xcfc8b7), concrete = metal(0xc3beb2), rib = metal(0xb4aea1), steel = metal(0x39443f), base = stone(0xa8a397);

/** A gabled pavilion that rises through the roof: its front, its sides and its back wall. */
function pavilion(f: Front, [a, b]: [number, number], V: number, wing: number, eave: number, apex: number, deep: number, holes: Hole[]) {
  const { kit } = f, mid = (a + b) / 2, back = -deep, over = 0.95;
  f.wall(-1.2, eave, V, plaster, holes, a, b);
  for (const [u, s] of [[a, -1], [b, 1]] as const) {
    f.side(u, wing, V, -1.2, kit.top, plaster, s);
    f.side(u, back, V, kit.top, eave, plaster, s);
  }
  f.quad([[b, back, kit.top], [a, back, kit.top], [a, back, eave], [b, back, eave]], plaster, kit.heading([-f.n[0], -f.n[1]]), [[0, 0], [b - a, 0], [b - a, eave - kit.top], [0, eave - kit.top]]);
  // The cornice, deep and toothed, and the pediment on it.
  const top = eave + 0.75, rise = apex - top - 0.42;
  f.block(a - 0.3, b + 0.3, eave, eave + 0.24, back, V + 0.34, trim);
  teeth(f, a - 0.3, b + 0.3, 0.62, 0.34, eave + 0.24, eave + 0.44, V, V + 0.62, trim);
  f.block(a - over, b + over, eave + 0.44, top, back, V + over, trim);
  for (const v of [V + 0.06, back]) f.face(v > 0 ? [[a, top], [b, top], [mid, top + rise * 0.94]] : [[b, top], [a, top], [mid, top + rise * 0.94]], v, v > 0 ? plaster : shade);
  f.bar(a - over, top, mid, top + rise, 0.42, back - 0.05, V + over, trim);
  f.bar(mid, top + rise, b + over, top, 0.42, back - 0.05, V + over, trim);
  for (const [u0, z0, u1, z1] of [[a - over, top + 0.45, mid, apex + 0.03], [mid, apex + 0.03, b + over, top + 0.45]])
    f.quad([[u0, back, z0], [u1, back, z1], [u1, V + over - 0.3, z1], [u0, V + over - 0.3, z0]], tarred, 7, [[0, 0], [12, 0], [12, 12], [0, 12]]);
}

/** Two storeys of windows between flat pilasters, `bays` of them, three windows to a bay. */
function wings(f: Front, a: number, b: number, bays: number, v: number, gate = -1) {
  const wide = (b - a) / bays, post = 0.95, holes: Hole[] = [], k = f.kit.top / 10;
  let door = 0;
  for (let i = 0; i < bays; i++) {
    const from = a + i * wide, room = wide - post, count = Math.max(1, Math.round(room / 3.1)), step = room / count, w = Math.min(1.9, step * 0.66);
    for (let n = 0; n < count; n++) {
      const u = from + post / 2 + (n + 0.5) * step - w / 2;
      if (i !== gate) holes.push({ u, w, lo: k, hi: 4.7 * k, back: v - 0.42, sash: { cols: 4, rows: 6 } });
      holes.push({ u: u + w * 0.07, w: w * 0.86, lo: 6.25 * k, hi: 8.75 * k, back: v - 0.42, sash: { cols: 2, rows: 4 } });
    }
    if (i === gate) holes.push({ u: (door = from + wide / 2) - 3.6, w: 7.2, lo: 0, hi: 5.3, arch: 1.15, back: 0.12, sash: { cols: 6, rows: 4, shop: true } });
  }
  const low = holes.filter((hole) => hole.lo < 5), high = holes.filter((hole) => hole.lo > 5);
  f.wall(-1.2, 5.55 * k, v, plaster, low, a, b);
  f.wall(5.55 * k, 9.6 * k, v, plaster, high, a, b);
  for (const { u, w, lo, hi, arch } of holes) {
    if (arch) continue;
    f.block(u - 0.16, u + w + 0.16, lo - 0.18, lo, v, v + 0.16, trim);
    f.block(u - 0.16, u + w + 0.16, hi, hi + 0.2, v, v + 0.1, trim);
    // The bar between a window and the transom over it.
    if (lo < 5 && !f.kit.bare) f.block(u, u + w, 3.45 * k, 3.45 * k + 0.15, v - 0.4, v - 0.24, steel);
  }
  for (let i = 0; i <= bays; i++) {
    const u = Math.min(b - post, Math.max(a, a + i * wide - post / 2));
    f.block(u, u + post, 0.55, 9.6 * k, v, v + 0.2, trim);
    f.block(u - 0.1, u + post + 0.1, 9.25 * k, 9.6 * k, v, v + 0.32, trim);
  }
  for (const [from, to] of door ? [[a, door - 3.6], [door + 3.6, b]] : [[a, b]]) f.block(from, to, -1.2, 0.55, v, v + 0.12, base);
  if (door) gates(f, door, 7.2, 3.9, 0.3);
}

/** What all the walls of a bulkhead carry above their windows. */
function cornice(f: Front, v: number, coping: number) {
  const z = 9.6 * (f.kit.top / 10);
  f.close(v, -1.2, z, plaster);
  f.band(z, z + 0.3, 0, v + 0.4, trim);
  f.band(z + 0.3, z + 0.75, 0, v + 0.75, trim);
  f.band(z + 0.75, z + 1.05, 0, v + 1, trim);
  f.wall(z + 1.05, coping, v, plaster);
  f.parapet(v, f.kit.top, coping, 0.4, plaster, trim);
}

/** The front on either side of its pavilion, stopping square against it. */
const beside = (f: Front, from: number, to: number) => [[0, from], [to, f.span]].map(([a, b], i) => {
  const part = f.part(a, b);
  part.stop = i ? [0, f.stop[1]] : [f.stop[0], 0];
  return part;
});

/** An iron gate on rollers: bars, rails, and hoops between the upper two. */
function gates(f: Front, mid: number, wide: number, high: number, v: number) {
  const half = wide / 2 - 0.02, count = Math.round(wide / 0.3), hoops = Math.round(wide / 1.2), r = half / hoops;
  for (let i = 0; i <= count; i++) {
    const u = mid - half + (i / count) * (2 * half - 0.05);
    f.block(u, u + 0.05, 0.15, high, v, v + 0.06, steel);
  }
  for (const z of [0.15, 1.1, high - r - 0.2, high - 0.05]) f.block(mid - half, mid + half, z, z + 0.09, v - 0.02, v + 0.1, steel);
  for (let i = 0; i < hoops; i++) archivolt(f, mid - half + (2 * i + 1) * r, high - r - 0.1, r - 0.14, r - 0.05, v, 0.1, steel, Math.PI / 2, 6);
}

/** The arch between broad pilasters, its stones and its keystone. */
function portal(f: Front, mid: number, half: number, r: number, spring: number, V: number, cap: number) {
  archivolt(f, mid, spring, r, r + 0.75, V, 0.22, trim, Math.PI / 2, 18);
  f.block(mid - 0.5, mid + 0.5, spring + r - 0.1, cap, V, V + 0.42, trim);
  for (const s of [-1, 1]) {
    f.block(mid + s * (r + 0.375) - 0.45, mid + s * (r + 0.375) + 0.45, spring - 0.4, spring, V, V + 0.34, trim);
    for (const at of [r + 1.7, half - 0.75]) {
      const u = mid + s * at;
      f.block(u - 0.62, u + 0.62, 0.8, cap - 0.65, V, V + 0.24, trim);
      f.block(u - 0.74, u + 0.74, cap - 0.65, cap - 0.25, V, V + 0.38, trim);
      f.block(u - 0.74, u + 0.74, -1.2, 0.8, V, V + 0.36, base);
    }
  }
  f.block(mid - half, mid - r, -1.2, 0.8, V, V + 0.14, base);
  f.block(mid + r, mid + half, -1.2, 0.8, V, V + 0.14, base);
  f.block(mid - half - 0.05, mid - 0.55, cap - 0.25, cap, V, V + 0.3, trim);
  f.block(mid + 0.55, mid + half + 0.05, cap - 0.25, cap, V, V + 0.3, trim);
}

function sign(f: Front, text: string, mid: number, z: number, size: number, v: number) {
  letters(f, text, mid - letters(f, text, 0, 0, size, 0, steel, false) / 2, z, size, v, steel);
}

/** The long concrete walls over the water: a door or a window high in every bay. */
function shed(f: Front, top: number, holesFrom = 0) {
  const v = 0.16, count = Math.max(1, Math.round((f.span - 0.8) / 6.1)), step = (f.span - 0.8) / count, holes: Hole[] = [], upper: Hole[] = [];
  for (let i = 0; i < count; i++) {
    const u = 0.4 + i * step + step / 2;
    if (step < 4) continue;
    if ((i + holesFrom) % 2 === 0) holes.push({ u: u - 2, w: 4, lo: 0.1, hi: 4.4, back: 0.04, sash: { cols: 4, rows: 4, shop: true } });
    upper.push({ u: u - 2, w: 4, lo: 5.4, hi: 7.7, back: 0.04, sash: { cols: 8, rows: 4 } });
  }
  f.wall(-1.2, 4.9, v, concrete, holes);
  f.wall(4.9, top, v, concrete, upper);
  for (let i = 0; i <= count; i++) f.block(0.4 + i * step - 0.24, 0.4 + i * step + 0.24, -1.2, top - 0.5, v, v + 0.2, rib);
  f.band(top - 0.5, top, 0, v + 0.3, rib);
}

/**
 * Pier 1, finished in 1931 and an office since SMWM rebuilt it in 1999. After
 * its National Register form (98001551): a bulkhead of wood framing under
 * cement plaster scored as ashlar, 220 feet long and two storeys high, 54 feet
 * to the apex of the pediment; a central arch made for trains, on either side a
 * wing two bays long and set back a little; a segmental arch for trucks to the
 * north behind a decorative steel gate on rollers; a massive cornice, four over
 * four double-hung windows, fixed windows of many lights with transoms; behind,
 * a plain shed of cast concrete. Guesses: how wide the arch is, three windows
 * to a bay, the pattern of the gate, the pilasters, every colour, and the
 * rhythm of the shed's bays.
 */
function first(kit: Kit) {
  const f = kit.fronts[0], W = 0.6, V = 1.35, half = 11.4, mid = f.span / 2, r = 4.9, spring = 5.1;
  const ends = [kit.fronts[1], kit.fronts[2], kit.fronts[12], kit.fronts[13]], all = [f, ...ends];
  kit.square(all, 0.2);
  const [left, right] = f.ends(W);
  wings(f, left, mid - half, 2, W, 1);
  wings(f, mid + half, right, 2, W);
  for (const end of ends) wings(end, ...end.ends(W), Math.max(1, Math.round(end.span / 11)), W);
  for (const front of [...beside(f, mid - half, mid + half), ...ends]) cornice(front, W, 11.7);
  pavilion(f, [mid - half, mid + half], V, W, 12.25, 16.5, 12, [
    { u: mid - r, w: 2 * r, lo: 0, hi: spring + r, arch: r, back: 0.2, sash: { cols: 10, rows: 10, group: 2, shop: true } },
  ]);
  portal(f, mid, half, r, spring, V, 10.85);
  sign(f, "PIER 1", mid, 11.2, 0.95, V + 0.06);
  kit.fronts.forEach((front, i) => { if (!all.includes(front)) shed(front, 11.1, i); });
}

/**
 * Pier 5: only the bulkhead of 1921-22 still stands, its shed was taken down
 * in 1990-92; offices since Piers 1 1/2, 3 and 5 were restored in 2004-06.
 * Known from the National Register's papers on the Central Embarcadero Piers
 * (02001390): a timber frame under stucco, two storeys, Beaux-Arts, cut by an
 * arch as high as both, and iron gates kept from before. The drawings and
 * photographs were out of reach, so the rest is a guess after Pier 1 next
 * door: the width of the arch, a flat attic over it, the windows and colours.
 */
function fifth(kit: Kit) {
  const f = kit.fronts[5], W = 0.55, V = 1.2, half = 9.6, mid = f.span / 2, r = 4.3, spring = 5.7, top = 14.6;
  const [left, right] = f.ends(W);
  wings(f, left, mid - half, 2, W);
  wings(f, mid + half, right, 2, W);
  for (const front of kit.fronts.flatMap((front) => (front === f ? beside(f, mid - half, mid + half) : [front]))) cornice(front, W, 13.6);
  for (const front of kit.fronts) if (front !== f) wings(front, ...front.ends(W), Math.max(1, Math.round(front.span / 11)), W);
  f.wall(-1.2, top, V, plaster, [{ u: mid - r, w: 2 * r, lo: 0, hi: spring + r, arch: r, back: 0.2, sash: { cols: 8, rows: 10, group: 2, shop: true } }], mid - half, mid + half);
  for (const [u, s] of [[mid - half, -1], [mid + half, 1]] as const) f.side(u, W, V, -1.2, top, plaster, s);
  kit.solid(f, [mid - half, mid + half], [-6, V - 0.02], kit.top, top - 0.02, plaster, tarred);
  f.block(mid - half - 0.35, mid + half + 0.35, 12.7, 12.95, V, V + 0.35, trim);
  teeth(f, mid - half - 0.3, mid + half + 0.3, 0.6, 0.32, 12.95, 13.15, V, V + 0.6, trim);
  f.block(mid - half - 0.85, mid + half + 0.85, 13.15, 13.5, V, V + 0.9, trim);
  f.block(mid - half - 0.12, mid + half + 0.12, top, top + 0.22, -6.12, V + 0.12, trim);
  portal(f, mid, half, r, spring, V, 11.2);
  gates(f, mid, 2 * r, 4.6, 0.5);
  sign(f, "PIER 5", mid, 11.5, 0.9, V + 0.06);
}

export const piers: Record<string, Design> = {
  "b-pier-1": { floors: 3, build: first },
  "b-pier-5": { floors: 3, build: fifth },
};
