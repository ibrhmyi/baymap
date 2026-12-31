import type { Design } from "./oldDesigns";
import type { Front, Kit, Paint } from "./oldFronts";
import { metal, stone } from "./oldPaint";

/**
 * 430 California Street, the Bank of California Tower, Anshen & Allen, 1967.
 * Documented by photographs, a plan and an elevation in the city's case file
 * 2020-010710CUA: twenty-one storeys of precast concrete, bands of it slotted
 * like the flutes of the old bank's columns between ribbons of dark glass; the
 * lowest band twice as tall and flaring out at its foot; a plain coursed shaft
 * that parts the front and rises over the roof; and a wing that starts over
 * the roof of the bank next door and hangs out above it. Guesses: how far the
 * wing hangs out, the walls towards Leidesdorff Street, where the lifts are,
 * and every shade. The storeys keep the map's even grid.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2020-010710CUA.pdf
 */
const PANEL = 2.1;

/** A length of wall `v` metres out, and how its ends run on as it stands out further. */
type Run = { f: Front; from: number; to: number; v: number; l: number; r: number };

function tower(kit: Kit) {
  const cast = stone(0xb3aea3), plain = stone(0xa8a49a), pale = stone(0xc2beb3), slot = stone(0x66635c), joint = stone(0x8a867d), dark = metal(0x23282b), steel = metal(0x4b5052), garden = stone(0x7b776e);
  // Opened, the bands thin out and the wing draws in to the offices' own
  // walls, or they would hide which storey is lit.
  const [W, reach, low, high] = kit.bare ? [0.32, 0.32, 0.55, 2.5] : [0.5, 6.3, 0.75, 2.1];
  const s = kit.storey, sill = (k: number) => k * s + low, head = (k: number) => k * s + high, rim = kit.deck + 1.1;

  const at = ({ from, to, l, r }: Run, out: number) => [from - out * l, to + out * r] as const;
  const strip = (run: Run, lo: number, hi: number, out: number, paint: Paint) => run.f.rect(...at(run, out), lo, hi, run.v + out, paint);
  const ledge = (run: Run, z: number, a: number, b: number, paint: Paint, up: boolean) => {
    const [[p, q], [t, u]] = [at(run, a), at(run, b)];
    run.f.quad([[p, run.v + a, z], [q, run.v + a, z], [u, run.v + b, z], [t, run.v + b, z]], paint, up ? 7 : 8, [[p, a], [q, a], [u, b], [t, b]]);
  };
  /** A band of slotted concrete; `flare` is how far its foot turns out. */
  const band = (run: Run, lo: number, hi: number, flare = 0) => {
    const { f, from, to, v } = run, panels = Math.max(1, Math.round((to - from) / PANEL)), step = (to - from) / panels;
    const curve = flare ? 3.4 : 0, bend = 5;
    const out = (z: number) => W + (z < lo + curve ? flare * ((lo + curve - z) / curve) ** 2.2 : 0);
    strip(run, lo + curve, hi, W, cast);
    for (let i = 0; i < bend && flare; i++) {
      const [y, z] = [lo + (curve * i) / bend, lo + (curve * (i + 1)) / bend], [a, b] = at(run, out(y)), [c, d] = at(run, out(z));
      f.quad([[a, v + out(y), y], [b, v + out(y), y], [d, v + out(z), z], [c, v + out(z), z]], i ? cast : pale, kit.heading(f.n), [[a, y], [b, y], [d, z], [c, z]]);
    }
    ledge(run, hi, 0.1, W, pale, true);
    if (flare) {
      const [a, b] = [W + flare, W + flare - 0.75];
      strip(run, lo - 0.12, lo, a, pale);
      const [[p, q], [t, u]] = [at(run, a), at(run, b)];
      f.quad([[t, v + b, lo - 0.85], [u, v + b, lo - 0.85], [q, v + a, lo - 0.12], [p, v + a, lo - 0.12]], plain, kit.heading(f.n), [[t, 0], [u, 0], [q, 1], [p, 1]]);
      ledge(run, lo - 0.85, 0.1, b, slot, false);
    } else ledge(run, lo, 0.1, W, slot, false);
    for (let k = 0; k < panels; k++) {
      const u = from + k * step;
      if (k) f.rect(u - 0.025, u + 0.025, lo + curve, hi, v + W + 0.015, joint);
      for (let i = 0; i < 5; i++) {
        const x = u + step * (0.14 + 0.18 * i), from = lo + (flare ? 1.6 : 0.24), to = hi - 0.24 - 0.12 * ((i + k) % 2);
        f.rect(x - 0.075, x + 0.075, from + (flare ? 1.8 : 0), to, v + W + 0.015, slot);
        // The slots run on down the flare and close.
        if (flare) for (let j = 0; j < 3; j++) {
          const [y, z] = [from + 0.6 * j, from + 0.6 * (j + 1)], [a, b] = [0.03 + 0.045 * j / 3, 0.03 + 0.045 * (j + 1) / 3];
          f.quad([[x - a, v + out(y) + 0.02, y], [x + a, v + out(y) + 0.02, y], [x + b, v + out(z) + 0.02, z], [x - b, v + out(z) + 0.02, z]], slot, kit.heading(f.n), [[0, 0], [0.1, 0], [0.1, 0.6], [0, 0.6]]);
        }
      }
    }
  };
  /** Ribbons of glass from storey `low` up, the bands between, and the top. */
  const office = (run: Run, first: number, foot: number) => {
    const { f, from, to, v } = run, rooms = Math.max(1, Math.round((to - from) / (2 * PANEL)));
    const [a, b] = at(run, 0.1);
    band(run, foot, sill(first), 0.7);
    for (let k = first; k < kit.floors; k++) {
      // One storey for machines, behind louvres.
      if (k === first + 1 && first < 5) f.rect(a, b, sill(k), head(k), v + 0.1, dark);
      else for (let i = 0; i < rooms; i++) f.glaze({ u: a + ((b - a) * i) / rooms, w: (b - a) / rooms, lo: sill(k), hi: head(k), back: v + 0.1, sash: { cols: b - a < 3 ? 1 : 4, rows: 1 } });
      band(run, head(k), k < kit.floors - 1 ? sill(k + 1) : rim);
    }
    strip(run, rim, rim + 0.22, W + 0.22, pale);
    ledge(run, rim + 0.22, -0.3, W + 0.22, pale, true);
    ledge(run, rim, W, W + 0.22, slot, false);
    const [c, d] = at(run, -0.3);
    f.quad([[c, v - 0.3, kit.deck], [d, v - 0.3, kit.deck], [d, v - 0.3, rim + 0.22], [c, v - 0.3, rim + 0.22]], plain, kit.heading([-f.n[0], -f.n[1]]), [[c, 0], [d, 0], [d, 1], [c, 1]]);
  };
  /** Plain concrete in courses, up past the roof. */
  const shaft = (f: Front, from: number, to: number, v: number, top: number, lo = -1.2) => {
    f.rect(from, to, lo, top, v, plain);
    for (let z = 0.64; z < top - 0.2; z += 0.64) if (z > lo) f.rect(from, to, z, z + 0.03, v + 0.012, joint);
    const n = Math.round((to - from) / 1.6);
    for (let k = 1; k < n; k++) f.rect(from + ((to - from) * k) / n - 0.015, from + ((to - from) * k) / n + 0.015, 0, top, v + 0.012, joint);
  };
  /** The street storey: glass well under the flare, on steel. */
  const lobby = (f: Front, from: number, to: number, doors: number[]) => {
    const n = Math.round((to - from) / PANEL);
    f.rect(from, to, 4.2, 4.6, 0.12, plain);
    f.glaze({ u: from, w: to - from, lo: 0.15, hi: 4.2, back: 0.1, sash: { cols: n, rows: 2, shop: true } });
    for (let k = 0; k <= n; k++) f.block(from + ((to - from) * k) / n - 0.05, from + ((to - from) * k) / n + 0.05, 0, 4.2, 0.1, 0.26, steel);
    f.block(from, to, -0.4, 0.15, 0.1, 0.24, dark);
    for (const u of doors) {
      f.block(u - 1.15, u + 1.15, 2.7, 3, 0.1, 0.55, steel);
      for (const x of [-1.15, 0, 1.15]) f.block(u + x - 0.07, u + x + 0.07, 0, 2.7, 0.1, 0.5, steel);
    }
  };

  const [south, step, face, east] = [3, 4, 5, 6].map((i) => kit.fronts[i]), peak = kit.top + 6.4;
  const over = [face.right, step.left, step.right];
  for (const f of kit.fronts) {
    const i = kit.fronts.indexOf(f), run: Run = { f, from: 0, to: f.span, v: 0, l: f.left, r: f.right };
    if (f === face) shaft(f, 0, f.span + W * over[0], W, peak);
    else if (f === step) {
      office({ ...run, r: 0, to: f.span - W }, 3, 5.2);
      shaft(f, 0, f.span, 0.12, 5);
    } else if (f === east) {
      // The shaft, the glass over the bank's roof, and the wing hanging out above it.
      const deep = 4.6;
      shaft(f, -W, deep, W, peak);
      f.rect(deep, f.span, -1.2, 21.6, 0.12, garden);
      f.side(f.span, -1, 0.12, -1.2, 25, garden, 1);
      f.glaze({ u: deep, w: f.span - deep, lo: 21.6, hi: 25, back: 0.12, sash: { cols: 24, rows: 2, shop: true } });
      const wing = (a: [number, number], b: [number, number], l: number, r: number) => {
        const side = f.facet(a, b);
        office({ f: side, from: 0, to: side.span, v: 0, l, r }, 8, 25.6);
      };
      const [a, b, out] = [deep + W, f.span - W, reach - W];
      if (kit.bare) office({ f, from: deep, to: f.span, v: 0, l: 0, r: 1 }, 8, 25.6);
      else {
        wing([a, 0], [a, out], 0, 1);
        wing([a, out], [b, out], 1, 1);
        wing([b, out], [b, 0], 1, 0);
        f.flat(deep, f.span, 0, reach, kit.deck + 0.02, garden);
        f.flat(deep, f.span, 0, reach, 24.8, plain, false);
      }
    } else if (i >= 11 || i === 0) {
      // The lifts.
      shaft(f, ...f.ends(W), W, rim);
      f.parapet(W, kit.deck, rim, 0.4, plain, pale);
    } else {
      if (f.span > 3) lobby(f, 0, f.span, f === south ? [6.3, 17.9] : []);
      else f.rect(0, f.span, -1.2, 4.6, 0.12, plain);
      office(run, 3, 5.2);
    }
  }
  // The shaft over the roof, and the wall that runs back from it to the lifts:
  // as tall in truth, but kept low here to leave the sign on the roof in view.
  kit.solid(face, [-0.2, face.span + W], [-4, W], kit.deck, peak, plain, garden);
  kit.solid(face, [-22, -0.2], [-4, 0], kit.deck, kit.deck + 2, plain, garden);
}

export const california430: Record<string, Design> = { "b-430-california-st": { floors: 22, build: tower } };
