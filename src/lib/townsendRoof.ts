import type { Front, Kit, Paint } from "./oldFronts";
import { metal, stone } from "./oldPaint";

/**
 * The roof of 650 Townsend, once a mart for the fashion trade, then offices.
 * Known: cars park on the roof; glass blocks let into that deck lit the hall
 * beneath, and the lease of 2010 has them give way to a new skylight that
 * opens; under it an atrium five storeys high, ringed with catwalks, its walls
 * a bold red. Guesses: where the skylight stands, its size and its pitch, the
 * rows of bays and which of them are taken. Nothing here comes near the logos.
 * https://www.sec.gov/Archives/edgar/data/1439404/000119312511190294/dex1014.htm
 * https://www.kqed.org/news/10899325/whats-behind-zyngas-decision-to-put-its-shiny-hq-up-for-sale
 */
const line = stone(0xd9d6cc), curb = stone(0xb9b2a4), steel = metal(0x3a3f43), tyre = metal(0x141516), cabin = metal(0x1d252b);
const bodies = [0xb9bcbe, 0x2a2d31, 0x8a8f94, 0xe2e1dc, 0x33465c, 0x7d2a26, 0x55595c].map(metal);
const BAY = 2.65, DEEP = 5;
/** Rows of bays: from and to along Townsend, how far in from it, nose in or out. */
const ROWS: [from: number, to: number, depth: number, out: boolean][] = [
  [87, 119, 3, true], [89, 121, 14.6, false], [89, 121, 19.8, true], [98, 112, 31.4, false], [98, 121, 36.6, true], [98, 121, 48.2, false], [98, 121, 53.4, true],
  [22, 51, 3, true], [36, 52, 29, false], [36, 52, 34.2, true], [9, 28, 71.5, true],
];

export function carDeck(kit: Kit) {
  const f = kit.fronts.find((front) => front.faces(135, 4) && front.span > 100)!, z = kit.deck + 0.07;
  for (const [from, to, depth, out] of ROWS) {
    const count = Math.floor((to - from) / BAY);
    for (let i = 0; i <= count; i++) f.flat(from + i * BAY - 0.06, from + i * BAY + 0.06, -depth - DEEP, -depth, z, line);
    const head = out ? depth : depth + DEEP;
    f.flat(from, from + count * BAY, -head - 0.06, -head + 0.06, z + 0.02, line);
    for (let i = 0; i < count; i++) if (kit.random() < 0.55)
      car(f, from + (i + 0.5) * BAY, -depth - DEEP / 2 + (kit.random() - 0.5) * 0.4, kit.deck, out, bodies[Math.floor(kit.random() * bodies.length)]);
  }
  lantern(f, 11, 31, -61, -31, kit.deck);
}

function car(f: Front, u: number, v: number, z: number, out: boolean, paint: Paint) {
  const s = out ? 1 : -1, span = (a: number, b: number): [number, number] => (s > 0 ? [v + a, v + b] : [v - b, v - a]);
  f.block(u - 0.8, u + 0.8, z, z + 0.34, ...span(-2, 2), tyre);
  f.block(u - 0.9, u + 0.9, z + 0.34, z + 0.88, ...span(-2.25, 2.25), paint);
  // The cabin, narrower at its roof than at its sill.
  const [a, b] = span(-1.75, 0.95), [c, d] = span(-1.3, 0.3), lo = z + 0.88, hi = z + 1.42, near = 0.82, far = 0.66;
  const turn = (x: number, y: number) => f.kit.heading([f.dir[0] * x + f.n[0] * y, f.dir[1] * x + f.n[1] * y]), uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
  f.quad([[u - near, b, lo], [u + near, b, lo], [u + far, d, hi], [u - far, d, hi]], cabin, turn(0, 1), uv);
  f.quad([[u + near, a, lo], [u - near, a, lo], [u - far, c, hi], [u + far, c, hi]], cabin, turn(0, -1), uv);
  f.quad([[u + near, b, lo], [u + near, a, lo], [u + far, c, hi], [u + far, d, hi]], cabin, turn(1, 0), uv);
  f.quad([[u - near, a, lo], [u - near, b, lo], [u - far, d, hi], [u - far, c, hi]], cabin, turn(-1, 0), uv);
  f.flat(u - far, u + far, c, d, hi, paint);
}

/** A pitched skylight on a curb, lit from the hall under it. */
function lantern(f: Front, u0: number, u1: number, v0: number, v1: number, z: number) {
  f.block(u0 - 0.4, u1 + 0.4, z, z + 0.9, v0 - 0.4, v1 + 0.4, curb);
  const lo = z + 0.92, hi = z + 4.3, mid = (u0 + u1) / 2, bays = Math.round((v1 - v0) / 1.5), step = (v1 - v0) / bays;
  const facing = (x: number, y: number) => f.kit.heading([f.dir[0] * x + f.n[0] * y, f.dir[1] * x + f.n[1] * y]);
  // Glass as a front has it, four panes up the slope, some of them bright.
  const glass = (seed: number): Paint => ({ hex: 4 + 32 * 2 + 1024 * seed + 4194304, skin: "glass" });
  for (let i = 0; i < bays; i += 2) {
    const [a, b] = [v0 + i * step, Math.min(v1, v0 + (i + 2) * step)], seed = Math.floor(f.kit.random() * 256);
    f.quad([[u1, b, lo], [u1, a, lo], [mid, a, hi], [mid, b, hi]], glass(seed), facing(1, 0), [[0, 0], [2, 0], [2, 4], [0, 4]]);
    f.quad([[u0, a, lo], [u0, b, lo], [mid, b, hi], [mid, a, hi]], glass(255 - seed), facing(-1, 0), [[0, 0], [2, 0], [2, 4], [0, 4]]);
  }
  for (const [v, y] of [[v1, 1], [v0, -1]]) {
    const ends: [number, number, number][] = [[u0, v, lo], [u1, v, lo], [mid, v, hi], [mid, v, hi]];
    f.quad(y > 0 ? ends : [ends[1], ends[0], ends[2], ends[3]], glass(60), facing(0, y), [[0, 0], [2, 0], [1, 4], [1, 4]]);
  }
  // Rafters, purlins and the ridge.
  const slope = (u: number) => lo + ((hi - lo) * (mid - Math.abs(u - mid) - u0)) / (mid - u0);
  for (let i = 0; i <= bays; i++) {
    const v = v0 + i * step, wide = i % 5 ? 0.04 : 0.1;
    for (const u of [u0, u1]) {
      const y = u < mid ? facing(-1, 0) : facing(1, 0), p = u < mid ? [v - wide, v + wide] : [v + wide, v - wide];
      f.quad([[u, p[0], lo + 0.1], [u, p[1], lo + 0.1], [mid, p[1], hi + 0.1], [mid, p[0], hi + 0.1]], steel, y, [[0, 0], [0.1, 0], [0.1, 9], [0, 9]]);
    }
  }
  for (const t of [0.33, 0.66]) for (const s of [-1, 1]) {
    const u = mid + s * (mid - u0) * t;
    f.block(u - 0.05, u + 0.05, slope(u) - 0.05, slope(u) + 0.12, v0, v1, steel);
  }
  f.block(mid - 0.16, mid + 0.16, hi - 0.05, hi + 0.22, v0 - 0.1, v1 + 0.1, steel);
}
