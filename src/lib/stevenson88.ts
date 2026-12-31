import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { iron, levels, metal, stone, tarred } from "./oldPaint";

/**
 * 88 Stevenson Street, the back of 581 Market Street: three storeys over a
 * basement, built in 1907, a bookshop for decades and now a pharmacy with
 * offices above. The as-built elevation in the city's case file 2014.0505C
 * measures the Stevenson Street side, and it is all here: the windows in their
 * uneven pairs and threes under transoms, the fire escape with its ladder over
 * the roof, the drain and the vent pipe, the band above the entry floor, the
 * roller door, the glass lobby door in a stone-tiled frame, and the peaked
 * skylight. Guesses: every colour. The file has no drawing of the Market
 * Street front, so that side keeps its ordinary wall.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2014.0505C.pdf
 */
const OUT = 0.16, BACK = 0.04;

function works(kit: Kit) {
  const wall = stone(0xcdc8bd), low = stone(0xb4afa5), trim = stone(0xd8d4ca), sash = metal(0x4a4d4f), steel = metal(0xa9adaf), tile = stone(0x8f8b85), joint = stone(0x74716c), door = metal(0x5d6265), pipe = metal(0xa7a298), dark = metal(0x2b2d2f);
  const z = levels(kit, [0, 3.35, 5.9, 10.1, 14.34]), rim = kit.deck + 0.05;

  const lane = (f: Front) => {
    // The elevation is 703 units wide and 693 high.
    const x = (n: number) => (n / 703) * f.span, y = (n: number) => z((n / 693) * 14.34);
    const window = (a: number, b: number, lo: number, hi: number): Hole => ({ u: x(a), w: x(b - a), lo: y(lo), hi: y(hi), back: BACK });
    const top = [[90, 141], [170, 221], [468, 521], [551, 604]].map(([a, b]) => window(a, b, 526, 611));
    const exit = window(268, 319, 512, 611);
    const second = [[47, 100], [115, 168], [182, 236], [468, 521], [534, 589], [598, 652]].map(([a, b]) => window(a, b, 318, 402));
    const first = [window(161, 214, 183, 265), window(255, 307, 183, 265), window(450, 534, 172, 266)];
    const vent = window(46, 85, 233, 264);
    /** Two leaves under a transom. */
    const leaves = (h: Hole) => {
      const head = h.hi - (h.hi - h.lo) * 0.17, mid = h.u + h.w / 2, w = 0.055;
      for (const [u, wide] of [[h.u + w, h.w / 2 - w * 1.5], [mid + w / 2, h.w / 2 - w * 1.5]])
        f.glaze({ u, w: wide, lo: h.lo + w, hi: head - w / 2, back: BACK, sash: { cols: 1, rows: 1 } });
      f.glaze({ u: h.u + w, w: h.w - 2 * w, lo: head + w / 2, hi: h.hi - w, back: BACK, sash: { cols: 1, rows: 1 } });
      for (const [a, b, lo, hi] of [[h.u, h.u + w, h.lo, h.hi], [h.u + h.w - w, h.u + h.w, h.lo, h.hi], [mid - w / 2, mid + w / 2, h.lo + w, head - w / 2], [h.u + w, h.u + h.w - w, h.lo, h.lo + w], [h.u + w, h.u + h.w - w, h.hi - w, h.hi], [h.u + w, h.u + h.w - w, head - w / 2, head + w / 2]])
        f.block(a, b, lo, hi, BACK, BACK + 0.05, sash);
      f.block(h.u - 0.06, h.u + h.w + 0.06, h.lo - 0.1, h.lo, OUT, OUT + 0.09, trim);
    };

    const shop = window(43, 267, 30, 133), roller = window(357, 436, 1, 126), lobby = window(438, 540, 1, 126), plain = window(553, 600, 1, 104);
    f.wall(-1.2, y(168), OUT, low, [shop, roller, lobby, plain]);
    f.wall(y(168), y(268), OUT, low, [vent, ...first]);
    f.band(y(268), y(268) + 0.1, OUT, OUT + 0.06, trim);
    f.wall(y(268) + 0.1, y(460), OUT, wall, second);
    f.wall(y(460), z(14.2), OUT, wall, [...top, exit]);
    f.wall(z(14.2), rim, OUT, wall);
    f.parapet(OUT, kit.top, rim, 0.3, wall, pipe);
    for (const h of [...top, ...second, ...first]) leaves(h);
    f.rect(exit.u, exit.u + exit.w, exit.lo, exit.hi, BACK, door);
    f.rect(vent.u, vent.u + vent.w, vent.lo, vent.hi, BACK, dark);
    for (let k = 1; k < 5; k++) f.rect(vent.u, vent.u + vent.w, vent.lo + k * 0.12, vent.lo + k * 0.12 + 0.05, BACK + 0.03, pipe);

    // The pharmacy's back window: four panes, then two blind ones.
    const cut = shop.u + x(116), rail = shop.lo + 0.5;
    f.glaze({ u: shop.u + 0.06, w: x(116) - 0.12, lo: rail + 0.06, hi: shop.hi - 0.06, back: BACK, sash: { cols: 2, rows: 1, shop: true } });
    f.rect(shop.u, cut, shop.lo, rail, BACK, sash);
    f.rect(shop.u, cut, shop.hi - 0.07, shop.hi, BACK + 0.02, sash);
    f.rect(cut, shop.u + shop.w, shop.lo, shop.hi, BACK, door);
    for (const u of [shop.u, cut - 0.03, shop.u + shop.w - 0.06]) f.block(u, u + 0.06, shop.lo, shop.hi, BACK, OUT, sash);
    f.block(shop.u, cut, rail, rail + 0.06, BACK, OUT, sash);

    // The entry of 2012: tiles, a steel channel over them, glass and a roller door.
    const a = x(357), b = x(670), head = y(129);
    f.block(a - 0.05, b, head, head + 0.16, OUT, OUT + 0.12, steel);
    for (let k = 0; k < 14; k++) f.block(roller.u, roller.u + roller.w, 0.05 + k * 0.18, 0.05 + k * 0.18 + 0.14, BACK, BACK + 0.05, k > 12 ? dark : steel);
    f.rect(roller.u, roller.u + roller.w, 0, roller.hi, BACK, dark);
    const cuts = [lobby.u, lobby.u + lobby.w * 0.3, lobby.u + lobby.w * 0.72, lobby.u + lobby.w];
    for (let k = 0; k < 3; k++) f.glaze({ u: cuts[k] + 0.05, w: cuts[k + 1] - cuts[k] - 0.1, lo: 0.12, hi: lobby.hi - 0.06, back: BACK, sash: { cols: 1, rows: 1, shop: true } });
    for (const u of cuts) f.block(u - 0.05, u + 0.05, 0, lobby.hi, BACK, OUT + 0.02, steel);
    f.rect(lobby.u, lobby.u + lobby.w, 0, 0.12, BACK + 0.02, steel);
    f.rect(lobby.u, lobby.u + lobby.w, lobby.hi - 0.07, lobby.hi, BACK + 0.02, steel);
    f.block(cuts[2] - 0.2, cuts[2] - 0.15, 0.9, 1.5, BACK, OUT + 0.06, steel);
    f.rect(plain.u, plain.u + plain.w, 0, plain.hi, BACK, door);
    // Tiles from the lobby to the end of the wall, in a loose bond.
    const rows = 5, tall = head / rows;
    for (let r = 0; r < rows; r++) {
      const joints = [lobby.u + lobby.w + 0.06, ...(r % 2 ? [x(620), x(655)] : [x(604), x(640)]), b];
      for (let i = 1; i < joints.length; i++) {
        const u0 = joints[i - 1], u1 = joints[i], lo = r * tall + 0.02, hi = (r + 1) * tall - 0.02;
        const from = i === 1 && lo < plain.hi - 0.1 ? plain.u + plain.w + 0.04 : u0;
        if (u1 - from > 0.1) f.block(from, u1 - 0.03, lo, hi, OUT, OUT + 0.06, tile);
      }
    }
    f.rect(plain.u + plain.w, b, 0, head, OUT + 0.02, joint);

    // The drain, with its hopper, and the vent with its bend.
    f.block(x(4), x(22), y(636), y(648), OUT, OUT + 0.24, pipe);
    f.block(x(10), x(18), 0, y(636), OUT + 0.03, OUT + 0.15, pipe);
    f.block(x(326), x(331), y(35), y(440), OUT + 0.03, OUT + 0.13, pipe);
    f.block(x(290), x(326), y(434), y(440), OUT + 0.03, OUT + 0.13, pipe);

    // Three iron landings, steep stairs between them, and a ladder to the roof.
    const v = OUT, far = OUT + 1;
    const landing = (p: number, q: number, h: number, rail: number) => {
      const u0 = x(p), u1 = x(q), l = y(h);
      f.block(u0, u1, l - 0.09, l, v, far, iron);
      for (const r of [rail / 2, rail]) {
        f.block(u0, u1, l + r, l + r + 0.05, far - 0.05, far, iron);
        for (const e of [u0, u1 - 0.05]) f.block(e, e + 0.05, l + r, l + r + 0.05, v, far, iron);
      }
      const posts = Math.round((u1 - u0) / 0.4);
      for (let k = 0; k <= posts; k++) { const u = u0 + (k / posts) * (u1 - u0 - 0.035); f.block(u, u + 0.035, l, l + rail, far - 0.045, far - 0.01, iron); }
    };
    landing(150, 334, 505, 1);
    landing(168, 322, 313, 1);
    landing(180, 433, 178, 0.3);
    const flight = (p: number, h: number, q: number, g: number) => {
      for (const at of [v + 0.25, v + 0.75]) f.bar(x(p), y(h), x(q), y(g), 0.16, at, at + 0.05, iron);
      for (let k = 1; k < 10; k++) { const t = k / 10, u = x(p + (q - p) * t), l = y(h + (g - h) * t); f.block(u - 0.1, u + 0.1, l + 0.06, l + 0.09, v + 0.3, v + 0.75, iron); }
    };
    flight(198, 505, 268, 313);
    flight(204, 313, 250, 178);
    for (const n of [150, 186]) f.block(x(n), x(n) + 0.05, y(505), rim + 0.75, v + 0.3, v + 0.36, iron);
    for (let l = y(505) + 0.3; l < rim + 0.7; l += 0.33) f.block(x(150) + 0.05, x(186), l, l + 0.035, v + 0.31, v + 0.35, iron);
  };

  const street = kit.fronts.find((f) => f.faces(135, 25) && f.span > 12);
  if (!street) return;
  kit.square([street], 0.15);
  lane(street);
  // The skylight behind the parapet, long along the building.
  if (!kit.bare) {
    const [u0, u1] = [street.span * 0.48, street.span * 0.61], lo = kit.deck - 0.1, eave = kit.deck + 0.45, peak = eave + 0.42, mid = (u0 + u1) / 2;
    street.quad([[u0, -1.6, lo], [u1, -1.6, lo], [u1, -1.6, eave], [u0, -1.6, eave]], tarred, kit.heading(street.n), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    street.quad([[u0, -1.6, eave], [u1, -1.6, eave], [mid, -1.6, peak], [mid, -1.6, peak]], steel, kit.heading(street.n), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (const [e, s] of [[u0, -1], [u1, 1]] as const) {
      street.side(e, -6, -1.6, lo, eave, tarred, s);
      street.quad([[e, -1.6, eave], [mid, -1.6, peak], [mid, -6, peak], [e, -6, eave]], steel, 7, [[0, 0], [1, 0], [1, 4], [0, 4]]);
    }
  }
}

export const stevenson88: Record<string, Design> = { "b-88-stevenson-st": { floors: 4, build: works } };
