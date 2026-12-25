import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { balcony, barrel, boss, brick, iron, letters, levels, metal, roll, stone, tarred, teeth } from "./oldPaint";
import { carDeck } from "./townsendRoof";

/** More fronts south of Market; oldDesigns.ts says how they were judged. */

/**
 * 650 Townsend: five storeys of red brick, about 65 feet, round a skylit
 * court. After the photograph of its corner at Eighth and Division in the 801
 * Brannan and One Henry Adams report (2000.618E, figure 31): dark glass four
 * storeys tall between brick piers, cream half-round caps and rolls, a cream
 * parapet, a rounded corner screened by a brick lattice over a square pale
 * doorway, arched red awnings on Eighth. The far corner and the walls the
 * picture does not show repeat what it does; the number of bays along the
 * long sides is a guess from their length.
 */
function center(kit: Kit) {
  const red = brick(0x8d4a3b), cream = stone(0xcdc3ab), dark = metal(0x24282b), deep = metal(0x2b1d19), canvas = metal(0x9c2f2a);
  const S = kit.storey, W = 0.8, P = W + 0.45, rim = kit.deck + 0.05;
  const base = 4.9, head = 17.1, lines = (f: Front) => {
    f.band(2.75, 2.95, W, W + 0.1, cream);
    f.band(base - 0.22, base + 0.02, W, W + 0.16, cream);
    f.band(rim - 2.5, rim - 2.2, W, W + 0.16, cream);
    f.band(rim - 1.2, rim - 0.75, W, W + 0.24, cream);
    f.band(rim - 0.75, rim, W, W + 0.42, cream);
    f.parapet(W, kit.top, rim, 0.6, cream, tarred);
  };
  // The rounded corners at either end of Eighth Street.
  const eighth = kit.fronts.filter((f) => f.faces(225, 4) && f.span > 8);
  const order = kit.fronts.length, at = (f: Front, by: number) => kit.fronts[(kit.fronts.indexOf(f) + by + order) % order];
  const last = eighth.reduce((a, b) => (kit.fronts.indexOf(b) > kit.fronts.indexOf(a) ? b : a));
  const first = eighth.reduce((a, b) => (kit.fronts.indexOf(b) < kit.fronts.indexOf(a) ? b : a));
  const south = [1, 2, 3].map((k) => at(last, k)), west = [-3, -2, -1].map((k) => at(first, k));

  for (const f of kit.fronts) {
    const corner = [south, west].find((run) => run.includes(f));
    const [left, right] = f.ends(W);
    if (corner) {
      const k = corner.indexOf(f), door = corner === south && k === 1;
      f.wall(-1.3, base, W, red, door ? [{ u: f.span / 2 - 1.45, w: 2.9, lo: 0, hi: 2.75, back: 0, fill: dark }] : []);
      // A lattice in two panels, with a slot between them.
      const cols = 5, rows = 16, step = (right - left) / cols, up = (head - 5.35) / rows;
      for (let j = 0; j < rows; j++) {
        const z = 5.35 + j * up, holes: Hole[] = [];
        for (let i = 0; i < cols; i++) if (k !== 1 || i !== 2)
          holes.push({ u: left + (i + 0.16) * step, w: 0.68 * step, lo: z + 0.1, hi: z + up - 0.1, back: W - 0.45, fill: deep });
        f.wall(j ? z : base, z + up, W, red, holes);
      }
      f.wall(head, rim, W, red);
      if (k === 1) {
        f.block(f.span / 2 - 0.2, f.span / 2 + 0.2, 5.35, head, W, W + 0.04, dark);
        for (const z of [6.4, head - 0.4]) roll(f, f.span / 2 - 0.28, f.span / 2 + 0.28, z + 0.6, 0.5, W, cream);
      }
      if (door) {
        for (const s of [-1, 1]) f.block(f.span / 2 + s * 1.85 - 0.4, f.span / 2 + s * 1.85 + 0.4, 0, 3.5, W, W + 0.35, cream);
        f.block(f.span / 2 - 1.45, f.span / 2 + 1.45, 2.75, 3.5, W, W + 0.35, cream);
      }
      lines(f);
      continue;
    }
    const bays = f.span > 6.5 ? Math.max(1, Math.round(f.span / 9.1)) : 0;
    const pitch = f.span / Math.max(1, bays), pier = 2.1, w = pitch - pier;
    const uAt = (k: number) => (k + 0.5) * pitch - w / 2, all = Array.from({ length: bays }, (_, k) => k);
    const street = f.faces(225, 4), shade = street && f.span > 8;
    f.wall(-1.3, base, W, red, all.map((k) => ({ u: uAt(k) + 0.3, w: w - 0.6, lo: shade ? 0 : 0.5, hi: 2.7, back: 0.25, sash: { cols: 4, rows: 1, shop: true } })));
    f.wall(base, rim, W, red, all.map((k) => ({ u: uAt(k), w, lo: 5.3, hi: head, back: 0.05 })));
    for (const k of all) {
      const u = uAt(k);
      for (let i = 0; i < 4; i++) {
        const lo = i ? (i + 1) * S : 5.3, hi = i < 3 ? (i + 2) * S : head;
        f.glaze({ u, w, lo: lo + 0.32, hi, back: 0.05, sash: { cols: 6, rows: i < 3 ? 2 : 1 } });
        f.block(u, u + w, lo, lo + 0.32, 0.05, 0.14, dark);
      }
      if (shade) barrel(f, u + w / 2, w - 0.8, 2.9, 1.35, W, 1.5, canvas);
    }
    // Brick ribs, a half-round cap at each head, a pair of rolls at each foot.
    for (let k = 0; k <= bays && bays; k++) {
      const u = Math.min(Math.max(k * pitch, 0.5), f.span - 0.5);
      f.block(u - 0.42, u + 0.42, base, head + 0.5, W, P, red);
      roll(f, u - 0.34, u + 0.34, head + 0.35, 0.72, W + 0.1, cream);
      f.block(u - 0.12, u + 0.12, rim - 2.2, rim - 1.2, W, W + 0.2, cream);
      if (k && k < bays) for (const s of [-1, 1]) roll(f, u + s * 0.75 - 0.62, u + s * 0.75 + 0.62, base - 0.45, 0.42, W, cream);
      f.block(u - 0.5, u + 0.5, rim - 0.75, rim + 0.16, W - 0.3, W + 0.5, cream);
    }
    lines(f);
  }
  carDeck(kit);
}

/**
 * 2300 Harrison: the American Can Company's factory of 1913, three storeys of
 * concrete frame. After the four photographs in the planning file
 * (2016-010589ENX): grey piers and bands, navy below the windows, at the foot
 * and along the parapet, white many-paned sash filling every bay, eleven bays
 * long and five deep, with a blank stair bay second from the left on Harrison
 * and on Treat, a grey box over it, and pipes down every other pier. The map
 * counts three too, but its even grid draws four in an opened office.
 */
function canning(kit: Kit) {
  const grey = stone(0x92979c), navy = stone(0x2c4068), pipe = metal(0x83888d), door = metal(0x9da1a4);
  const n = kit.bare ? kit.floors : 3, W = 0.4, wall = kit.top - 0.75, S = wall / n, rim = kit.deck + 0.3;
  for (const f of kit.fronts) {
    const long = f.span > 50, bays = long ? 11 : 5, blank = long ? -1 : 1;
    const pitch = f.span / bays, w = pitch - 1, at = (k: number) => k * pitch + 0.5;
    const open = Array.from({ length: bays }, (_, k) => k).filter((k) => k !== blank);
    const entry = f.faces(176) ? 4 : -1;
    for (let floor = 0; floor < n; floor++) {
      const z = floor * S;
      f.wall(floor ? z : -1.3, z + S, W, grey, open.map((k) => {
        const lo = !floor && k === entry ? 0 : z + 0.3 * S;
        return { u: at(k), w, lo, hi: z + 0.9 * S, back: 0.16, sash: { cols: 7, rows: lo ? 4 : 5, white: true } };
      }));
      for (const k of open) if (floor || k !== entry) f.rect(at(k), at(k) + w, floor ? z + 0.02 * S : -1.3, z + 0.29 * S, W + 0.03, navy);
      for (const k of open) if (floor || k !== entry) f.block(at(k) - 0.06, at(k) + w + 0.06, z + 0.275 * S, z + 0.3 * S, W, W + 0.12, grey);
    }
    f.wall(wall, rim, W, navy);
    f.band(wall - 0.12, wall, W, W + 0.07, grey);
    f.parapet(W, kit.top, rim, 0.5, navy, tarred);
    for (let k = 1; k <= bays; k++) {
      f.block(k * pitch - 0.42, Math.min(k * pitch + 0.42, f.span), -1.3, wall - 0.12, W, W + 0.08, grey);
      if (!long || k % 2) continue;
      f.block(k * pitch - 0.07, k * pitch + 0.07, 0, wall + 0.1, W + 0.08, W + 0.24, pipe);
      f.block(k * pitch - 0.2, k * pitch + 0.2, wall - 0.1, wall + 0.35, W, W + 0.36, pipe);
    }
    if (entry > 0) f.block(at(entry) - 0.3, at(entry) + w + 0.3, 0.9 * S, 0.9 * S + 0.16, W, W + 1.5, pipe);
    if (long) continue;
    // The stair: blind, with a door at its foot and its box on the roof.
    for (let floor = 1; floor < n; floor++) f.block(at(1), at(1) + w, floor * S - 0.08, floor * S, W, W + 0.05, grey);
    f.block(at(1) + w - 1.6, at(1) + w - 0.5, 0, 2.2, W, W + 0.05, door);
    kit.solid(f, [at(1) - 0.4, at(1) + w + 0.4], [-5.2, -0.2], kit.top, kit.top + 4.4, grey, tarred);
  }
}

/**
 * 501 Folsom, the Gimbel Brothers candy factory: Alfred Kuhn, 1916. After the
 * description and photograph in the city's Rincon Hill Plan: red brick in two
 * parts under a heavy string course, large square windows at the street,
 * single windows sunk between pilasters with stepped heads, pairs set flush at
 * both ends, segmental arches throughout, a corbelled cornice under a parapet
 * that steps up in the middle, iron escapes on First. Bays were counted on
 * the photograph; the two rear walls and the colour of the brick are guesses.
 */
function gimbel(kit: Kit) {
  const red = brick(0x864a3b), sill = stone(0x7c5146), dark = metal(0x2a2d2e), pale = stone(0xb9a894);
  const h = levels(kit, [0, 6.25, 9.75, 13.25, 17.05]), W = 0.75, N = 0.42, rim = kit.deck + 0.35, cornice = kit.top - 0.75;
  const folsom = kit.fronts.find((f) => f.faces(315, 12))!, first = kit.fronts.find((f) => f.faces(45, 12))!;
  kit.square([folsom, first], W);
  for (const f of kit.fronts) {
    if (f !== folsom && f !== first) {
      const bays = Math.round(f.span / 5), p = f.span / bays;
      for (let i = 0; i < 4; i++) {
        const z = [0, 6.25, 9.75, 13.25][i];
        f.wall(i ? h(z) : -1.3, i < 3 ? h([6.25, 9.75, 13.25][i]) : rim, N, red, i ? Array.from({ length: bays }, (_, k) => ({ u: (k + 0.5) * p - 0.6, w: 1.2, lo: h(z + 0.85), hi: h(z + 2.85), arch: 0.18, sash: { cols: 2, rows: 4 } })) : []);
      }
      f.parapet(N, kit.top, rim, 0.45, red, tarred);
      continue;
    }
    const singles = f === folsom ? 4 : 8, end = f === folsom ? 5.6 : 4.2, pitch = (f.span - 2 * end) / singles;
    const [left, right] = f.ends(W), from = end - 0.2, to = f.span - end + 0.2;
    const pairs = [end / 2 - 0.75, end / 2 + 0.75, f.span - end / 2 - 0.75, f.span - end / 2 + 0.75].map((u, i) => u + (i < 2 ? 0.25 : -0.25));
    for (let i = 0; i < 3; i++) {
      const z = 6.25 + i * 3.5, lo = h(z), hi = i < 2 ? h(z + 3.5) : cornice;
      const pair = (list: number[]): Hole[] => list.map((c) => ({ u: c - 0.47, w: 0.94, lo: h(z + 0.75), hi: h(z + 2.85), arch: 0.2, back: 0.35, sash: { cols: 2, rows: 4 } }));
      f.wall(lo, hi, W, red, pair(pairs.slice(0, 2)), left, from);
      f.wall(lo, hi, W, red, pair(pairs.slice(2)), to, right);
      // The middle stands back, the pilasters come forward to it.
      f.wall(lo, hi, N, red, Array.from({ length: singles }, (_, k) => ({ u: end + (k + 0.5) * pitch - 0.68, w: 1.36, lo: h(z + 0.7), hi: h(z + 2.9), arch: 0.2, back: 0.06, sash: { cols: 3, rows: 4 } })), from, to);
      for (const c of pairs) f.block(c - 0.55, c + 0.55, h(z + 0.62), h(z + 0.75), W, W + 0.12, sill);
      for (let k = 0; k < singles; k++) f.block(end + (k + 0.5) * pitch - 0.76, end + (k + 0.5) * pitch + 0.76, h(z + 0.57), h(z + 0.7), N, N + 0.13, sill);
    }
    f.side(from, N, W, h(6.25), cornice, red, 1);
    f.side(to, N, W, h(6.25), cornice, red, -1);
    for (let k = 1; k < singles; k++) {
      const u = end + k * pitch;
      f.block(u - 0.36, u + 0.36, h(6.25), cornice - 0.75, N, W, red);
      for (let i = 0; i < 3; i++) f.block(u - 0.44 - i * 0.1, u + 0.44 + i * 0.1, cornice - 0.75 + i * 0.25, cornice - 0.5 + i * 0.25, N, W + 0.02 + i * 0.03, red);
    }

    // The street: big square windows, each with a low light under it.
    const shops = f === folsom ? [[1.6, 1.5], [end + 0.5, 2 * pitch - 1.3], [end + 2 * pitch + 0.8, 2 * pitch - 1.3], [f.span - 4.6, 2.9]]
      : [[1.1, 2.4], ...[0, 1, 2, 3].map((k) => [end + 2 * k * pitch + 0.45, 2 * pitch - 0.9]), [f.span - 3.5, 2.4]];
    f.wall(-1.3, h(6.25), W, red, shops.map(([u, w]) => ({ u, w, lo: 0.35, hi: h(5), back: 0.25 })));
    for (const [u, w] of shops) {
      const cols = Math.max(2, Math.round(w / 1.05));
      f.glaze({ u, w, lo: 1.65, hi: h(4.2), back: 0.25, sash: { cols, rows: 2, shop: true } });
      f.glaze({ u, w, lo: h(4.3), hi: h(5), back: 0.25, sash: { cols: cols * 2, rows: 1, shop: true } });
      f.glaze({ u, w, lo: 0.35, hi: 1.4, back: 0.25, sash: { cols, rows: 1, shop: true } });
      f.block(u, u + w, 1.4, 1.65, 0.25, 0.42, dark);
      f.block(u, u + w, h(4.2), h(4.3), 0.25, 0.4, dark);
    }
    if (f === folsom) {
      f.block(3.6, 5.2, 0, h(4.9), W, W + 0.03, red);
      letters(f, "501", 0.5, h(5.72), 0.36, W + 0.16, pale);
    }
    f.band(h(5.2), h(5.36), W, W + 0.12, red);
    f.band(h(5.36), h(5.62), W, W + 0.24, red);
    f.band(h(5.62), h(6.2), W, W + 0.14, red);
    f.band(h(6.2), h(6.42), W, W + 0.32, red);

    f.wall(cornice, rim, W, red);
    f.band(cornice, cornice + 0.2, W, W + 0.12, red);
    teeth(f, left, right, 0.44, 0.22, cornice + 0.2, cornice + 0.42, W, W + 0.2, red);
    f.band(cornice + 0.42, cornice + 0.62, W, W + 0.28, red);
    f.band(cornice + 0.62, cornice + 0.8, W, W + 0.4, red);
    f.parapet(W, kit.top, rim, 0.5, red, sill);
    if (f === folsom) f.gable([[end - 1, rim + 0.7], [f.span - end + 1, rim + 0.7]], rim, W + 0.02, 0.48, red, sill);
    else for (const u of [0.4, f.span - 3.9]) f.fireEscape(u, 3.5, [6.95, 10.45, 13.95].map(h), W, iron);
  }
}

/**
 * 128 King, the Garcia & Maggini warehouse, 1913: city landmark. After the
 * photograph in the South of Market historic context statement (figure 50):
 * plain red brick, eight bays of triple sash in dark green frames under flat
 * jack arches, openings two storeys tall at the street, a corbelled band below
 * a flat parapet, and the firm's painted sign. The picture shows only King
 * Street; the other walls are plain guesses, and the map's height is taller
 * than the four rows of windows suggest, so they are stretched to fit.
 */
function garcia(kit: Kit) {
  const red = brick(0xa25f43), pale = brick(0xae6c4e), green = metal(0x2f4a45), white = stone(0xd9d0c0), foot = stone(0x8d5a4c), sheet = metal(0x94999a);
  const W = 0.6, rim = kit.deck + 0.3, h = levels(kit, [0, 3.7, 7.4, 10.2, 14.6, 19.29]);
  const king = kit.fronts.find((f) => f.faces(135, 12))!;
  for (const f of kit.fronts) {
    const street = f === king, bays = street ? 8 : Math.round(f.span / 5.2), pitch = f.span / bays, w = street ? 2.7 : 1.5;
    const at = (k: number) => (k + 0.5) * pitch - w / 2, all = Array.from({ length: bays }, (_, k) => k);
    const row = (lo: number, hi: number, z0: number, z1: number) => {
      f.wall(z0, z1, W, red, all.map((k) => ({ u: at(k), w, lo: h(lo), hi: h(hi), back: 0.18, sash: street ? { cols: 6, rows: 4, group: 2 } : { cols: 2, rows: 4 } })));
      for (const k of all) f.block(at(k) - 0.12, at(k) + w + 0.12, h(lo) - 0.16, h(lo), W, W + 0.12, red);
      // Jack arches: a flat fan of bricks on end.
      if (street) for (const k of all) for (let i = 0; i < 13; i++) f.face([[at(k) + (i * w) / 13, h(hi)], [at(k) + ((i + 1) * w) / 13, h(hi)], [at(k) + ((i + 1) * w) / 13 + (i - 5.5) * 0.02, h(hi) + 0.42], [at(k) + (i * w) / 13 + (i - 6.5) * 0.02, h(hi) + 0.42]], W + 0.03, i % 2 ? red : pale);
    };
    if (street) {
      f.wall(-1.3, h(10.2), W, red, all.map((k) => (k ? { u: at(k), w, lo: 0, hi: h(8.6), back: 0.1 } : { u: at(k) - 0.5, w: w + 0.9, lo: 0, hi: h(8.6), back: -1.6, fill: red })));
      for (const k of all) {
        const u = at(k), back = k ? 0.1 : -1.5, signed = k > 5;
        f.glaze({ u, w, lo: h(6.1), hi: h(8.6), back, sash: { cols: 6, rows: 3, group: 2, shop: true } });
        if (signed) f.block(u, u + w, h(4.5), h(6.1), back, W + 0.08, sheet);
        else {
          f.glaze({ u, w, lo: h(3.5), hi: h(5.8), back, sash: { cols: 6, rows: 2, group: 2, shop: true } });
          f.block(u, u + w, h(5.8), h(6.1), back, back + 0.2, green);
        }
        f.block(u, u + w, h(3.2), signed ? h(4.5) : h(3.5), back, back + 0.24, green);
        f.glaze({ u, w, lo: 0.15, hi: h(3.2), back, sash: { cols: 3, rows: 2, shop: true } });
        for (const e of [u, u + w - 0.14]) f.block(e, e + 0.14, 0, h(8.6), back, back + 0.2, green);
      }
      for (let k = 0; k <= bays; k++) f.block(k ? at(k - 1) + w + 0.45 : 0, k < bays ? at(k) - (k ? 0.05 : 0.55) : f.span, -1.3, 0.7, W, W + 0.06, foot);
      // GARCIA & MAGGINI CO, painted between two white lines.
      const text = "GARCIA & MAGGINI CO. - NUTS - HONEY - 128", size = 0.72;
      const long = letters(f, text, 0, 0, size, 0, white, false), u0 = at(1), u1 = u0 + long + 0.9, z = h(8.95);
      letters(f, text, u0 + 0.45, z + 0.24, size, W + 0.03, white);
      for (const [a, b, lo, hi] of [[u0, u1, z, z + 0.07], [u0, u1, z + 1.13, z + 1.2], [u0, u0 + 0.07, z, z + 1.2], [u1 - 0.07, u1, z, z + 1.2]]) f.rect(a, b, lo, hi, W + 0.03, white);
    } else row(5, 7.6, -1.3, h(10.2));
    row(10.9, 13.5, h(10.2), h(14.6));
    row(15.2, 17.7, h(14.6), kit.top);
    f.wall(kit.top, rim, W, red);
    for (let i = 0; i < 4; i++) f.band(kit.top - 0.55 + i * 0.2, kit.top - 0.45 + i * 0.2, W, W + 0.05 + i * 0.03, red);
    f.parapet(W, kit.top, rim, 0.5, red, foot);
  }
}

/**
 * 888 Brannan, the National Carbon Company's works of 1917, now Airbnb's.
 * Drawn after Gensler's elevations of Brannan and Eighth Streets for its
 * renewal and the photographs beside them (2011.0583BU, sheets A3.0-A3.2,
 * A9.0-A9.7): twelve and thirteen bays of steel sash over panelled spandrels
 * between two stone-footed corner pavilions with pediments, a frieze of round
 * bosses, a parapet that peaks in the middle, glass doors and a slanting
 * canopy under "888", and the square tower on the roof. The white is a guess
 * from the drawing; the rear walls repeat the bays. An opened office shows
 * the fronts in brannanDetail.ts instead.
 */
function battery(kit: Kit) {
  const white = stone(0xd5cfc1), trim = stone(0xdfdacd), granite = stone(0xbdb7aa), panel = stone(0xb4afa5), inset = stone(0x827e77), sash = metal(0x3f4245), dark = metal(0x2b2e30), glassy = metal(0x6f7e84);
  // The map's painted wall stands 0.19 m out here (facades.ts).
  const W = 1, G = 0.45, rim = kit.deck + 0.1, brannan = kit.fronts.find((f) => f.faces(135, 8) && f.span > 60)!, eighth = kit.fronts.find((f) => f.faces(225, 8) && f.span > 60)!;
  const drawn = new Map([
    [brannan, { from: 175, scale: 1880 / brannan.span, ends: [[213, 283], [1946, 2017]], peak: [710, 845, 1061, 1260, 1390],
      bays: [[333, 443], [465, 577], [598, 710], [732, 843], [865, 1000], [1021, 1120], [1142, 1240], [1263, 1376], [1395, 1506], [1528, 1640], [1660, 1772], [1792, 1905]] }],
    [eighth, { from: 85, scale: 2036 / eighth.span, ends: [[124, 196], [2011, 2083]], peak: [750, 887, 1105, 1308, 1440],
      bays: [[238, 352], [372, 487], [507, 620], [641, 755], [776, 890], [911, 1025], [1046, 1160], [1180, 1293], [1315, 1428], [1449, 1563], [1584, 1698], [1719, 1833], [1854, 1968]] }],
  ]);
  kit.square([brannan, eighth], W);
  for (const f of kit.fronts) {
    const plan = drawn.get(f), u = (x: number) => (x - plan!.from) / plan!.scale;
    const count = Math.round(f.span / 5.9), rear = f.span > 5;
    const bays = plan ? plan.bays.map(([a, b]) => [u(a), u(b) - u(a)])
      : rear ? Array.from({ length: Math.max(1, count) }, (_, k) => [((k + 0.08) * f.span) / Math.max(1, count), (0.84 * f.span) / Math.max(1, count)]) : [];
    const ends = plan ? plan.ends.map(([a, b]) => [u(a), u(b) - u(a)]) : [], all = [...bays, ...ends], [left, right] = f.ends(W);
    const entry = (k: number) => f === brannan && k > 3 && k < 7, shop = (k: number) => f === brannan && k === 8;

    // The street floor on its stone footing.
    f.wall(-1.3, 6.7, W, white, all.map(([a, w], k) => k >= bays.length
      ? { u: a + 0.35, w: w - 0.7, lo: 0, hi: 4.7, back: 0.3 }
      : { u: a, w, lo: entry(k) || shop(k) ? 0 : 1.9, hi: entry(k) ? 5.7 : 5.35, back: entry(k) ? 0.24 : G }));
    bays.forEach(([a, w], k) => {
      if (entry(k)) {
        f.glaze({ u: a, w, lo: 0, hi: 2.9, back: 0.28, sash: { cols: 4, rows: 1, shop: true } });
        f.glaze({ u: a, w, lo: 3.05, hi: 5.7, back: 0.28, sash: { cols: 3, rows: 1, shop: true } });
        f.block(a, a + w, 2.9, 3.05, 0.28, 0.4, glassy);
      } else if (shop(k)) {
        f.glaze({ u: a + 0.5, w: w - 1, lo: 0, hi: 4.1, back: G, sash: { cols: 4, rows: 2, shop: true } });
        f.block(a, a + 0.5, 0, 4.1, G, W + 0.1, granite);
        f.block(a + w - 0.5, a + w, 0, 4.1, G, W + 0.1, granite);
        f.block(a, a + w, 4.1, 5.35, G, W + 0.1, trim);
      } else {
        f.glaze({ u: a, w, lo: 1.9, hi: 5.35, back: G, sash: { cols: 9, rows: 6, group: 3, shop: true } });
        f.block(a - 0.06, a + w + 0.06, 1.68, 1.9, W, W + 0.14, trim);
        f.block(a - 0.52, a + w + 0.52, -1.3, 1.15, W, W + 0.09, granite);
        f.rect(a + w / 2 - 0.75, a + w / 2 + 0.75, 0.4, 0.8, W + 0.13, dark);
      }
    });
    f.band(5.95, 6.25, W, W + 0.16, trim);
    f.band(6.25, 6.55, W, W + 0.34, trim);

    // Three storeys in one opening, a panelled spandrel at each floor.
    f.wall(6.7, 18.3, W, white, all.map(([a, w]) => ({ u: a, w, lo: 6.75, hi: 18.1, back: G })));
    for (const [a, w] of all) {
      const wide = w > 4, cols = wide ? 9 : 5;
      for (const [lo, hi] of [[6.8, 9.6], [10.9, 13.8], [15.1, 18.05]])
        f.glaze({ u: a, w, lo, hi, back: G, sash: { cols, rows: 5, ...(wide ? { group: 3 } : {}) } });
      for (const z of [9.6, 13.8]) {
        f.block(a, a + w, z, z + 1.3, G, G + 0.16, inset);
        f.block(a, a + w, z + 1.18, z + 1.3, G, G + 0.3, panel);
        for (let i = 0; i < 3; i++) {
          const x = a + 0.12 + (i * (w - 0.12)) / 3, y = w / 3 - 0.16;
          f.block(x, x + y, z + 0.16, z + 1.06, G + 0.16, G + 0.24, panel);
          f.rect(x + 0.2, x + y - 0.2, z + 0.36, z + 0.86, G + 0.27, inset);
        }
      }
      if (wide) for (const i of [1, 2]) f.block(a + (i * w) / 3 - 0.07, a + (i * w) / 3 + 0.07, 6.8, 18.05, G, G + 0.18, sash);
    }

    // Frieze, bosses and cornice.
    f.wall(18.3, rim, W, white);
    f.band(18.25, 18.4, W, W + 0.1, trim);
    const bosses = Math.round(f.span / 3);
    for (let i = 0; i < bosses; i++) boss(f, ((i + 0.5) * f.span) / bosses, 18.95, 0.2, W, 0.14, sash);
    f.band(19.3, 19.55, W, W + 0.3, trim);
    f.band(19.55, 19.95, W, W + 0.62, trim);
    f.parapet(W, kit.top, rim, 0.5, white, tarred);
    if (!plan) continue;

    // The parapet steps, then peaks.
    const [p, q, top, r, s] = plan.peak.map(u);
    f.gable([[p, rim + 0.2], [q, rim + 0.2], [q, rim + 0.6], [top, rim + 1.7], [r, rim + 0.6], [r, rim + 0.2], [s, rim + 0.2]], rim, W + 0.03, 0.5, white, trim);
    // Corner pavilions: rusticated foot, a door in its own frame, a pediment.
    for (const [k, [a, w]] of ends.entries()) {
      const mid = a + w / 2, half = 3.35, x0 = k ? mid - half : left, x1 = k ? right : mid + half;
      for (const [c, d] of [[x0, a - 0.2], [a + w + 0.2, x1]]) {
        f.block(c, d, 6.6, 18.2, W, W + 0.14, white);
        for (let i = 0; i < 8; i++) f.block(c, d, i ? i * 0.72 + 0.03 : -1.3, (i + 1) * 0.72, W, W + 0.18, granite);
      }
      for (const s of [-1, 1]) f.block(mid + s * (w / 2 - 0.12) - 0.24, mid + s * (w / 2 - 0.12) + 0.24, 0, 5.7, W, W + 0.42, trim);
      f.block(a - 0.15, a + w + 0.15, 4.75, 5.7, W, W + 0.36, trim);
      f.block(a - 0.35, a + w + 0.35, 5.7, 6.05, W, W + 0.7, trim);
      f.gable([[a - 0.3, 6.05], [mid, 6.5], [a + w + 0.3, 6.05]], 6.04, W + 0.62, 0.6, trim, trim);
      boss(f, mid, 5.25, 0.24, W + 0.36, 0.1, trim);
      f.glaze({ u: a + 0.35, w: w - 0.7, lo: 2.9, hi: 4.7, back: 0.34, sash: { cols: 4, rows: 3, shop: true } });
      f.glaze({ u: a + 0.35, w: w - 0.7, lo: 0, hi: 2.75, back: 0.34, sash: { cols: 2, rows: 1, shop: true } });
      f.block(a + 0.35, a + w - 0.35, 2.75, 2.9, 0.34, 0.5, dark);
      const lo = Math.max(x0, 0), hi = Math.min(x1, f.span);
      f.gable([[lo, rim + 0.75], [(lo + hi) / 2, rim + 1.4], [hi, rim + 0.75]], rim, W + 0.05, 0.6, white, trim);
      f.block(x0, x1, 19.3, 19.95, W, W + 0.74, trim);
    }
    if (f === brannan) {
      // Stone piers at the way in, the slanting canopy, the number over it.
      for (const [a, b] of [[845, 865], [1000, 1021], [1120, 1142], [1240, 1262]]) for (let i = 0; i < 8; i++)
        f.block(u(a), u(b), i ? i * 0.72 + 0.03 : 0, (i + 1) * 0.72, W, W + 0.18, granite);
      f.bar(u(952), 4.9, u(1233), 4.5, 0.16, W, W + 2.5, dark);
      f.bar(u(950), 5.06, u(1235), 4.66, 0.08, W, W + 2.6, trim);
      f.block(u(880), u(985), 5.72, 6.9, W, W + 0.42, glassy);
      const long = letters(f, "888", 0, 0, 0.9, 0, trim, false);
      letters(f, "888", u(932.5) - long / 2, 5.86, 0.9, W + 0.46, trim);
      const pole = u(1977);
      kit.solid(f, [pole - 0.05, pole + 0.05], [-0.5, -0.4], rim + 1, rim + 6.2, trim);
    } else {
      // The tower, a third of the way back from the corner.
      const c = [u(1022), u(1188)] as [number, number], d = [-13.4, -5.8] as [number, number], roof = 31.9;
      const grow = ([a, b]: [number, number], by: number): [number, number] => [a - by, b + by];
      kit.solid(f, c, d, kit.top, roof, white);
      for (const [x, y] of [[c[0], d[0]], [c[1], d[0]], [c[0], d[1]], [c[1], d[1]]])
        kit.solid(f, [x - (x === c[1] ? 1.25 : 0.12), x + (x === c[1] ? 0.12 : 1.25)], [y - (y === d[1] ? 1.25 : 0.12), y + (y === d[1] ? 0.12 : 1.25)], kit.top, roof - 1.9, trim);
      kit.solid(f, grow(c, 0.16), grow(d, 0.16), roof - 2.1, roof - 1.75, trim);
      kit.solid(f, grow(c, 0.22), grow(d, 0.22), roof - 1.6, roof - 1.4, trim);
      kit.solid(f, grow(c, 0.3), grow(d, 0.3), roof - 0.5, roof - 0.25, trim);
      kit.solid(f, grow(c, 0.5), grow(d, 0.5), roof - 0.25, roof + 0.1, trim, tarred);
    }
  }
}

/**
 * 651 Brannan, Pinterest's, a plough works before. The opened office was
 * drawn from the city's survey form (assessor's lot 3785-009; see
 * brannanDetail.ts): eight bays on Brannan with balconies up both ends, end
 * bays raised above the parapet, a bracketed entrance four bays wide. This
 * gives the same front to the street. The form itself could not be reached
 * again, so nothing is added to it but the depth of the walls.
 */
function plough(kit: Kit) {
  const pale = stone(0xc9bfa9), trim = stone(0xd8d0bd), red = brick(0x8f5a48), rail = metal(0x3a3f44), dark = metal(0x34383b);
  // The map's painted wall stands 0.19 m out here (facades.ts).
  const n = kit.floors, S = kit.storey, W = 0.8, rim = kit.deck + 0.45;
  const front = kit.fronts.find((f) => f.faces(315, 12))!;
  kit.square([front], W);
  for (const f of kit.fronts) {
    const street = f === front, wall = street ? pale : red, bays = street ? 8 : Math.round(f.span / 5.25), pitch = f.span / bays, pier = 1.05, w = pitch - pier;
    const at = (k: number) => k * pitch + pier / 2, all = Array.from({ length: bays }, (_, k) => k), [left, right] = f.ends(W);
    for (let floor = 0; floor < n; floor++) {
      const z = floor * S;
      f.wall(floor ? z : -1.3, floor < n - 1 ? z + S : rim, W, wall, all.map((k) => {
        const open = street && !floor && k > 1 && k < 6;
        return { u: at(k), w, lo: open ? 0 : z + 0.2 * S, hi: z + (floor ? 0.84 : 0.8) * S, back: open ? 0.28 : 0.4, sash: { cols: open ? 4 : 6, rows: open ? 2 : 4, group: open ? 0 : 2, shop: !floor } };
      }));
      for (const k of all) if (!(street && !floor && k > 1 && k < 6)) f.block(at(k) - 0.08, at(k) + w + 0.08, z + 0.16 * S, z + 0.2 * S, W, W + 0.16, trim);
      if (!street || !floor) continue;
      // Balconies up the end bays.
      for (const k of [0, bays - 1]) {
        balcony(f, at(k) + 0.25, w - 0.5, z + 0.08 * S, W + 0.12, 1.15, rail);
        f.block(at(k) + 0.1, at(k) + w - 0.1, z - 0.02 * S, z + 0.055 * S, W, W + 1.4, pale);
      }
    }
    for (let k = 0; k <= bays; k++) {
      const a = k ? at(k - 1) + w + 0.12 : left, b = k < bays ? at(k) - 0.12 : right;
      f.block(a, b, -1.3, kit.top - 0.35, W, W + 0.16, wall);
      f.block(a - 0.06, b + 0.06, kit.top - 0.6, kit.top - 0.3, W, W + 0.26, trim);
    }
    f.band(kit.top - 0.3, kit.top, W, W + 0.32, trim);
    f.band(kit.top, kit.top + 0.2, W, W + 0.5, trim);
    f.parapet(W, kit.top, rim, 0.5, wall, trim);
    if (!street) continue;
    f.band(0.9 * S, 0.96 * S, W, W + 0.24, trim);
    for (const k of [0, bays - 1]) {
      const a = Math.max(0, k * pitch - 0.2), b = Math.min(f.span, (k + 1) * pitch + 0.2);
      f.gable([[a, rim + 1.15], [b, rim + 1.15]], rim, W + 0.03, 0.5, pale, trim);
      teeth(f, a + 0.3, b - 0.3, 0.95, 0.26, kit.top - 0.35, kit.top + 0.2, W, W + 0.44, trim);
    }
    // The way in: brackets carry a slab across four bays.
    const u0 = at(2) - 0.5, u1 = at(5) + w + 0.5, z = 0.84 * S;
    f.block(u0, u1, z, z + 0.3, W, W + 2.1, dark);
    f.block(u0, u1, z + 0.3, z + 0.42, W, W + 2.2, trim);
    for (const k of [2, 3, 4, 5, 6]) {
      const u = k * pitch;
      f.block(u - 0.34, u + 0.34, 0, z - 0.3, W, W + 0.5, pale);
      f.block(u - 0.46, u + 0.46, z - 0.55, z, W, W + 0.95, trim);
    }
  }
}

export const southern: Record<string, Design> = {
  "b-650-townsend-st": { floors: 5, build: center },
  "b-2300-harrison-st": { floors: 3, build: canning },
  "b-501-folsom-st": { floors: 4, build: gimbel },
  "b-128-king-st": { floors: 5, build: garcia },
  "b-888-brannan-st": { floors: 4, build: battery },
  "b-651-brannan-st": { floors: 4, build: plough },
};
