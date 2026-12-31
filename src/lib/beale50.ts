import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/**
 * 50 Beale Street, SOM, 1967, 24 storeys. Two street photographs in the city's
 * case file 2019-005402CUA show its bronze anodized aluminum up close: a rib
 * about every 1.6 m from the second floor up, a low pane under each window,
 * flat panels between floors, and on Mission Street a blank stretch between
 * two stacks of louvers over the service doors, with the lobby glass set back
 * to its left. Guesses: the shades, how many ribs, the other two sides, and
 * the ground floor on Beale Street, which stood behind hoardings in 2019.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2019-005402CUA.pdf
 */
const W = 0.4, RIB = 0.34, FIRST = 5.6;

function beale(kit: Kit) {
  const bronze = metal(0x51473d), rib = metal(0x3c342d), shade = metal(0x2c2621), seam = metal(0x3b332c), frame = metal(0x6f6254), slat = metal(0x54483d), pave = stone(0x55504a);
  const count = 23, per = (kit.top - FIRST) / count, floor = (i: number) => FIRST + i * per;
  const z = levels(kit, [0, ...Array.from({ length: count + 1 }, (_, i) => floor(i))]), rim = kit.deck + 0.9;
  const kindOf = (mission: boolean, k: number) => (!mission || k < 9 || k > 15 ? "glass" : k === 9 || k === 15 ? "vent" : "blank");

  /** A stretch of set-back ground floor: glass in heavy frames. */
  const open = (f: Front, a: number, b: number, panes: number) => {
    f.glaze({ u: a, w: b - a, lo: 0.15, hi: 2.75, back: 0.04, sash: { cols: panes, rows: 1, shop: true } });
    f.glaze({ u: a, w: b - a, lo: 2.75, hi: 4.2, back: 0.04, sash: { cols: panes, rows: 1, shop: true } });
    f.rect(a, b, -1.2, 0.15, 0.05, pave);
    f.block(a, b, 2.68, 2.82, 0.04, 0.14, frame);
    f.flat(a, b, 0.04, W, 4.2, shade, false);
    f.side(a, 0.04, W, -1.2, 4.2, shade, 1);
    f.side(b, 0.04, W, -1.2, 4.2, shade, -1);
  };

  for (const f of kit.fronts) {
    const n = Math.round(f.span / 1.6), bay = f.span / n, mission = f.faces(135, 20), street = mission || f.faces(44, 20), [a, b] = f.ends(W);
    // Upstairs: rooms of four windows, cut short where the wall is blank.
    const runs: [number, number, string][] = [];
    for (let k = 0; k < n; k++) {
      const kind = kindOf(mission, k), last = runs[runs.length - 1];
      if (last && last[2] === kind && (kind === "blank" || last[1] - last[0] < 4)) last[1] = k + 1;
      else runs.push([k, k + 1, kind]);
    }
    for (let i = 0; i < count; i++) {
      const lo = z(floor(i)), hi = z(floor(i + 1)), sill = lo + (i ? 0.55 : 0.9), head = hi - (i === count - 1 ? 0.15 : 0.75);
      f.rect(a, b, i ? lo : 4.2, sill, W, bronze);
      f.rect(a, b, head, i === count - 1 ? rim : hi, W, bronze);
      f.rect(a, 0.2, sill, head, W, bronze);
      f.rect(f.span - 0.2, b, sill, head, W, bronze);
      f.side(0.2, W - 0.1, W, sill, head, shade, 1);
      f.side(f.span - 0.2, W - 0.1, W, sill, head, shade, -1);
      for (const [p, q, kind] of runs) {
        const u0 = Math.max(0.2, p * bay), u1 = Math.min(f.span - 0.2, q * bay);
        if (kind === "glass") {
          f.glaze({ u: u0, w: u1 - u0, lo: sill, hi: sill + 0.72, back: W - 0.1, sash: { cols: q - p, rows: 1 } });
          f.glaze({ u: u0, w: u1 - u0, lo: sill + 0.72, hi: head, back: W - 0.1, sash: { cols: q - p, rows: 1 } });
          f.flat(u0, u1, W - 0.1, W, sill, frame);
          f.flat(u0, u1, W - 0.1, W, head, shade, false);
        } else f.rect(u0, u1, sill, head, W, kind === "vent" ? shade : bronze);
        if (kind === "vent") for (let h = sill + 0.05; h < head - 0.1; h += 0.24) f.rect(u0 + 0.12, u1 - 0.12, h, h + 0.12, W + 0.03, slat);
        if (kind === "blank") for (const h of [sill, head]) f.rect(u0, u1, h - 0.015, h + 0.015, W + 0.02, seam);
      }
      f.rect(a, b, hi - 0.02, hi + 0.02, W + 0.015, seam);
    }
    // The ribs start a little below the first windows and run to the roof.
    for (let k = 0; k <= n; k++) {
      const u = Math.min(f.span - 0.1, Math.max(0.1, k * bay));
      f.block(u - 0.065, u + 0.065, z(FIRST) + 0.25, rim, W, W + RIB, rib);
    }
    // The ground floor.
    if (mission) {
      const l0 = bay, l1 = 9 * bay, r0 = 16.5 * bay, r1 = f.span - bay;
      open(f, l0, l1, 8);
      open(f, r0, r1, 7);
      f.rect(a, l0, -1.2, 4.2, W, bronze);
      f.rect(l1, r0, -1.2, 4.2, W, bronze);
      f.rect(r1, b, -1.2, 4.2, W, bronze);
      for (let k = 1; k < 8; k++) f.rect(l1 + (k * (r0 - l1)) / 8 - 0.02, l1 + (k * (r0 - l1)) / 8 + 0.02, 0, 4.2, W + 0.02, seam);
      for (const u of [l1 + 4.1, l1 + 6.6]) {
        f.rect(u, u + 1.25, 0, 3.5, W + 0.02, shade);
        f.glaze({ u: u + 0.1, w: 1.05, lo: 0.1, hi: 2.4, back: W + 0.05, sash: { cols: 1, rows: 1, shop: true } });
      }
    } else if (street) {
      const bays = 5, w = f.span / bays;
      for (let k = 0; k < bays; k++) {
        const p = k * w + 0.75, q = (k + 1) * w - 0.75;
        open(f, p, q, 8);
        f.rect(k ? p - 1.5 : a, p, -1.2, 4.2, W, bronze);
      }
      f.rect(f.span - 0.75, b, -1.2, 4.2, W, bronze);
    } else f.rect(a, b, -1.2, 4.2, W, bronze);
    f.parapet(W, kit.top, rim, 0.35, bronze, tarred);
  }
}

export const bealeDesign: Record<string, Design> = { "b-50-beale-st": { floors: 24, build: beale } };
