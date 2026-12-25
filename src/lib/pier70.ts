import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { archivolt, brick, column, levels, metal, stone, tarred, teeth } from "./oldPaint";

/** Two of the shipyard's buildings on 20th Street, Pier 70. */

const tile = stone(0x8d5742);
const near = (f: Front, bearing: number) => f.faces(bearing, 20);

/**
 * Both roofs are really hipped, in clay tile. The company's logo lies on the
 * flat top the map gives them, so only the foot of the slope is drawn here.
 */
function tiles(kit: Kit, v: number, under: Paint) {
  const low = kit.deck + 0.12, high = low + 1.15, out = v + 0.75, back = -1.9;
  for (const f of kit.fronts) {
    const [a, b] = f.ends(out), [c, d] = f.ends(back);
    f.wall(kit.top, low, v, under);
    f.flat(0, 0, v, out, low - 0.14, under, false, true);
    f.rect(a, b, low - 0.14, low, out, under);
    if (d - c < 0.1) continue;
    f.quad([[a, out, low], [b, out, low], [d, back, high], [c, back, high]], tile, 7, [[a, 0], [b, 0], [d, 3], [c, 3]]);
    // The courses of tile, as low ridges across the slope.
    for (let k = 1; k < 5; k++) {
      const t = k / 5, y = out + (back - out) * t, z = low + (high - low) * t, [p, q] = f.ends(y);
      f.rect(p, q, z - 0.02, z + 0.06, y, stone(0x7a4a39));
    }
    f.quad([[c, back, low - 0.1], [d, back, low - 0.1], [d, back, high], [c, back, high]], tarred, kit.heading([-f.n[0], -f.n[1]]), [[c, 0], [d, 0], [d, 1], [c, 1]]);
  }
}

/**
 * 560 20th: the Union Iron Works' office, George Percy and Frederick Hamilton,
 * 1896, "Building 104". Documented: red brick, Renaissance Revival; two storeys
 * over a full basement with a clerestory above, wood sash one over one, a
 * portico of banded stone with engaged Ionic columns and a cornice over an
 * arched door, a band of copper round the top, a hipped roof of clay tile.
 * Guesses: how many windows, where along the front the door is, every colour.
 * That number 560 is Building 104 follows from its place next to the
 * powerhouse. https://www.sfport.com/sites/default/files/FileCenter/Documents/8443-Union%20Iron%20Works%20Historic%20District%20National%20Register%20Nomination%20March%202014.pdf
 * http://www.pier70sf.org/phototour/phototour_104.html
 */
function office(kit: Kit) {
  const red = brick(0x8b4636), deep = brick(0x743a2e), sand = stone(0xc2b094), copper = metal(0x64806f), oak = metal(0x4b3528);
  const W = 0.45, z = levels(kit, [0, 2.8, 7, 11.2, kit.top]);
  for (const f of kit.fronts) {
    if (f.span < 3) { f.wall(-1.2, kit.top, W, red); continue; }
    const south = near(f, 176) && f.span > 20;
    const bays = Math.max(1, Math.round(f.span / 3.3)), pitch = f.span / bays, middle = Math.floor(bays / 2);
    const row = (w: number, lo: number, hi: number, arch = 0, skip = false): Hole[] =>
      Array.from({ length: bays }, (_, k) => k).filter((k) => !(skip && south && k === middle))
        .map((k) => ({ u: (k + 0.5) * pitch - w / 2, w, lo: z(lo), hi: z(hi), arch, back: 0.14, sash: { cols: w > 1.6 ? 2 : 1, rows: 2, white: true } }));
    const rows = [row(1.15, 0.75, 2.25, 0, true), row(1.25, 3.85, 6.4, 0, true), row(1.25, 8, 10.55, kit.bare ? 0 : 0.42), row(2, 11.85, 13.6)];
    rows.forEach((holes, i) => {
      f.wall(i ? z([0, 2.8, 7, 11.2][i]) : -1.2, i < 3 ? z([2.8, 7, 11.2][i]) : kit.top, W, i ? red : deep, holes);
      for (const { u, w, lo, hi, arch } of holes) {
        f.block(u - 0.12, u + w + 0.12, lo - 0.17, lo, W, W + 0.14, sand);
        if (i === 1) f.block(u - 0.16, u + w + 0.16, hi, hi + 0.26, W, W + 0.08, sand);
        if (arch) f.block(u + w / 2 - 0.13, u + w / 2 + 0.13, hi - 0.03, hi + 0.38, W, W + 0.12, sand);
      }
    });
    f.band(z(2.8) - 0.14, z(2.8) + 0.18, W, W + 0.16, sand);
    f.band(z(7) + 0.1, z(7) + 0.34, W, W + 0.1, deep);
    f.band(z(11.2) - 0.1, z(11.2) + 0.22, W, W + 0.22, sand);
    // Copper round the head of the wall, over a row of blocks.
    teeth(f, 0.2, f.span - 0.2, 0.62, 0.26, kit.top - 0.95, kit.top - 0.68, W, W + 0.2, copper);
    f.band(kit.top - 0.68, kit.top - 0.12, W, W + 0.34, copper);
    if (!south) continue;
    // The portico: banded stone, two columns to a side, an arched door.
    const u = (middle + 0.5) * pitch, half = 2.75, V = W + 0.75, head = z(6.35), r = 1.15;
    for (const side of [-1, 1]) {
      const [a, b] = side < 0 ? [u - half, u - r] : [u + r, u + half];
      for (let i = 0, lo = -1.2; lo < head - 0.75; i++, lo += 0.56)
        f.block(a, b, lo, Math.min(head - 0.75, lo + 0.48), W, V - (i % 2 ? 0 : 0.07), sand);
      for (const at of [1.55, 2.4]) {
        const c = u + side * at;
        f.block(c - 0.3, c + 0.3, -1.2, 1.2, V, V + 0.34, sand);
        column(f, c, 0.23, 1.2, head - 1.05, V, sand, 0.2);
        // Ionic: a scroll to either side of the capital.
        f.block(c - 0.33, c + 0.33, head - 1.05, head - 0.75, V, V + 0.32, sand);
      }
    }
    const spring = 3.3;
    f.wall(spring, head - 0.75, V - 0.04, sand, [{ u: u - r, w: 2 * r, lo: spring, hi: spring + r, arch: r, back: W + 0.1, sash: { cols: 4, rows: 2, shop: true } }], u - r, u + r);
    archivolt(f, u, spring, r, r + 0.24, V - 0.04, 0.1, sand, Math.PI / 2, 10);
    f.rect(u - r, u + r, 0.9, spring, W + 0.12, oak);
    for (const k of [-0.96, 0.08]) f.rect(u + k, u + k + 0.88, 1.7, spring - 0.25, W + 0.15, metal(0x9c8660));
    f.block(u - half - 0.1, u + half + 0.1, head - 0.75, head - 0.2, W, V + 0.36, sand);
    f.block(u - half - 0.35, u + half + 0.35, head - 0.2, head + 0.12, W, V + 0.62, sand);
    for (let i = 0; i < 5; i++) f.block(u - r - 0.2, u + r + 0.2, -1.2, 0.9 - i * 0.18, V + 0.3 * i, V + 0.3 * (i + 1), stone(0x9a948a));
  }
  tiles(kit, W, copper);
}

/**
 * 580 20th: the shipyard's first powerhouse, Charles Peter Weeks, 1912,
 * "Building 102". Documented: a tall plain block of concrete under a hipped
 * roof of mission tile, big windows that showed off the machines inside, and
 * at the ground paired panelled doors of six lights below grated transoms.
 * Guesses: the number and size of the windows, their steel sash, the colours.
 * Same sources, and http://www.pier70sf.org/mappage/mappage.htm
 */
function powerhouse(kit: Kit) {
  const wall = stone(0xcbbfa8), trim = stone(0xb3a68e), door = metal(0x4a4f45), grate = metal(0x33363a);
  const W = 0.45, P = W + 0.28, foot = 4.6, head = kit.top - 2.2;
  for (const f of kit.fronts) {
    if (f.span < 3) { f.wall(-1.2, kit.top, P, wall); continue; }
    const bays = Math.max(2, Math.round(f.span / 5.4)), pitch = f.span / bays, w = pitch - 1.9;
    const at = Array.from({ length: bays }, (_, k) => (k + 0.5) * pitch);
    if (kit.bare) for (let i = 0; i < kit.floors; i++)
      f.wall(i ? i * kit.storey : -1.2, (i + 1) * kit.storey, W, wall, at.map((u) => ({ u: u - w / 2, w, lo: (i + 0.2) * kit.storey, hi: (i + 0.88) * kit.storey, back: 0.1 })));
    else {
      f.wall(-1.2, foot, W, wall, at.map((u): Hole => ({ u: u - 1, w: 2, lo: 0, hi: 3.6, back: 0.12, fill: door })));
      f.wall(foot, head, W, wall, at.map((u): Hole => ({ u: u - w / 2, w, lo: foot + 0.5, hi: head - 0.4, back: 0.1, sash: { cols: 6, rows: 12, group: 3 } })));
      f.wall(head, kit.top, W, wall);
      for (const u of at) {
        // Two leaves with six lights each, and bars over the transom.
        for (const leaf of [u - 0.92, u + 0.08]) for (let i = 0; i < 6; i++)
          f.rect(leaf + 0.08 + (i % 2) * 0.36, leaf + 0.38 + (i % 2) * 0.36, 1.15 + Math.floor(i / 2) * 0.44, 1.52 + Math.floor(i / 2) * 0.44, 0.15, metal(0xa08a64));
        f.rect(u - 1, u + 1, 2.72, 2.82, 0.17, trim);
        for (let i = 0; i < 9; i++) f.rect(u - 0.94 + i * 0.22, u - 0.9 + i * 0.22, 2.82, 3.6, 0.17, grate);
        f.block(u - w / 2 - 0.1, u + w / 2 + 0.1, foot + 0.28, foot + 0.5, W, P + 0.06, trim);
      }
    }
    const [left, right] = f.ends(P);
    for (let k = 0; k <= bays; k++) f.block(k ? k * pitch - 0.6 : left, k < bays ? k * pitch + 0.6 : right, -1.2, head, W, P, wall);
    f.band(foot - 0.3, foot, W, P + 0.1, trim);
    f.band(head, head + 0.3, W, P + 0.12, trim);
  }
  tiles(kit, W, trim);
}

export const pier70: Record<string, Design> = {
  "b-560-20th-st": { floors: 4, build: office },
  "b-580-20th-st": { floors: 5, build: powerhouse },
};
