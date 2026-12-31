import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import type { Point } from "./catalog";
import { metal, stone, tarred, teeth } from "./oldPaint";

/**
 * 101 Spear, the Rincon Annex post office: Gilbert Stanley Underwood, 1940,
 * city landmark 107. Documented: three storeys on a half basement; to Mission
 * Street eight great pillars as high as the first two, metal casements two
 * storeys tall between them, a frieze of dolphins over the windows and one
 * plain attic storey above; two entrances framed in black marble, an eagle cut
 * into each of the four pillars beside them; two more storeys set on top in
 * the 1980s. Guesses: every size, which bays the entrances are in, that Spear
 * and Steuart repeat the bays, the back, the new storeys' windows, the steps,
 * how beasts and birds are drawn, and the colours.
 * https://thenewwiperstimes.com/2019/11/27/rinconannex/
 * https://livingnewdeal.org/sites/rincon-center-san-francisco-ca/
 * https://en.wikipedia.org/wiki/Rincon_Center
 */
const pale = stone(0xcfc8ba), pillar = stone(0xd6cfc1), carved = stone(0xe3ddd0), sunk = stone(0xb0a99b), foot = stone(0xa8a294);
const upper = stone(0xc6c2b8), marble = metal(0x1f2123), cast = metal(0x8d9496), wing = stone(0xb9b2a4);

function rincon(kit: Kit) {
  // Sixths of the height: three for the pillared storeys, then one each.
  const S = kit.top / 6, FLOORS = [0, 1.5 * S, 3 * S, 4 * S, 5 * S, 6 * S], N = 0.3, W = 0.85, P = 1.5, G = 0.45, rim = kit.deck + 0.5;
  const streets = kit.fronts.filter((f) => f.span > 60);
  kit.square(streets, P + 0.2);
  for (const f of kit.fronts) {
    const street = streets.includes(f), mission = f.faces(315, 20) && street;
    const bays = street ? (mission ? 7 : 8) : Math.max(1, Math.floor(f.span / 5)), bay = street ? 9.5 : f.span / bays;
    const from = (f.span - bays * bay) / 2, spots = Array.from({ length: bays }, (_, k) => from + k * bay);
    if (!street) {
      for (let i = 0; i < 5; i++)
        f.wall(i ? FLOORS[i] : -1.2, FLOORS[i + 1], i > 2 ? N : 0.6, i > 2 ? upper : pale, f.span < 5 ? [] : spots.map((u): Hole => (
          { u: u + bay / 2 - 1.2, w: 2.4, lo: FLOORS[i] + 1.3, hi: FLOORS[i + 1] - 1, sash: { cols: 3, rows: 3 } })));
      f.flat(0, 0, N, 0.6, FLOORS[3], pale, true, true);
    } else {
      const doors = (k: number) => mission && (k === 1 || k === 5), low = 1.7, head = 10.7, w = bay - 2.7;
      f.wall(-1.2, 3 * S, W, pale, spots.map((u, k): Hole => (
        { u: u + 1.35, w, lo: doors(k) ? 0.02 : low, hi: head, back: G, sash: { cols: 8, rows: doors(k) ? 9 : 8, group: 2, shop: false } })));
      f.wall(3 * S, 4 * S, W, pale, spots.flatMap((u) => [0, 1, 2].map((j): Hole => (
        { u: u + 1.35 + (j * w) / 3 + 0.25, w: w / 3 - 0.5, lo: 3 * S + 1.3, hi: 4 * S - 1.1, back: G, sash: { cols: 2, rows: 3 } }))));
      f.flat(0, 0, N, W, 4 * S, pale, true, true);
      f.band(3 * S, 3 * S + 0.3, W, W + 0.28, pillar);
      f.band(4 * S - 0.35, 4 * S, W, W + 0.22, pillar);
      f.band(-1.2, 0.95, W, W + 0.16, foot);
      // The storeys of the 1980s, back from the old wall as far as the survey allows.
      for (const i of [3, 4]) {
        const lo = FLOORS[i], hi = FLOORS[i + 1];
        f.wall(lo, hi, N, upper, spots.map((u): Hole => ({ u: u + 0.7, w: bay - 1.4, lo: lo + 1.1, hi: hi - 0.75, sash: { cols: 6, rows: 1, group: 2 } })));
      }
      if (!kit.bare) spots.forEach((u, k) => {
        const l = u + 1.35, r = l + w;
        // Cast mullions, and the panel where the floor behind the casements runs.
        for (const t of [0.25, 0.5, 0.75]) f.block(l + t * w - 0.09, l + t * w + 0.09, doors(k) ? 4.6 : low, head, G + 0.02, G + 0.2, cast);
        f.block(l, r, 5.5, 6.5, G + 0.02, G + 0.13, cast);
        teeth(f, l + 0.2, r - 0.2, 0.85, 0.5, 5.75, 6.25, G + 0.13, G + 0.2, sunk);
        // The frieze: a sunk field, two dolphins nose to nose.
        f.rect(l, r, 10.95, 12.3, W + 0.03, sunk);
        for (const way of [1, -1]) dolphin(f, (l + r) / 2 - way * w * 0.25, 11.08, way * 1.28, W + 0.17, carved);
        if (doors(k)) entrance(f, l, r, W, G);
      });
      for (let k = 0; k <= bays; k++) {
        const u = from + k * bay;
        f.block(u - 1, u + 1, 0, 3 * S, W, P, pillar);
        f.block(u - 1.16, u + 1.16, -1.2, 1.1, W, P + 0.16, foot);
        if (mission && !kit.bare && [1, 2, 5, 6].includes(k)) eagle(f, u, 8.1, P);
      }
    }
    f.wall(kit.top, rim, N, upper);
    f.parapet(N, kit.top, rim, 0.4, upper, tarred);
  }
}

/** Black marble round tall doors, steps up from the street. */
function entrance(f: Front, l: number, r: number, W: number, G: number) {
  f.block(l, l + 0.75, 0, 4.6, G, W + 0.3, marble);
  f.block(r - 0.75, r, 0, 4.6, G, W + 0.3, marble);
  f.block(l, r, 4.6, 5.4, G, W + 0.3, marble);
  const w = (r - l - 1.5) / 3;
  for (let i = 0; i <= 3; i++) f.block(l + 0.75 + i * w - 0.08, l + 0.75 + i * w + 0.08, 0.3, 4.6, G + 0.02, G + 0.22, cast);
  for (let i = 0; i < 3; i++) f.block(l + 0.75 + i * w, l + 0.75 + (i + 1) * w, 3.1, 3.3, G + 0.02, G + 0.16, cast);
  for (const [k, hi] of [[0, 0.32], [1, 0.16]]) f.block(l - 0.1, r + 0.1, -1.2, hi, G, W + 0.95 + k * 0.4, foot);
}

/** A leaping dolphin, `s` metres to its nose from the middle; s < 0 turns it round. */
function dolphin(f: Front, u: number, z: number, s: number, v: number, paint: Paint) {
  const flip = s < 0, put = (points: Point[]) => {
    const at = points.map(([x, y]): Point => [u + x * s, z + y * Math.abs(s) * 0.82]);
    f.face(flip ? at.reverse() : at, v, paint);
  };
  // Along its back from tail to brow: place, height of the belly, height of the back.
  const body = [[-0.78, 0.14, 0.2], [-0.5, 0.36, 0.56], [-0.2, 0.52, 0.86], [0.12, 0.54, 0.96], [0.42, 0.42, 0.86], [0.68, 0.24, 0.62], [0.8, 0.18, 0.4]];
  for (let i = 1; i < body.length; i++) {
    const [a, b] = [body[i - 1], body[i]];
    put([[a[0], a[1]], [b[0], b[1]], [b[0], b[2]], [a[0], a[2]]]);
  }
  put([[0.8, 0.18], [1, 0.06], [0.8, 0.32]]);
  put([[-0.02, 0.92], [0.2, 0.92], [-0.12, 1.18]]);
  put([[0.2, 0.5], [0.42, 0.44], [0.1, 0.2]]);
  put([[-0.78, 0.14], [-0.74, 0.2], [-1.02, 0.42]]);
  put([[-0.98, 0], [-0.72, 0.14], [-0.8, 0.2]]);
}

/** An eagle upright, its wings half spread, cut into a pillar. */
function eagle(f: Front, u: number, z: number, v: number) {
  const put = (points: Point[], out: number, paint: Paint) => f.face(points.map(([x, y]): Point => [u + x, z + y]), v + out, paint);
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
    const points: Point[] = [[s * (0.16 + i * 0.2), 0.5 - i * 0.02], [s * (0.34 + i * 0.2), 0.42 + i * 0.1], [s * (0.36 + i * 0.2), 2 - i * 0.12], [s * (0.16 + i * 0.2), 2.1 - i * 0.16]];
    put(s > 0 ? points : points.reverse(), 0.05, i % 2 ? wing : carved);
  }
  put([[-0.16, 0.1], [0.16, 0.1], [0.27, 0.9], [0.2, 1.9], [-0.2, 1.9], [-0.27, 0.9]], 0.2, carved);
  put([[-0.16, 1.9], [0.16, 1.9], [0.18, 2.2], [0, 2.36], [-0.18, 2.2]], 0.24, carved);
  put([[0.18, 2.06], [0.34, 2.02], [0.18, 2.2]], 0.24, wing);
}

export const rinconAnnexDesign: Record<string, Design> = { "b-101-spear-st": { floors: 5, build: rincon } };
