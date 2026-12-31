import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/**
 * 144 Townsend Street, 1922, by H. C. Baumann: a three-storey concrete
 * warehouse in the South End district. The city's case file 2015-017998OFA
 * names its scored stucco, steel sash and box cornice, and its photographs of
 * 2016 show the front: four bays in olive paint, white sash, panels with a
 * diamond between two squares, three roll-up doors in orange, the office door
 * in the fourth bay. Guesses: the shades and the storey heights, the doors
 * still being orange, and the other three walls, which no picture shows.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2015-017998OFA.pdf
 */
const W = 0.34, AHEAD = 0.9, FLOORS = [0, 4.35, 7.6, 10.96];

function townsend(kit: Kit) {
  const wall = stone(0x7c745f), pier = stone(0x8c836b), low = stone(0x585a4e), deep = stone(0x65604f), lozenge = stone(0xa59b7d);
  const orange = metal(0xd9643c), slat = metal(0xb24e2d), door = metal(0x2f322f), pale = metal(0xa9b7b4);
  const z = levels(kit, FLOORS), rim = kit.deck + 0.7;
  for (const face of kit.fronts) {
    if (!face.faces(135, 20) || face.span < 10) {
      face.wall(-1.2, rim, 0.12, wall);
      face.parapet(0.12, kit.top, rim, 0.3, wall, tarred);
      continue;
    }
    // The survey's outline swells at the front's right end, where the
    // photographs show a flat wall: the front stands just ahead of the swelling.
    const f = face.facet([-0.12, AHEAD], [face.span + 0.12, AHEAD]);
    f.stop = [0, 0];
    f.side(0, -AHEAD - 0.12, W, -1.2, rim, wall, -1);
    f.side(f.span, -AHEAD - 0.12, W, -1.2, rim, wall, 1);
    f.flat(0, f.span, -AHEAD - 0.2, W - 0.4, kit.deck + 0.05, tarred);
    const n = 4, bay = f.span / n, w = bay - 1.15, sill = z(FLOORS[1]) + 0.35;
    const mid = (k: number) => (k + 0.5) * bay;
    // Upstairs: a tall window to each bay and floor, set deep between the piers.
    for (const i of [1, 2]) {
      const lo = i === 1 ? sill : z(FLOORS[2]) + 0.95, hi = i === 1 ? z(FLOORS[2]) - 0.25 : z(FLOORS[3]) - 0.05;
      f.wall(i === 1 ? z(FLOORS[1]) : z(FLOORS[2]) - 0.25, i === 1 ? z(FLOORS[2]) - 0.25 : rim, W, wall, Array.from({ length: n }, (_, k): Hole => ({
        u: mid(k) - w / 2, w, lo: i === 1 ? lo : z(FLOORS[2]) - 0.24, hi, back: 0.06 })));
      for (let k = 0; k < n; k++) f.glaze({ u: mid(k) - w / 2, w, lo, hi, back: 0.06, sash: { cols: 12, rows: 5, group: 4, white: true } });
    }
    for (let k = 0; k < n; k++) {
      const a = mid(k) - w / 2, lo = z(FLOORS[2]) - 0.24, hi = z(FLOORS[2]) + 0.95;
      // Three panels under each upper window, a square, a diamond, a square.
      f.rect(a, a + w, lo, hi, 0.2, deep);
      f.flat(a, a + w, 0.06, 0.2, hi, deep);
      f.block(a, a + w, hi - 0.14, hi, 0.2, W + 0.08, wall);
      for (let j = 0; j <= 3; j++) f.block(a + (j * w) / 3 - (j ? 0.05 : 0) - (j === 3 ? 0.05 : 0), a + (j * w) / 3 + (j < 3 ? 0.05 : 0) + (j ? 0 : 0.05), lo, hi - 0.14, 0.2, 0.28, wall);
      for (let j = 0; j < 3; j++) {
        const u = a + ((j + 0.5) * w) / 3, c = (lo + hi) / 2 - 0.05, r = j === 1 ? 0.31 : 0.21;
        const shape: Point[] = j === 1 ? [[u - r, c], [u, c - r], [u + r, c], [u, c + r]] : [[u - r, c - r], [u + r, c - r], [u + r, c + r], [u - r, c + r]];
        f.face(shape, 0.26, lozenge);
      }
      f.block(a - 0.05, a + w + 0.05, sill - 0.12, sill, 0.06, W + 0.12, wall);
    }
    // Scored piers, a shade lighter, up to the cornice.
    for (let k = 0; k <= n; k++) {
      const [p, q] = k === 0 ? [f.ends(W + 0.05)[0], 0.52] : k === n ? [f.span - 0.52, f.ends(W + 0.05)[1]] : [k * bay - 0.52, k * bay + 0.52];
      for (let h = sill, i = 0; h < z(FLOORS[3]) - 0.02; h += 0.62, i++) f.block(p, q, h + (i ? 0.03 : 0), Math.min(h + 0.62, z(FLOORS[3])), W, W + 0.05, pier);
    }
    f.band(z(FLOORS[3]) + 0.3, z(FLOORS[3]) + 0.42, W, W + 0.1, pier);
    // The box cornice.
    f.band(rim - 0.5, rim - 0.32, W, W + 0.3, low);
    f.band(rim - 0.32, rim, W, W + 0.62, pier);
    f.parapet(W, kit.top, rim, 0.4, wall, tarred);

    // The ground floor stands out a little under a belt of its own.
    const G = W + 0.14, head = z(3.25), top = z(FLOORS[1]);
    const holes: Hole[] = [0, 1, 2].map((k) => ({ u: mid(k) - w / 2, w, lo: 0, hi: head, back: 0.08, fill: orange }));
    holes.push({ u: mid(3) - 0.55, w: 1.75, lo: 0, hi: z(2.95), back: 0.02, fill: door });
    f.wall(-1.2, top, G, low, holes);
    f.side(0, W, G, -1.2, top, low, -1);
    f.side(f.span, W, G, -1.2, top, low, 1);
    f.band(top - 0.42, top - 0.26, G, G + 0.1, low);
    f.band(top, top + 0.16, W, G + 0.22, low);
    for (const k of [0, 1, 2]) {
      const a = mid(k) - w / 2;
      f.block(a, a + w, head, head + 0.68, G, G + 0.03, deep);
      for (let h = 0.16; h < head - 0.05; h += 0.17) f.block(a, a + w, h, h + 0.035, 0.08, 0.115, slat);
      for (const u of [a - 0.9, a + w]) f.block(Math.max(u, f.ends(G)[0]), u + 0.9, -1.2, 0.32, G, G + 0.28, low);
    }
    // A wicket in the first door; glass leaves, a transom and the recess in the last bay.
    const a = mid(0) - w / 2;
    f.block(a + 0.1, a + 1.05, 0.02, 2.15, 0.115, 0.16, orange);
    f.block(a + 0.9, a + 0.98, 1, 1.15, 0.16, 0.2, door);
    if (!kit.bare) {
      const u = mid(3) - 0.55;
      for (const p of [u + 0.1, u + 0.92]) f.rect(p, p + 0.73, 0.12, 2.1, 0.05, pale);
      f.glaze({ u: u + 0.08, w: 1.59, lo: 2.2, hi: z(2.9), back: 0.06, sash: { cols: 2, rows: 1, shop: true } });
      f.block(u + 0.77, u + 0.81, 0.9, 1.3, 0.05, 0.13, metal(0xc8c9c4));
    }
    f.block(mid(3) - 1.65, mid(3) + w / 2, z(3.05), z(3.05) + 0.09, G, G + 0.09, deep);
  }
}

export const townsend144Design: Record<string, Design> = { "b-144-townsend-st": { floors: 3, build: townsend } };
