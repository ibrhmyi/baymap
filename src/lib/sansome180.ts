import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/**
 * 180 Sansome Street. Street photographs in the city's case file
 * 2016-003404IMP show a tower of tan concrete that overhangs its own base:
 * eight tall narrow windows between bronze glass bays that wrap both corners
 * of Sansome Street, a sloping soffit, a ledge, and two plain storeys with
 * large shop windows; past the southern bay the wall steps back, blank but
 * for a stack of small openings over a canopy. Guesses: the shades, the
 * number of floors above the ledge, sixteen, the shop windows' sizes, the
 * same windows on the side away from the streets, and a blank south wall.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2016-003404IMP.pdf
 */
const W = 0.85, BASE = 10.6, BAY = 2.7;

function sansome(kit: Kit) {
  const tan = stone(0xb0a48e), pale = stone(0xbdb19b), line = stone(0x8d806c), bronze = metal(0x3b3026), sill = metal(0x6e604f), dark = metal(0x1f1f20), lamp = stone(0xd8ccb4), steel = metal(0x4a4845);
  const count = 16, per = (kit.top - BASE - 0.6) / count, up = (i: number) => BASE + 0.6 + i * per;
  const z = levels(kit, [0, ...Array.from({ length: count + 1 }, (_, i) => up(i))]), rim = kit.deck + 0.7;
  const joints = (f: Front, a: number, b: number, v: number, from: number) => {
    for (let i = from; i <= count; i++) f.rect(a, b, z(up(i)), z(up(i)) + 0.05, v + 0.02, line);
  };
  /** The overhanging tower; a glass bay at either end where one turns the corner. */
  const tower = (f: Front, n: number, left: boolean, right: boolean) => {
    const [a, b] = f.ends(W), [c, d] = f.ends(W - 0.12);
    const u0 = left ? BAY : 1.1, u1 = f.span - (right ? BAY : 1.1), step = (u1 - u0) / n, w = step * 0.52;
    for (let i = 0; i < count; i++) {
      const lo = z(up(i)), hi = z(up(i + 1)), s = lo + (hi - lo) * 0.2, h = lo + (hi - lo) * 0.86;
      const holes: Hole[] = Array.from({ length: n }, (_, k) => ({ u: u0 + (k + 0.5) * step - w / 2, w, lo: s, hi: h, back: W - 0.34, sash: { cols: 1, rows: 1 } }));
      f.wall(lo, hi, W, tan, holes, left ? BAY : a, right ? f.span - BAY : b);
      for (const [on, p, q, x, y] of [[left, c, BAY, a, BAY], [right, f.span - BAY, d, f.span - BAY, b]] as const) {
        if (!on) continue;
        f.rect(x, y, lo, s, W, tan);
        f.rect(x, y, h, hi, W, tan);
        f.glaze({ u: p, w: q - p, lo: s, hi: h, back: W - 0.12, sash: { cols: 2, rows: 1 } });
        f.flat(x, y, W - 0.12, W, s, sill);
        f.side(p === c ? BAY : f.span - BAY, W - 0.12, W, s, h, tan, p === c ? -1 : 1);
        // The post at the corner itself.
        const [e, g] = p === c ? [a, a + 0.09] : [b - 0.09, b];
        f.rect(e, g, s, h, W, bronze);
      }
    }
    joints(f, a, b, W, 1);
    f.wall(z(up(count)), rim, W, tan);
    // Shallow ribs between the windows, the height of the tower.
    for (let k = 1; k < n; k++) f.rect(u0 + k * step - 0.03, u0 + k * step + 0.03, z(up(0)), rim, W + 0.03, line);
    // The soffit slopes back to the wall over a ledge with a row of lamps.
    const [p, q] = f.ends(0.12), top = z(up(0)), foot = top - 0.95;
    f.quad([[p, 0.12, foot], [q, 0.12, foot], [b, W, top], [a, W, top]], pale, 8, [[p, 0], [q, 0], [b, 1], [a, 1]]);
    f.band(foot - 0.75, foot - 0.45, 0.12, 0.62, pale);
    f.rect(p, q, foot - 0.45, foot, 0.14, dark);
    const lamps = Math.round(f.span / 3.2);
    for (let k = 0; k < lamps; k++) f.block(((k + 0.5) * f.span) / lamps - 0.11, ((k + 0.5) * f.span) / lamps + 0.11, foot - 0.45, foot - 0.22, 0.14, 0.42, lamp);
    return foot - 0.75;
  };
  const shops = (f: Front, head: number, at: [number, number][]) => {
    f.wall(-1.2, head, 0.12, pale, at.map(([u, w]): Hole => ({ u, w, lo: 0.35, hi: 4.9, back: 0.03, sash: { cols: 3, rows: 2, shop: true } })));
    for (const [u, w] of at) {
      f.block(u - 0.12, u, 0.23, 5.02, 0.12, 0.24, dark);
      f.block(u + w, u + w + 0.12, 0.23, 5.02, 0.12, 0.24, dark);
      f.block(u, u + w, 4.9, 5.02, 0.12, 0.24, dark);
    }
    const [a, b] = f.ends(0.14);
    for (const h of [5.6, 7.4]) f.rect(a, b, h, h + 0.04, 0.14, line);
  };
  for (const f of kit.fronts) {
    if (f.faces(262, 15) && f.span > 12) {
      const head = tower(f, 8, true, true);
      shops(f, head, [[1.6, 4.4], [9.6, 4.4], [17.6, 4.4]]);
    } else if (f.faces(352, 15) && f.span > 12) {
      const head = tower(f, 8, false, true);
      shops(f, head, [[2, 4.4], [9.4, 4.4], [16.8, 4.4]]);
    } else if (f.faces(171, 15) && f.span < 5) {
      // Round the corner of the southern bay, back to the set-back wall.
      const [a, b] = f.ends(W), c = f.ends(W - 0.12)[0], end = f.right < 0 ? f.span : b;
      for (let i = 0; i < count; i++) {
        const lo = z(up(i)), hi = z(up(i + 1)), s = lo + (hi - lo) * 0.2, h = lo + (hi - lo) * 0.86;
        f.rect(a, end, lo, s, W, tan); f.rect(a, end, h, hi, W, tan);
        f.glaze({ u: c, w: end - 0.5 - c, lo: s, hi: h, back: W - 0.12, sash: { cols: 2, rows: 1 } });
        f.rect(a, a + 0.09, s, h, W, bronze);
        f.rect(end - 0.5, end, s, h, W, tan);
      }
      f.rect(a, end, z(up(count)), rim, W, tan);
      const top = z(up(0)), p = f.ends(0.12)[0];
      f.quad([[p, 0.12, top - 0.95], [end, 0.12, top - 0.95], [end, W, top], [a, W, top]], pale, 8, [[0, 0], [1, 0], [1, 1], [0, 1]]);
      f.rect(p, end, -1.2, top - 0.95, 0.12, pale);
    } else if (f.faces(261, 15)) {
      // The set-back end, with its stack of openings and a steel canopy.
      const m = f.span * 0.52;
      for (let i = 0; i < count; i++) f.wall(z(up(i)), z(up(i + 1)), 0.2, tan, [{ u: m - 0.7, w: 1.4, lo: z(up(i)) + 0.9, hi: z(up(i)) + per * 0.8, back: 0.04, fill: dark }]);
      f.wall(z(up(count)), rim, 0.2, tan);
      f.wall(-1.2, z(up(0)), 0.2, pale, [{ u: m - 1.5, w: 3, lo: 0, hi: 3.2, back: 0.04, fill: dark }]);
      f.block(m - 2.2, m + 2.2, 4.1, 4.28, 0.2, 2.7, steel);
      for (const u of [m - 1.8, m + 1.7]) f.bar(u, 4.28, u + 0.1, 5.6, 0.08, 0.2, 0.28, steel);
      joints(f, 0, f.span, 0.2, 0);
    } else if (f.faces(81, 15) && f.span > 12) {
      f.wall(-1.2, z(up(3)), 0.2, tan);
      for (let i = 3; i < count; i++) f.wall(z(up(i)), z(up(i + 1)), 0.2, tan, Array.from({ length: 9 }, (_, k): Hole => (
        { u: ((k + 0.5) * f.span) / 9 - 0.6, w: 1.2, lo: z(up(i)) + per * 0.2, hi: z(up(i)) + per * 0.86, back: 0.03, sash: { cols: 1, rows: 1 } })));
      f.wall(z(up(count)), rim, 0.2, tan);
      joints(f, 0, f.span, 0.2, 1);
    } else {
      f.wall(-1.2, rim, 0.2, tan);
      joints(f, 0, f.span, 0.2, 0);
    }
    f.parapet(0.2, kit.top, rim, 0.35, tan, tarred);
  }
}

export const sansome180Design: Record<string, Design> = { "b-180-sansome-st": { floors: 18, build: sansome } };
