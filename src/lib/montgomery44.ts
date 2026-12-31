import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/**
 * 44 Montgomery Street, John Graham, 1967. Two street photographs in the
 * city's case file 2015-014110IMP show how it meets the ground: the aluminum
 * louvers stop short above the pavement and stand on polished black granite
 * piers, with a tall lobby of bronze glass behind them, two bays of it closed
 * by a pale panelled wall next to the corner of Sutter Street, and a dark
 * canopy over the door on Montgomery Street. Guesses: four louvers to a pier,
 * the lobby's height, read off by eye, the two sides away from the streets
 * and everything above the photographs, which repeats the lowest floors.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2015-014110IMP.pdf
 */
const OUT = 1, FOOT = 7.94;

function montgomery(kit: Kit) {
  const alloy = metal(0xc6cacb), edge = metal(0xdadcdb), joint = metal(0x7f8587), panel = metal(0x33393d), granite = metal(0x25272a), seam = metal(0x3c4043), bronze = metal(0x3a322b);
  const soffit = stone(0xb9b5aa), pale = stone(0xc9bda6), dark = metal(0x1d1f21);
  const per = kit.top / 43, z = levels(kit, Array.from({ length: 44 }, (_, i) => i * per)), foot = z(FOOT), rim = kit.deck + 0.9;
  const lobby = (f: Front, u0: number, u1: number, kind: "glass" | "wall" | "door") => {
    const top = foot - 0.5;
    if (kind === "wall") {
      f.rect(u0, u1, 3.1, top, 0.12, pale);
      for (let k = 1; k < 6; k++) f.rect(u0 + ((u1 - u0) * k) / 6 - 0.015, u0 + ((u1 - u0) * k) / 6 + 0.015, 3.1, top, 0.14, joint);
      f.rect(u0, u1, -1.2, 3.1, 0.1, granite);
      return;
    }
    const n = 4, w = (u1 - u0) / n;
    f.rect(u0, u1, -1.2, 0.12, 0.12, granite);
    for (const [lo, hi] of [[0.12, 2.9], [2.9, 5.1], [5.1, top]]) f.glaze({ u: u0, w: u1 - u0, lo, hi, back: 0.07, sash: { cols: n, rows: 1, shop: true } });
    for (const h of [2.9, 5.1]) f.block(u0, u1, h - 0.06, h + 0.06, 0.07, 0.2, bronze);
    for (let k = 1; k < n; k++) f.block(u0 + k * w - 0.05, u0 + k * w + 0.05, 0.12, top, 0.07, 0.2, bronze);
    if (kind === "door") f.block(u0 + 0.7, u1 - 0.7, 2.45, 2.75, 0.07, 0.32, seam);
  };
  for (const f of kit.fronts) {
    const bays = Math.max(2, Math.round(f.span / 6.2)), bay = f.span / bays, west = f.faces(261, 20);
    // Floors of glass between dark bands, one room to a pier's width.
    for (let i = 2; i < 43; i++) {
      const lo = z(i * per), hi = z((i + 1) * per);
      f.rect(0, f.span, lo, lo + 0.95, 0.38, panel);
      for (let k = 0; k < bays; k++) f.glaze({ u: k * bay, w: bay, lo: lo + 0.95, hi, back: 0.35, sash: { cols: 8, rows: 1 } });
    }
    f.rect(0, f.span, kit.top, rim, 0.38, panel);
    // The louvers, in lengths of a storey.
    for (let k = 0; k <= bays * 4; k++) {
      const u = Math.min(f.span - 0.13, Math.max(0.13, (k * bay) / 4));
      const end = k === 0 || k === bays * 4;
      const turn = k ? f.right : f.left;
      if (end && turn < 0) continue;
      if (end) {
        // Broad panels meet at the corners.
        const [p, q] = f.ends(OUT);
        f.block(k ? f.span - 0.45 : p, k ? q : 0.45, foot - 0.12, rim, 0.05, OUT, alloy, edge);
        continue;
      }
      f.block(u - 0.16, u + 0.16, foot - 0.12, rim, 0.05, OUT, alloy, edge);
      f.rect(u - 0.06, u + 0.06, foot, rim, OUT + 0.02, edge);
      for (let i = 3; i < 13; i++) for (const s of [-1, 1] as const) f.side(u + s * 0.175, 0.1, OUT, z(i * per), z(i * per) + 0.04, joint, s);
    }
    // The soffit, and the arms that carry the louvers over the piers.
    f.flat(0, 0, 0.05, OUT - 0.06, foot - 0.1, soffit, false, true);
    f.rect(0, f.span, foot - 0.5, foot - 0.1, 0.1, soffit);
    for (let k = 0; k < bays * 4; k++) f.block(((k + 0.5) * bay) / 4 - 0.05, ((k + 0.5) * bay) / 4 + 0.05, foot - 0.34, foot - 0.12, 0.1, OUT - 0.1, dark);
    for (let k = 0; k < bays; k++) {
      const a = k * bay, b = a + bay;
      // Sutter Street is at the left end of Montgomery's front.
      lobby(f, a, b, west && (k === 1 || k === 2) ? "wall" : west && (k === 3 || k === 4) ? "door" : "glass");
    }
    for (let k = 0; k <= bays; k++) {
      const first = k === 0, last = k === bays;
      if ((first && f.left < 0) || (last && f.right < 0)) continue;
      const [p, q] = f.ends(OUT), u0 = first ? p : k * bay - 0.45, u1 = last ? q : k * bay + 0.45;
      f.block(first ? u0 : u0, last ? u1 : first ? 0.6 : u1, -1.2, foot - 0.12, last || first ? 0.1 : 0.1, OUT, granite);
      if (last) f.rect(f.span - 0.6, u0, -1.2, foot - 0.12, OUT, granite);
      for (const h of [2.6, 5.2]) f.rect(first ? u0 : u0, first ? 0.6 : u1, h, h + 0.03, OUT + 0.02, seam);
    }
    // The canopy hangs where the survey has it.
    if (west) {
      f.block(20, 27.4, 2.9, 4.45, 0.45, 2.85, granite);
      f.block(19.95, 27.45, 2.98, 3.06, OUT + 0.2, 2.9, edge);
    }
    f.parapet(0.38, kit.top, rim, 0.35, panel, tarred);
  }
}

export const montgomeryDesign: Record<string, Design> = { "b-44-montgomery-st": { floors: 43, build: montgomery } };
