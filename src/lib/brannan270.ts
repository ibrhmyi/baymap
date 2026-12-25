import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { metal, stone, tarred } from "./oldPaint";

/**
 * 270 Brannan, Brex's, by Pfau Long, 2016. Documented: to Brannan Street
 * windows of aluminium curtain wall alternate with cladding of terracotta; to
 * De Boom Street terracotta below and two storeys of curtain wall over it;
 * horizontal ceramic baguettes cross the glass of the base and half screen its
 * second storey; the terracotta is Alphaton in Natural Red and Oxide Red; the
 * mass to Brannan has five storeys, the one behind seven. The survey runs the
 * whole block straight up, so the lower five stand forward here instead.
 * Guesses: the bays, which panel has which red, the size of the baguettes, the
 * doors and their canopy, the walls between, the exact shades. The glass roof
 * of its court is in brannanCourt.ts.
 * https://shildan.com/270-brannan/
 * https://commissions.sfplanning.org/hpcpackets/2012.0799A.pdf
 * https://www.thorntontomasetti.com/project/270-brannan
 */
const reds = [stone(0x9c5b45), stone(0x7f4637)], slot = metal(0x3a3230), frame = metal(0x8b9093), dark = metal(0x2c2f31), rods = stone(0x8f6a56);

function brannan(kit: Kit) {
  const S = kit.storey, n = kit.floors, low = 5, B = 0.95, U = 0.4, C = 0.28, rim = kit.deck + 0.35, ledge = low * S;
  // The court's own walls stay flat, clear of its glass roof.
  const court = (f: Front) => (f.faces(315, 12) && f.span > 20) || (f.faces(44, 12) && f.span > 13 && f.span < 15);
  const outer = kit.fronts.filter((f) => !court(f));
  kit.square(outer, B);
  const pane = (u: number, w: number, lo: number, hi: number, back: number, cols: number, shop = false): Hole => ({ u, w, lo, hi, back, sash: { cols, rows: 2, shop } });
  for (const f of kit.fronts) {
    if (!outer.includes(f)) {
      const bays = Math.round(f.span / 3), bay = f.span / bays;
      for (let i = 0; i < n; i++) f.wall(i ? i * S : -1.2, (i + 1) * S, C, i < low ? reds[0] : frame, Array.from({ length: bays }, (_, k) => pane(k * bay + 0.2, bay - 0.4, (i + (i ? 0.2 : 0)) * S, (i + 0.86) * S, 0.12, 2, !i)));
      f.wall(kit.top, rim, C, frame);
      f.parapet(C, kit.top, rim, 0.4, frame, tarred);
      continue;
    }
    const street = f.faces(134, 15) && f.span > 30, back = f.faces(315, 15) && f.span > 10;
    const bays = Math.max(1, Math.round(f.span / (street || back ? 4.6 : 6.4))), bay = f.span / bays, w = bay * (street || back ? 0.6 : 0.36), door = street ? Math.floor(bays / 2) : -1;
    if (f.span < 3.2) f.wall(-1.2, ledge, B, reds[0]);
    else for (let i = 0; i < low; i++) {
      const z = i * S, screen = street || back;
      // Glass and terracotta change places from one storey to the next.
      const shift = i > 1 && screen ? (i % 2 ? 1 : -1) * bay * 0.09 : 0;
      const holes = Array.from({ length: bays }, (_, k) => (i || screen
        ? pane((k + 0.5) * bay - w / 2 + shift, w, z + (i ? 0.1 : k === door ? 0 : 0.06) * S, z + 0.9 * S, B - 0.32, 2, !i) : null)).filter((hole) => hole !== null);
      f.wall(i ? z : -1.2, z + S, B, slot, holes);
      const [left, right] = f.ends(B), edges = [left, ...holes.flatMap(({ u }) => [u, u + w]), right];
      for (let k = 0; k < edges.length; k += 2) {
        // Planks of terracotta, a dark joint between each and the next.
        const red = reds[(k / 2 + i * 2 + (k * i) % 3) % 2], from = i ? z : -1.2, planks = 4, step = (z + S - from) / planks;
        for (let j = 0; j < planks; j++) f.block(edges[k] + (k ? 0.03 : 0), edges[k + 1] - (k + 2 < edges.length ? 0.03 : 0), from + j * step + 0.03, from + (j + 1) * step - 0.03, B, B + 0.06, red);
      }
      if (kit.bare) continue;
      for (const { u, lo, hi } of holes) {
        f.block(u + w / 2 - 0.05, u + w / 2 + 0.05, lo, hi, B - 0.3, B - 0.1, frame);
        if (!screen) continue;
        // Baguettes over the second storey's glass.
        if (i === 1) for (let j = 0; j < 7; j++) f.block(u - 0.12, u + w + 0.12, lo + 0.12 + j * 0.42, lo + 0.23 + j * 0.42, B + 0.1, B + 0.2, rods);
      }
    }
    f.wall(ledge, ledge + 0.5, B, reds[1]);
    f.close(B, -1.2, ledge + 0.5, reds[1]);
    f.parapet(B, ledge, ledge + 0.5, 0.28, reds[1], dark);
    f.flat(0, 0, U, B - 0.28, ledge + 0.08, tarred, true, true);
    // Two storeys of curtain wall over it.
    const lights = Math.max(1, Math.round(f.span / 1.7)), light = f.span / lights;
    for (let i = low; i < n; i++) f.wall(i * S, (i + 1) * S, U, frame, Array.from({ length: lights }, (_, k) => pane(k * light + 0.05, light - 0.1, (i + 0.06) * S, (i + 0.9) * S, 0.24, 1)));
    f.wall(kit.top, rim, U, frame);
    f.close(U, ledge, rim, frame);
    f.parapet(U, kit.top, rim, 0.3, frame, tarred);
    if (door >= 0) {
      const u = (door + 0.5) * bay;
      f.block(u - w / 2 - 0.4, u + w / 2 + 0.4, 0.92 * S - 0.05, 0.92 * S + 0.17, B + 0.06, B + 1.7, dark);
    }
  }
}

export const brannan270: Record<string, Design> = { "b-270-brannan-st": { floors: 7, build: brannan } };
