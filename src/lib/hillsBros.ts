import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { archivolt, brick, metal, stone, tarred } from "./oldPaint";

/**
 * 2 Harrison, the Hills Brothers coffee plant: George Kelham, finished 1925,
 * city landmark 157. Documented: Romanesque arches at the ground and the fifth
 * storey, a cornice of smaller arches, patterned brown-red brick, bronze
 * grillwork doors, and a tower 175 feet tall, blind but for a row of round
 * arches near its top, under a pyramid of red tile. The city's survey leaves a
 * square open in the outline and measures 53 m beside it: the tower is put
 * there. Guesses: the bays, the windows between, the pattern in the brick,
 * where the doors are, how many arches the tower has, and every colour.
 * https://generalplan.sfplanning.org/Rincon_Hill.htm
 * https://noehill.com/sf/landmarks/sf157.asp
 */
const red = brick(0x945a40), pale = brick(0xa9714f), deep = brick(0x7c4733), sill = stone(0x9c7a62), foot = stone(0x86796c);
const bronze = metal(0x6b5231), tile = stone(0x9c4a33);

function hillsBros(kit: Kit) {
  // Sevenths of the height: two for the street arches, one for each storey
  // above them, two for the fifth storey and its cornice.
  const S = kit.top / 7, W = 0.6, G = 0.15, rim = kit.deck + 0.6, table = 6.45 * S;
  const streets = kit.fronts.filter((f) => f.span > 60);
  kit.square(streets, W + 0.35);
  for (const f of kit.fronts) {
    const bays = Math.max(1, Math.round(f.span / 5.7)), bay = f.span / bays, all = Array.from({ length: bays }, (_, k) => k * bay);
    if (!streets.includes(f)) {
      for (let i = 0; i < 7; i++) f.wall(i ? i * S : -1.2, (i + 1) * S, W, red, f.span < 5 ? [] : all.map((u): Hole => (
        { u: u + bay / 2 - 1.5, w: 3, lo: (i + 0.25) * S, hi: (i + 0.82) * S, sash: { cols: 4, rows: 3 } })));
      f.wall(kit.top, rim, W, red);
      f.parapet(W, kit.top, rim, 0.45, red, sill);
      continue;
    }
    const w = 4.1, r = w / 2, door = f.faces(45, 20) || f.faces(135, 20) ? Math.floor(bays / 2) : -1;
    f.wall(-1.2, 2 * S, W, red, all.map((u, k): Hole => ({
      u: u + bay / 2 - r, w, lo: k === door ? 0.02 : 0.9, hi: 1.76 * S, arch: r, back: G, sash: { cols: 6, rows: k === door ? 6 : 5, group: 3, shop: true },
    })));
    for (let i = 2; i < 5; i++) f.wall(i * S, (i + 1) * S, W, red, all.flatMap((u) => [-1, 1].map((s): Hole => (
      { u: u + bay / 2 + s * 1.12 - 0.9, w: 1.8, lo: (i + 0.24) * S, hi: (i + 0.84) * S, back: G, sash: { cols: 3, rows: 4 } }))));
    f.wall(5 * S, table, W, red, all.map((u): Hole => (
      { u: u + bay / 2 - r, w, lo: 5.14 * S, hi: 6.28 * S, arch: r, back: G, sash: { cols: 6, rows: 4, group: 2 } })));
    f.band(2 * S - 0.12, 2 * S + 0.2, W, W + 0.2, sill);
    f.band(5 * S - 0.1, 5 * S + 0.14, W, W + 0.16, sill);
    f.band(-1.2, 0.7, W, W + 0.12, foot);
    // The cornice: a wall carried on small arches.
    const small = bays * 3, step = f.span / small;
    f.wall(table, rim, W + 0.35, red);
    f.flat(0, 0, W, W + 0.35, table, red, false, true);
    for (let k = 0; k < small; k++) {
      const c = (k + 0.5) * step, half = 0.33 * step;
      blindArch(f, c, half, table, W + 0.4);
      f.block(c - step / 2 - 0.16, c - step / 2 + 0.16, table - 0.4, table, W, W + 0.34, red);
    }
    f.close(W + 0.35, table, rim, red);
    f.parapet(W + 0.35, kit.top, rim, 0.6, red, sill);
    if (kit.bare) continue;
    all.forEach((u, k) => {
      const c = u + bay / 2;
      for (const hi of [1.76 * S, 6.28 * S]) archivolt(f, c, hi - r, r, r + 0.42, W, 0.1, hi > 3 * S ? pale : sill, Math.PI / 2, 6);
      for (let i = 2; i < 5; i++) f.block(c - 2.12, c + 2.12, (i + 0.24) * S - 0.16, (i + 0.24) * S, W, W + 0.13, sill);
      // Lozenges of paler brick between the arches.
      for (const z of [1.6 * S, 6.12 * S]) if (k) diamond(f, u, z, 0.5, W + 0.05);
      for (let i = 3; i < 5; i++) diamond(f, c, i * S + 0.16 * S - 0.2, 0.34, W + 0.05);
      if (k === door) grille(f, c - r, w, 1.76 * S - r, G);
    });
  }
  tower(kit);
}

/** One small arch of a cornice, in shadow. */
function blindArch(f: Front, c: number, half: number, z: number, v: number) {
  f.face([[c - half, z], [c + half, z], ...Array.from({ length: 7 }, (_, i): Point => (
    [c + half * Math.cos((i * Math.PI) / 6), z + 0.36 + half * Math.sin((i * Math.PI) / 6)]))], v, deep);
}

function diamond(f: Front, u: number, z: number, r: number, v: number) {
  f.face([[u - r, z], [u, z - r], [u + r, z], [u, z + r]], v, pale);
}

/** Bronze bars over the doors, up to where the arch springs. */
function grille(f: Front, u: number, w: number, spring: number, v: number) {
  for (let k = 0; k <= 8; k++) f.block(u + (k * (w - 0.07)) / 8, u + (k * (w - 0.07)) / 8 + 0.07, 0.05, spring, v + 0.05, v + 0.16, bronze);
  for (const z of [0.05, 1.1, 2.5, 2.8, spring - 0.12]) f.block(u, u + w, z, z + 0.12, v + 0.05, v + 0.2, bronze);
}

/** The tower for the beans, over the square the survey left open. */
function tower(kit: Kit) {
  const bay = kit.fronts.find((f) => f.faces(45, 20) && f.span > 60)!;
  const [u, v, half] = [30.1, -41.6, 7.6], foot = kit.top - 0.05, top = 53.3 - 4.6, belt = top - 8.6;
  const corners: Point[] = [[u - half, v + half], [u + half, v + half], [u + half, v - half], [u - half, v - half]];
  corners.forEach((corner, i) => {
    const f = bay.facet(corner, corners[(i + 1) % 4]), span = 2 * half, out = 0.3;
    f.wall(foot, belt, 0, red);
    f.block(-0, span, belt - 0.3, belt, 0, 0.22, sill);
    f.wall(belt, top - 1.5, 0, red, Array.from({ length: 4 }, (_, k): Hole => (
      { u: 1.9 + k * 2.95, w: 2.05, lo: belt + 1, hi: top - 2.2, arch: 1.025, back: -0.55, sash: { cols: 2, rows: 5 } })));
    f.wall(top - 1.5, top, out, red, [], -out, span + out);
    f.flat(-out, span + out, 0, out, top - 1.5, red, false);
    for (let k = 0; k < 9; k++) blindArch(f, 0.95 + k * 1.6625, 0.52, top - 1.5, out + 0.05);
    // Shallow piers at the corners run the whole way up.
    for (const x of [0, span - 1.1]) f.block(x, x + 1.1, foot, top - 1.5, 0, 0.16, red);
    if (kit.bare) return;
    for (let k = 0; k < 4; k++) archivolt(f, 2.925 + k * 2.95, top - 3.225, 1.025, 1.35, 0, 0.1, pale);
    for (const z of [foot + 5, foot + 9]) for (const x of [span / 2 - 3, span / 2, span / 2 + 3]) diamond(f, x, z, 0.6, 0.06);
  });
  const wide = half + 0.3;
  kit.solid(bay, [u - wide - 0.25, u + wide + 0.25], [v - wide - 0.25, v + wide + 0.25], top, top + 0.3, sill);
  kit.solid(bay, [u - wide, u + wide], [v - wide, v + wide], top + 0.3, 53.3, tile, tarred, wide - 0.15);
}

export const hillsBrosDesign: Record<string, Design> = { "b-2-harrison-st": { floors: 7, build: hillsBros } };
