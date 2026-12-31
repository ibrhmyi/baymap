import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, boss, brick, levels, metal, stone, tarred, teeth } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter } from "./workshop";

/**
 * The Timothy Hopkins Warehouse, 660 York Street at the corner of 19th: two
 * storeys of brick, 1908, by Henry A. Schulze. The survey records in the city's
 * case file 2010.0485U, printed under 2700 19th Street, describe and show it.
 * On York, sash windows in pairs under low arches picked out in black, tie
 * plates along the floor line, and a taller bay at each end; the north one has
 * a single window over an arched door and a metal skylight on its corner. The
 * north wall is bare and its top steps down. West along 19th stands the one
 * storey brick works of about 1955, with a roll-up door right of its middle.
 * Guesses: the shades, the measures, seven pairs (trees hide some), the south
 * bay, the warehouse's end on 19th, and the back. The map gives both buildings
 * one height, so plain brick fills the space over the low one.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.2, P = 0.32;

function hopkins(kit: Kit) {
  const red = brick(0x87594a), deep = brick(0x784e41), old = brick(0x745147), low = brick(0x8f4c3f), black = metal(0x25272a), green = metal(0x7f918a), rust = metal(0x6b6a5c), side = brick(0x7a5347), steel = metal(0x85888b), sill = stone(0x55504b), coping = metal(0x7c4a3e);
  const z = levels(kit, [0, 4.1, 8]), rim = kit.deck + 0.05;

  /** Sash windows under low black arches. */
  const arched = (f: Front, holes: Hole[]) => holes.forEach((h) => {
    const m = h.u + h.w / 2, r = (h.w * h.w / 4 + 0.0484) / 0.44, spring = h.hi - 0.22;
    archivolt(f, m, h.hi - r, r, r + 0.26, W, 0.09, black, Math.asin(h.w / 2 / r) * 1.12, 4);
    f.block(h.u - 0.05, h.u + h.w + 0.05, h.lo - 0.12, h.lo, W, W + 0.1, sill);
    if (h.fill) return;
    for (const u of [h.u, h.u + h.w - 0.07]) f.block(u, u + 0.07, h.lo, spring, 0.02, 0.15, black);
    f.block(h.u, h.u + h.w, (h.lo + h.hi) / 2 - 0.04, (h.lo + h.hi) / 2 + 0.04, 0.02, 0.15, black);
  });
  const window = (u: number, w: number, lo: number, hi: number): Hole => ({ u: u - w / 2, w, lo: z(lo), hi: z(hi), arch: 0.22, back: 0.02, sash: { cols: 2, rows: 4 } });
  const raise = (f: Front, a: number, b: number, up: number, paint = red) => f.gable([[a, rim + up], [b, rim + up]], rim, W, 0.38, paint, coping);

  const york = (f: Front) => {
    const s = f.span, end = 4.9, n = 7, pitch = (s - 2 * end) / n;
    const pairs = (lo: number, hi: number) => Array.from({ length: n * 2 }, (_, i) => window(end + (Math.floor(i / 2) + 0.5) * pitch + (i % 2 ? 0.75 : -0.75), 1.12, lo, hi));
    const door: Hole = { u: s - end / 2 - 0.95, w: 1.9, lo: 0.02, hi: z(3.15), arch: 0.22, back: 0.02, fill: black };
    const ground = [window(end / 2, 1.2, 0.95, 3.15), ...pairs(0.95, 3.15), door];
    const upper = [window(end / 2, 1.2, 5, 7.3), ...pairs(5, 7.3), window(s - end / 2, 1.2, 5, 7.3)];
    f.wall(-1.2, z(4.1), W, deep, ground);
    f.wall(z(4.1), rim, W, deep, upper);
    arched(f, [...ground, ...upper]);
    // Flat piers between the pairs, and the corbelled head that joins them.
    for (let k = 0; k <= n; k++) {
      const u = end + k * pitch, a = k ? u - 0.75 : 0, b = k < n ? u + 0.75 : s;
      if (k && k < n) f.block(a, b, -1.2, z(7.75), W, P, red);
      else {
        // The end bays: piers at both edges, brick across the top.
        const [x, y] = k ? [u, s] : [0, u];
        for (const p of [x, y - 0.75]) f.block(p, p + 0.75, -1.2, rim, W, P, red);
        f.block(x + 0.75, y - 0.75, z(8), rim, W, P, red);
        raise(f, x, y, 0.95);
        f.block(x, y, rim + 0.62, rim + 0.8, W, W + 0.16, deep);
      }
    }
    f.block(end, s - end, z(7.75), z(8.05), W, P, red);
    teeth(f, end, s - end, 0.42, 0.2, z(7.6), z(7.75), W, P, red);
    f.block(end, s - end, rim - 0.32, rim - 0.12, W, P + 0.06, red);
    for (let k = 0; k < n * 3; k++) boss(f, end + ((k + 0.5) * (s - 2 * end)) / (n * 3), z(4.05), 0.12, W, 0.14, black);
    // A drainpipe where the tall bay begins.
    f.block(s - end - 0.98, s - end - 0.86, 0, rim - 0.4, P, P + 0.12, black);
    f.parapet(W, kit.top, rim, 0.38, deep, coping);
  };

  const nineteenth = (f: Front) => {
    const s = f.span, half = s / 2, c = half + half / 2;
    const door: Hole = { u: half * 0.62, w: 3.3, lo: 0.02, hi: z(3.5), back: 0.02 };
    f.wall(-1.2, z(4.2), W, low, [door], undefined, half);
    shutter(f, door, steel, black);
    f.rect(door.u + door.w - 1, door.u + door.w - 0.08, 0.02, 2.1, 0.06, black);
    f.block(door.u - 0.1, door.u + door.w + 0.1, z(3.5), z(3.85), W, W + 0.4, steel);
    f.block(0, half, z(4.05), z(4.25), W, P + 0.06, low);
    f.wall(z(4.2), rim, W, old, [], undefined, half);
    // The survey's corner bulges here; a pier takes it in.
    f.block(0, 1.9, -1.2, z(4.25), W, 0.7, low);
    f.block(0, 1.9, z(4.25), rim, W, 0.7, old);
    // The end of the warehouse, set out like the other front.
    const rows = [[0.95, 3.15], [5, 7.3]].map(([lo, hi]) => [-4.4, 0, 4.4].map((d) => window(c + d, 1.2, lo, hi)));
    f.wall(-1.2, z(4.1), W, deep, rows[0], half);
    f.wall(z(4.1), rim, W, deep, rows[1], half);
    arched(f, rows.flat());
    for (const u of [half, c - 2.6, c + 1.8, s - 0.8]) f.block(u, u + 0.8, -1.2, z(7.75), W, P, red);
    f.block(half, s, z(7.75), z(8.05), W, P, red);
    f.block(half, s, rim - 0.32, rim - 0.12, W, P + 0.06, red);
    raise(f, s - 4.9, s, 0.95);
    f.parapet(W, kit.top, rim, 0.38, deep, coping);
  };

  const find = (bearing: number) => kit.fronts.find((f) => f.faces(bearing, 20) && f.span > 20);
  const east = find(86), south = find(176), north = find(356);
  const known = kit.fronts.filter((f) => f === east || f === south || f === north);
  kit.square(known, 0.3);
  for (const f of kit.fronts) {
    if (f === east) york(f);
    else if (f === south) nineteenth(f);
    else if (f === north) {
      f.wall(-1.2, rim, W, old);
      raise(f, 0, 4.9, 0.95, old);
      raise(f, 4.9, 10, 0.5, old);
      f.parapet(W, kit.top, rim, 0.38, old, coping);
      // The hipped skylight on the corner, and its ridge.
      if (!kit.bare) {
        kit.solid(f, [0.5, 4.7], [-4.9, -0.7], kit.top, rim + 1.15, rust);
        kit.solid(f, [0.4, 4.8], [-5, -0.6], rim + 1.15, rim + 2, green, green, 1.7);
        kit.solid(f, [2.05, 3.15], [-3.35, -2.25], rim + 1.95, rim + 2.3, rust, tarred, 0.2);
      }
    } else plainBack(f, kit, rim, side);
  }
}

export const hopkinsDesign: Record<string, Design> = { "b-660-york-st": { floors: 2, build: hopkins } };
