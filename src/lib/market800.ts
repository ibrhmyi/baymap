import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { levels, metal, stone, tarred, teeth } from "./oldPaint";

/**
 * 800 Market Street, 1908, where Ellis Street runs into Market: the city's case
 * file 2019-014033CUA gives its year, its eight storeys and its first use, a
 * bank with offices, and two photographs show it from both ways along Market.
 * Seven bays and a blank end piece, a round tower on the corner, bowed and
 * fluted panels under every window, a ribbed parapet, dark glass on the second
 * floor, pale granite piers between the shops, a drum over the corner door.
 * Guesses: the shades, the storey heights, and Ellis Street, drawn like Market
 * with five bays, as only a corner of it is in view. The upright sign and the
 * shops' names are left out, as tenants change.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2019-014033CUA.pdf
 */
const W = 0.34, FLOORS = [0, 5.7, 9.3, 12.8, 16.3, 19.8, 23.3, 26.8, 30.21];

function market(kit: Kit) {
  const body = stone(0xada595), rib = stone(0xbdb5a4), light = stone(0xc6bfae), under = stone(0x7d776b), granite = stone(0xc3c0b8);
  const black = metal(0x25272a), steel = metal(0x4a4d50), frame = metal(0xb9ae98), glass = metal(0x9fb0b0);
  const z = levels(kit, FLOORS), rim = kit.deck + 0.95, last = FLOORS.length - 2;
  const tower = kit.fronts.filter((f) => f.span < 4 && f.span > 3), long = kit.fronts.filter((f) => f.span > 25 && !f.faces(262, 20));
  const streets = kit.fronts.filter((f) => tower.includes(f) || long.includes(f) || (f.faces(345, 8) && f.span < 10));

  /** A panel that swells out from the wall, fluted, with its foot in shadow. */
  const bowed = (f: Front, u: number, w: number, lo: number, hi: number, v: number, out: number) => {
    const n = 4, at = (i: number): Point => { const t = (2 * i) / n - 1; return [u + (w * i) / n, v + out * (1 - t * t)]; };
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i), at(i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]), s = -(b[1] - a[1]) / long, c = (b[0] - a[0]) / long;
      const turn = kit.heading([f.dir[0] * s + f.n[0] * c, f.dir[1] * s + f.n[1] * c]);
      const strip = (p: number, q: number, z0: number, z1: number, off: number, paint: Paint) => {
        const x = (t: number, h: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t + s * off, a[1] + (b[1] - a[1]) * t + c * off, h];
        f.quad([x(p, z0), x(q, z0), x(q, z1), x(p, z1)], paint, turn, [[p, z0], [q, z0], [q, z1], [p, z1]]);
      };
      strip(0, 1, lo, hi, 0, rib);
      for (const t of [0.25, 0.75]) strip(t - 0.11, t + 0.11, lo + 0.12, hi - 0.16, 0.012, under);
      f.quad([[a[0], v, hi], [b[0], v, hi], [b[0], b[1], hi], [a[0], a[1], hi]], light, 7, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      f.quad([[a[0], v, lo], [b[0], v, lo], [b[0], b[1], lo], [a[0], a[1], lo]], under, 8, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  };

  /** Floors three to eight of a stretch of wall, `bays` between piers. */
  const upper = (f: Front, bays: Point[], lights: number) => {
    for (let i = 2; i <= last; i++) {
      const lo = z(FLOORS[i]) + 1.02, hi = z(FLOORS[i]) + 2.95;
      f.wall(z(FLOORS[i]), i === last ? rim : z(FLOORS[i + 1]), W, body, bays.map(([a, b]): Hole => ({ u: a, w: b - a, lo, hi, back: 0.06, sash: { cols: lights, rows: 1, white: true } })));
      for (const [a, b] of bays) {
        const w = (b - a) / lights;
        for (let k = 1; k < lights; k++) f.block(a + k * w - 0.06, a + k * w + 0.06, lo, hi, 0.06, 0.2, frame);
        f.block(a - 0.03, b + 0.03, lo - 0.09, lo, 0.06, W + 0.12, light);
        for (let k = 0; k < lights; k++) bowed(f, a + k * w + 0.03, w - 0.06, lo - 0.98, lo - 0.12, W, lights > 1 ? 0.24 : 0.3);
      }
    }
  };
  /** A pier with a round-shouldered shaft on it, pointed at the top. */
  const shaft = (f: Front, u: number, w: number, lo: number) => {
    const hi = z(FLOORS[last]) + 3.05;
    f.block(u - w / 2, u + w / 2, lo, hi, W, W + 0.12, rib);
    f.block(u - w / 5, u + w / 5, lo, hi + 0.12, W + 0.12, W + 0.26, light);
    f.face([[u - w / 5, hi + 0.12], [u + w / 5, hi + 0.12], [u, hi + 0.5]], W + 0.2, light);
  };

  for (const f of kit.fronts) {
    if (!streets.includes(f)) {
      f.wall(-1.2, rim, W, body);
      f.parapet(W, kit.top, rim, 0.4, body, tarred);
      continue;
    }
    const round = tower.includes(f), broad = long.includes(f), ellis = broad && f.faces(351, 12);
    if (broad) {
      const n = ellis ? 5 : 7, end = ellis ? 0.4 : 4.1, spare = ellis ? 0.6 : 2.6;
      const step = (f.span - end - spare) / n, from = ellis ? spare : end, pier = 0.95;
      const edge = (k: number) => from + k * step, bays = Array.from({ length: n }, (_, k): Point => [edge(k) + pier / 2, edge(k + 1) - pier / 2]);
      upper(f, bays, 3);
      // Second floor: black steel and glass between the piers.
      const belt = z(FLOORS[1]), two = z(FLOORS[2]);
      f.wall(belt, two, W, body, bays.map(([a, b]): Hole => ({ u: a, w: b - a, lo: belt + 0.42, hi: two - 0.1, back: 0.05, sash: { cols: 4, rows: 1, shop: true } })));
      for (const [a, b] of bays) {
        for (const x of [a, b - 0.16]) f.block(x, x + 0.16, belt + 0.42, two - 0.1, 0.05, W + 0.1, black);
        for (let k = 1; k < 4; k++) f.block(a + ((b - a) * k) / 4 - 0.035, a + ((b - a) * k) / 4 + 0.035, belt + 0.42, two - 0.1, 0.05, 0.2, black);
      }
      for (let k = 0; k <= n; k++) shaft(f, edge(k), pier * 0.82, belt + 0.45);
      // Shops: granite piers, dark glass, a thin canopy with a transom over it.
      const head = z(4.55), canopy = z(3.35);
      f.wall(-1.2, belt, W, steel, bays.map(([a, b]): Hole => ({ u: a - 0.08, w: b - a + 0.16, lo: 0.12, hi: head, back: 0.05 })));
      for (const [k, [a, b]] of bays.entries()) {
        f.glaze({ u: a - 0.08, w: b - a + 0.16, lo: 0.12, hi: canopy, back: 0.06, sash: { cols: 4, rows: 1, shop: true } });
        f.glaze({ u: a - 0.08, w: b - a + 0.16, lo: canopy, hi: head, back: 0.06, sash: { cols: 4, rows: 1, shop: true } });
        f.block(a - 0.08, b + 0.08, canopy - 0.06, canopy + 0.03, 0.06, W + 1.15, black);
        if (k % 2) for (const t of [0.36, 0.5, 0.64]) f.block(a + t * (b - a) - 0.05, a + t * (b - a) + 0.05, 0.12, 2.5, 0.06, 0.18, black);
      }
      for (let k = 0; k <= n; k++) f.block(edge(k) - 0.55, edge(k) + 0.55, -1.2, z(5.55), W, W + 0.42, granite);
      for (const [lo, hi, out] of [[-0.75, -0.55, 0.12], [-0.42, -0.2, 0.2], [-0.06, 0.3, 0.32]]) for (let k = 0; k < n; k++)
        f.block(edge(k) + 0.56, edge(k + 1) - 0.56, belt + lo, belt + hi, W, W + out, black);
      if (!ellis) {
        // The blank end piece: joints in the stone, a steel door at the foot.
        for (let i = 2; i <= last + 1; i++) f.block(f.ends(W)[0], end - 0.5, z(FLOORS[i]) - 0.1, z(FLOORS[i]) - 0.04, W, W + 0.03, under);
        f.block(0.7, 2.9, 0, 3, W, W + 0.05, glass);
        f.block(0.1, end - 0.6, belt - 0.75, belt + 0.3, W, W + 0.14, black);
      }
    } else {
      // The round tower: one window to each face, thin shafts between them.
      const s = f.span, w = round ? 1.55 : 1.4, u = round ? s / 2 : 1.7;
      upper(f, [[u - w / 2, u + w / 2]], 1);
      const [a, b] = f.ends(W), belt = z(FLOORS[1]), two = z(FLOORS[2]);
      f.wall(belt, two, W, body, [{ u: u - w / 2, w, lo: belt + 1.1, hi: two - 0.1, back: 0.05, sash: { cols: 1, rows: 1, shop: true } }]);
      f.wall(-1.2, belt, W, steel, [{ u: u - w / 2 - 0.35, w: w + 0.7, lo: 0, hi: z(4.1), back: 0.05, sash: { cols: 2, rows: 2, shop: true } }]);
      for (const [x, y] of [[a, u - w / 2 - 0.22], [u + w / 2 + 0.22, round ? b : u + w / 2 + 0.9]]) {
        f.block(x, y, belt + 1.05, z(FLOORS[last]) + 3.05, W, W + 0.1, rib);
        const c = round ? (x + y) / 2 : x + 0.35;
        f.block(c - 0.12, c + 0.12, belt + 1.05, z(FLOORS[last]) + 3.12, W + 0.1, W + 0.22, light);
      }
    }
    // One cornice and one ribbed parapet run the whole way round.
    const top = z(FLOORS[last]) + 3.08;
    f.band(top, top + 0.18, W, W + 0.2, under);
    f.band(top + 0.18, top + 0.42, W, W + 0.36, rib);
    f.band(top + 0.42, top + 0.7, W, W + 0.62, light);
    f.band(top + 0.7, top + 0.86, W, W + 0.74, light);
    const [a, b] = f.ends(W + 0.2);
    f.band(top + 0.86, rim - 0.2, W, W + 0.2, body);
    teeth(f, a, b, 0.46, 0.17, top + 0.9, rim - 0.26, W + 0.2, W + 0.34, light);
    f.band(rim - 0.2, rim, W, W + 0.42, light);
    f.parapet(W, kit.top, rim, 0.4, body, light);
  }

  // The drum over the corner door.
  kit.square(tower, W);
  for (const f of tower) {
    f.band(z(4.35), z(4.5), W, W + 1.25, glass);
    f.band(z(4.5), z(5.75), W, W + 0.95, steel);
    f.band(z(5.75), z(5.9), W, W + 1.05, black);
  }
}

export const market800Design: Record<string, Design> = { "b-800-market-st": { floors: 8, build: market } };
