import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { boss, brick, column, metal, stone, teeth } from "./oldPaint";

/**
 * The Audiffred Building, 1889, city landmark 7 and on the National Register
 * (79000528): a French commercial block on the San Francisco waterfront, burnt
 * out in 1978 and made into offices by William E. Cullen in 1983-84.
 * Known: fluted cast-iron columns on the ground floor, a floral "A" on their
 * capitals; a second floor of brick with quoins at the corners and tall
 * round-topped windows; a third inside a mansard of tiles laid in a pattern of
 * diamonds, with tall dormers; a frieze of dolphins, lighthouses and sailing
 * ships along the eastern half; a domed penthouse, new after the fire.
 * Guesses: bays of about four metres with two windows each upstairs, one
 * dormer to a bay, where on the roof the penthouse stands and its shape, every colour.
 * https://en.wikipedia.org/wiki/Audiffred_Building
 * https://npgallery.nps.gov/NRHP/GetAsset/NRHP/79000528_text
 */
const clay = brick(0x8b4b3a), quoin = brick(0xa0604a), cream = stone(0xe4dcc6), iron = metal(0x3b4a45), gilt = metal(0xb9a06a), relief = metal(0xe9e2cf);
const slate = metal(0x53585e), pale = metal(0x7f858a), lead = metal(0x6a7274), deep = metal(0x2a3231);
const W = 0.6, FLOOR = 4.7, SILL = 5.35, EAVE = 9.35;

/** How far out the mansard stands at a height: a flare at the foot, then steep. */
const slope = (z: number, foot: number, head: number) => {
  const t = (z - foot) / (head - foot);
  return 0.16 + 0.5 * (1 - t) + 0.5 * Math.max(0, 1 - 3 * t) ** 2;
};

function tiles(f: Front, foot: number, head: number, dormers: number[]) {
  const steps = 8, turn = f.kit.heading(f.n), at = (z: number) => slope(z, foot, head);
  for (let i = 0; i < steps; i++) {
    const [lo, hi] = [i, i + 1].map((k) => foot + ((head - foot) * k) / steps), [p, q] = [at(lo), at(hi)];
    const [a, b] = f.ends(p), [c, d] = f.ends(q);
    f.quad([[a, p, lo], [b, p, lo], [d, q, hi], [c, q, hi]], slate, turn, [[a, lo], [b, lo], [d, hi], [c, hi]]);
  }
  // Paler tiles make the diamonds, three rows of them.
  const tall = (head - foot - 0.5) / 3, across = Math.round(f.span / 1.25), wide = f.span / across, out = 0.05;
  for (let row = 0; row < 3; row++) for (let i = 0; i < across; i++) {
    const u = (i + 0.5) * wide;
    if (row < 2 && dormers.some((at) => Math.abs(at - u) < 1.05)) continue;
    const z = foot + 0.25 + (row + 0.5) * tall, h = tall * 0.46, w = wide * 0.42, rim = 0.42;
    const spot = (du: number, dz: number): [number, number, number] => [u + du, at(z + dz) + out, z + dz];
    const ring = [spot(0, -h), spot(w, 0), spot(0, h), spot(-w, 0)], inner = [spot(0, -h * rim), spot(w * rim, 0), spot(0, h * rim), spot(-w * rim, 0)];
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      f.quad([ring[k], ring[n], inner[n], inner[k]], pale, turn, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
}

/** A dormer with a round-topped window under a hood of lead. */
function dormer(f: Front, u: number, foot: number, head: number) {
  const half = 0.82, v = 1.2, lo = foot + 0.35, hi = Math.min(foot + 3.55, head - 0.75), spring = hi - 0.62;
  f.wall(lo, hi + 0.12, v, cream, [{ u: u - 0.55, w: 1.1, lo: lo + 0.35, hi, arch: 0.55, back: v - 0.2, sash: { cols: 2, rows: 4 } }], u - half, u + half);
  for (const s of [-1, 1] as const) f.side(u + s * half, 0.05, v, lo, spring + 0.74, cream, s);
  f.block(u - half - 0.12, u + half + 0.12, lo - 0.05, lo + 0.18, 0.2, v + 0.16, cream);
  for (const s of [-1, 1]) f.block(u + s * (half - 0.12) - 0.1, u + s * (half - 0.12) + 0.1, lo + 0.18, hi - 0.35, v, v + 0.09, cream);
  // The hood, a low arch.
  const steps = 6, at = (i: number): [number, number] => [u - Math.cos((Math.PI * i) / steps) * (half + 0.18), hi + 0.1 + Math.sin((Math.PI * i) / steps) * 0.42];
  f.face(Array.from({ length: steps + 1 }, (_, i) => at(steps - i)), v + 0.2, cream);
  for (let i = 0; i < steps; i++) {
    const [a, b] = [at(i), at(i + 1)];
    f.quad([[a[0], 0.05, a[1]], [a[0], v + 0.2, a[1]], [b[0], v + 0.2, b[1]], [b[0], 0.05, b[1]]], lead, 7, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  f.flat(u - half - 0.18, u + half + 0.18, v, v + 0.2, hi + 0.1, cream, false);
}

/** Dolphins, lighthouses and ships under sail, taking turns along the frieze. */
function voyage(f: Front, from: number, to: number, lo: number, hi: number, v: number) {
  const count = Math.round((to - from) / 1.9), step = (to - from) / count, h = hi - lo;
  for (let i = 0; i < count; i++) {
    const u = from + (i + 0.5) * step, z = lo + h * 0.16;
    if (i % 3 === 0) {
      f.face([[u - 0.5, z + 0.12], [u - 0.36, z], [u + 0.36, z], [u + 0.52, z + 0.14]], v, relief);
      f.face([[u - 0.42, z + 0.17], [u - 0.04, z + 0.17], [u - 0.04, z + h * 0.68]], v, relief);
      f.face([[u + 0.03, z + 0.17], [u + 0.44, z + 0.17], [u + 0.03, z + h * 0.6]], v, relief);
    } else if (i % 3 === 1) {
      const at = (t: number, r: number): [number, number] => [u - Math.cos(t) * r, z - 0.05 + Math.sin(t) * r * 0.75];
      for (let k = 0; k < 6; k++) {
        const [s, t] = [k, k + 1].map((n) => 0.35 + (2.45 * n) / 6), fat = (n: number) => 0.4 + 0.11 * Math.sin((Math.PI * (n + 0.6)) / 7.4);
        f.face([at(s, 0.36), at(t, 0.36), at(t, fat(k + 1)), at(s, fat(k))].reverse(), v, relief);
      }
      f.face([[u + 0.32, z + 0.06], [u + 0.62, z - 0.04], [u + 0.5, z + 0.24]], v, relief);
    } else {
      f.face([[u - 0.15, z], [u + 0.15, z], [u + 0.09, z + h * 0.46], [u - 0.09, z + h * 0.46]], v, relief);
      f.rect(u - 0.13, u + 0.13, z + h * 0.48, z + h * 0.6, v, gilt);
      f.face([[u - 0.12, z + h * 0.61], [u + 0.12, z + h * 0.61], [u, z + h * 0.72]], v, relief);
    }
  }
}

function audiffred(kit: Kit) {
  const head = kit.deck + 0.12, foot = EAVE + 0.62;
  for (const f of kit.fronts) {
    const [left, right] = f.ends(W), party = f.faces(135), bays = f.span > 20 ? 11 : 4, bay = f.span / bays;
    if (party) f.wall(-1.2, EAVE, W, clay);
    else {
      // Shop windows between iron columns on a low stall riser, lights over the transom.
      const shops: Hole[] = [], upper: Hole[] = [];
      for (let i = 0; i < bays; i++) {
        const u = i * bay, door = i % 4 === 2;
        shops.push({ u: u + 0.42, w: bay - 0.84, lo: door ? 0.05 : 0.6, hi: 3.95, back: 0.16, sash: { cols: 3, rows: 4, shop: true } });
        for (const at of [0.29, 0.71]) upper.push({ u: u + at * bay - 0.55, w: 1.1, lo: SILL + 0.1, hi: 8.6, arch: 0.55, back: W - 0.3, sash: { cols: 2, rows: 4 } });
      }
      f.wall(-1.2, FLOOR, W, iron, shops);
      f.wall(FLOOR, EAVE, W, clay, upper);
      for (const { u, w } of shops) {
        f.block(u, u + w, 3.02, 3.14, 0.17, 0.34, iron);
        f.block(u - 0.06, u + w + 0.06, 4.02, 4.1, W, W + 0.06, gilt);
      }
      for (let i = 0; i <= bays; i++) {
        const u = Math.min(f.span - 0.3 + W * 0.6, Math.max(0.3 - W * 0.6, i * bay));
        f.block(u - 0.34, u + 0.34, -1.2, 0.5, W, W + 0.42, iron);
        column(f, u, 0.2, 0.5, 3.45, W + 0.06, iron);
        // Flutes, and the capital with its flower.
        for (const du of [-0.13, 0, 0.13]) f.rect(u + du - 0.022, u + du + 0.022, 0.75, 3.3, W + 0.28, deep);
        f.block(u - 0.27, u + 0.27, 3.45, 3.95, W, W + 0.36, iron);
        boss(f, u, 3.7, 0.17, W + 0.36, 0.05, gilt);
        f.block(u - 0.34, u + 0.34, 3.95, 4.1, W, W + 0.42, iron);
      }
      for (const { u, w, lo } of upper) {
        const mid = u + w / 2;
        f.block(u - 0.16, u + w + 0.16, lo - 0.16, lo, W, W + 0.2, cream);
        for (let k = 0; k < 7; k++) {
          const [s, t] = [k, k + 1].map((n) => (Math.PI * n) / 7), at = (a: number, r: number): [number, number] => [mid - Math.cos(a) * r, 8.05 + Math.sin(a) * r];
          f.face([at(t, 0.6), at(s, 0.6), at(s, 0.84), at(t, 0.84)].reverse(), W + 0.07, k === 3 ? cream : quoin);
        }
      }
      const east = f.faces(45) ? [left, right] : f.faces(315) ? [left, f.span / 2] : undefined;
      if (east) voyage(f, east[0] + 0.3, east[1] - 0.3, 4.18, 4.98, W + 0.1);
    }
    // Quoins, long and short.
    for (let k = 0; k < 7; k++) {
      const lo = 5.15 + k * 0.59, long = k % 2 ? 0.5 : 0.85;
      f.block(left, left + long, lo, lo + 0.5, W, W + 0.08, quoin);
      f.block(right - long, right, lo, lo + 0.5, W, W + 0.08, quoin);
    }
    f.band(4.1, 4.18, W, W + 0.14, cream);
    f.band(4.98, 5.15, W, W + 0.3, cream);
    f.band(EAVE - 0.3, EAVE, W, W + 0.22, cream);
    teeth(f, left - 0.1, right + 0.1, 0.62, 0.24, EAVE - 0.05, EAVE + 0.3, W, W + 0.6, cream);
    f.band(EAVE, EAVE + 0.3, 0, W + 0.3, cream);
    f.band(EAVE + 0.3, foot + 0.02, 0, W + 0.8, cream);

    const dormers = party ? [] : Array.from({ length: bays }, (_, i) => (i + 0.5) * bay);
    tiles(f, foot, head - 0.2, dormers);
    for (const u of dormers) dormer(f, u, foot, head);
    f.band(head - 0.28, head + 0.05, 0.02, 0.42, lead);
    f.parapet(0.36, kit.top, head + 0.05, 0.4, lead, lead);
  }
  const mission = kit.fronts.find((f) => f.faces(315))!;
  penthouse(mission, 13.7, -10.4, kit.deck);
}

/** The penthouse on the roof, eight-sided, with a dome of lead. */
function penthouse(f: Front, u: number, v: number, z: number) {
  const n = 8, heading = (t: number) => f.kit.heading([f.dir[0] * Math.cos(t) + f.n[0] * Math.sin(t), f.dir[1] * Math.cos(t) + f.n[1] * Math.sin(t)]);
  // From rim to crown: radius and height.
  const rings: [r: number, z: number, paint: Paint][] = [[2.1, 0, cream], [2.1, 2, cream], [2.4, 2, cream], [2.4, 2.25, cream], [2.1, 2.3, lead], [1.95, 2.95, lead], [1.45, 3.6, lead], [0.7, 4, lead], [0.12, 4.12, gilt], [0.05, 5, gilt]];
  for (let i = 0; i < n; i++) {
    const [s, t] = [i + 0.5, i + 1.5].map((k) => (-2 * Math.PI * k) / n), mid = (s + t) / 2;
    const at = (a: number, r: number, h: number): [number, number, number] => [u + Math.cos(a) * r, v + Math.sin(a) * r, z + h];
    for (let k = 1; k < rings.length; k++) {
      const [r0, z0] = rings[k - 1], [r1, z1, paint] = rings[k];
      const flat = z1 - z0 < 0.01 ? 8 : k > 5 && k < 9 && Math.abs(z1 - z0) < Math.abs(r1 - r0) ? 7 : heading(mid);
      f.quad([at(s, r0, z0), at(t, r0, z0), at(t, r1, z1), at(s, r1, z1)], paint, flat, [[0, z0], [1, z0], [1, z1], [0, z1]]);
    }
    const wide = 2.1 * Math.cos(Math.PI / n) + 0.05, half = 0.5, spot = (d: number, h: number): [number, number, number] =>
      [u + Math.cos(mid) * wide + Math.sin(mid) * d, v + Math.sin(mid) * wide - Math.cos(mid) * d, z + h];
    f.quad([spot(-half, 0.7), spot(half, 0.7), spot(half, 1.75), spot(-half, 1.75)], deep, heading(mid), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

export const landmark7: Record<string, Design> = { "b-100-the-embarcadero": { floors: 3, build: audiffred } };
