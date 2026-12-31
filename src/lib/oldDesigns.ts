import type { Point } from "./catalog";
import { civic } from "./civicFronts";
import { downtown } from "./oldDowntown";
import type { Front, Hole, Kit, Paint, Sash } from "./oldFronts";
import { southern } from "./oldSouth";
import { balcony, brick, iron, metal, stone, tarred } from "./oldPaint";
import { warehouses } from "./oldWarehouses";
import { layers } from "./layersFront";
import { visa } from "./visaFront";
import { jackson } from "./oldJackson";
import { corners } from "./oldCorners";
import { offices } from "./oldOffices";
import { skyline } from "./oldSkyline";
import { towers } from "./oldTowers";
import { works } from "./oldWorks";
import { studios } from "./hooper";
import { chinaBasinDesign } from "./chinaBasin";
import { exchangeDesign } from "./exchange";
import { pier70 } from "./pier70";
import { landmark7 } from "./audiffred";
import { telegraphs } from "./postalTelegraph";
import { brannan270 } from "./brannan270";
import { schwabacherDesign } from "./schwabacher";
import { greyhoundDesign } from "./greyhound";
import { rinconAnnexDesign } from "./rinconAnnex";
import { hillsBrosDesign } from "./hillsBros";
import { pioneerDesign } from "./pioneerSquare";
import { southParkDesign } from "./southParkBrick";
import { harrisonDesign } from "./harrison645";
import { alabamaDesign } from "./alabama375";
import { singFatDesign } from "./singFat";
import { californiaDesign } from "./california300";
import { batteryDesign } from "./battery98";
import { townsend144Design } from "./townsend144";
import { market800Design } from "./market800";
import { rhodeIslandDesign } from "./rhodeIsland350";
import { missionDesign } from "./mission981";
import { montgomeryDesign } from "./montgomery44";
import { sansome180Design } from "./sansome180";
import { twentiethDesign } from "./twentieth3130";
import { bealeDesign } from "./beale50";
import { frontDesign } from "./front1";
import { decatur41 } from "./decatur41";
import { eighth680 } from "./eighth680";
import { mariposa2505 } from "./mariposa2505";
import { treat438 } from "./treat438";
import { treat400 } from "./treat400";
import { kansas340 } from "./kansas340";
import { mississippi150 } from "./mississippi150";
import { sixteenth2445 } from "./sixteenth2445";
import { brannan999 } from "./brannan999";
import { bryant2122 } from "./bryant2122";
import { alabama660 } from "./alabama660";
import { treat396 } from "./treat396";
import { treat350 } from "./treat350";
import { potrero255 } from "./potrero255";
import { newMontgomery77 } from "./newMontgomery77";
import { hopkinsDesign } from "./hopkins";
import { mariposa1040 } from "./mariposa1040";
import { flatironDesign } from "./flatiron";
import { hallidieDesign } from "./hallidie";
import { shotwell438 } from "./shotwell438";
import { alabama450 } from "./alabama450";
import { bryant1300 } from "./bryant1300";
import { kansas398 } from "./kansas398";
import { division290 } from "./division290";
import { rhodeIsland251 } from "./rhodeIsland251";
import { mississippi135 } from "./mississippi135";
import { textile660 } from "./textile660";
import { veronica649 } from "./veronica649";
import { koret611 } from "./koret611";
import { howard639 } from "./howard639";
import { merritt612 } from "./merritt612";
import { atlas604 } from "./atlas604";
import { stevenson88 } from "./stevenson88";
import { california430 } from "./california430";
import { market1Design } from "./market1";
import { trunkDesign } from "./trunkFactory";
import { stocktonDesign } from "./stockton48";
import { bryant457Design } from "./bryant457";
import { pacificDesign } from "./pacific450";
import { bryant539Design } from "./bryant539";
import { centers } from "./spurFront";
import { piers } from "./pierFronts";

/**
 * Old fronts one by one, after the city's own preservation files. Counts of
 * bays and storeys, materials and ornament are documented there; sizes were
 * judged from the drawings and photographs in them, not measured.
 */
export type Design = { floors: number; build: (kit: Kit) => void };

/** Place in a run of fronts that look the same way: bays before, bays in all. */
function runs(kit: Kit, bays: (front: Front) => number) {
  const count = new Map(kit.fronts.map((front) => [front, bays(front)]));
  return new Map(kit.fronts.map((front) => {
    const same = kit.fronts.filter((other) => other.faces(front.bearing, 12));
    // Left to right, as the street sees them.
    const along = (f: Front) => f.a[0] * front.dir[0] + f.a[1] * front.dir[1];
    same.sort((a, b) => along(a) - along(b));
    const before = same.slice(0, same.indexOf(front)).reduce((n, f) => n + count.get(f)!, 0);
    return [front, { bays: count.get(front)!, before, total: same.reduce((n, f) => n + count.get(f)!, 0) }];
  }));
}

/**
 * 2 Henry Adams: the Dunham, Carrigan & Hayden warehouse, Leo J. Devlin, 1915,
 * city landmark 283. Four storeys of red brick on heavy timber; 25 bays on
 * Henry Adams, 14 on Alameda, 20 on Vermont, 12 along the old rail spur and 3
 * on Division. Blond belt courses, cast concrete at the heads and feet of the
 * piers, six-part white wood sash, peaked parapets over the end bays, five fire
 * escapes and a raised loading dock are all in the landmark report. Which bays
 * carry the fire escapes is a guess.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2013.1593Lc1.pdf
 */
function dunham(kit: Kit) {
  const red = brick(0x96553f), blond = brick(0xc7ad7e), cast = stone(0xddd7c8), channel = metal(0x7c7974);
  const canvas = metal(0x2a2d36), parging = metal(0x77736d);
  const S = kit.storey, W = 0.42, P = W + 0.2, half = 0.6;
  const order = runs(kit, (f) => (f.span < 3 ? 0 : f.faces(350, 14) && f.span < 22 ? 3 : Math.max(1, Math.round(f.span / 4.4))));
  const rim = kit.deck + 0.6;
  for (const f of kit.fronts) {
    const { bays, before, total } = order.get(f)!;
    const east = f.faces(94, 20), south = f.faces(184, 20), north = bays === 3 && f.faces(350, 14);
    const dressed = east || south || north;
    if (!bays) {
      f.wall(-1, rim, W, red);
      f.parapet(W, kit.top, rim, 0.8, red, tarred);
      continue;
    }
    const pitch = f.span / bays;
    const end = (k: number) => dressed && (north || before + k < 3 || before + k >= total - 3);
    const [left, right] = f.ends(P);
    for (let floor = 0; floor < kit.floors; floor++) {
      const z = floor * S, holes: Hole[] = [];
      for (let k = 0; k < bays; k++) {
        const w = pitch - 2 * half - 0.3, u = k * pitch + (pitch - w) / 2;
        const place = before + k;
        if (floor) {
          holes.push({ u, w, lo: z + 0.25 * S, hi: z + 0.8 * S, sash: { cols: 6, rows: 5, group: 2, white: true } });
          continue;
        }
        // The corner bays stand open as porches; the next two on Division are bricked up.
        const porch = (east && (place === 0 || place === total - 1)) || (south && place === total - 1) || (north && !place);
        if (porch) holes.push({ u: u - 0.2, w: w + 0.4, lo: 0, hi: 0.78 * S, sash: { cols: 4, rows: 3, shop: true } });
        else if (!north) holes.push({ u, w, lo: 0.17 * S, hi: 0.82 * S, sash: { cols: 6, rows: 6, group: 2, white: true, shop: place % 3 !== 1 } });
      }
      f.wall(floor ? z : -1, z + S, W, red, holes);
      if (floor) for (const { u, w, lo } of holes) f.block(u - 0.08, u + w + 0.08, lo - 0.12, lo, W, W + 0.1, red);
    }
    for (let k = 0; k <= bays; k++) {
      const [a, b] = [k ? k * pitch - half : left, k < bays ? k * pitch + half : right];
      f.block(a, b, -1, kit.top - 0.25, W, P, red);
      const c = (Math.max(a, 0) + Math.min(b, f.span)) / 2, wide = k && k < bays ? 1.02 : half * 0.94;
      // A cross at the foot of each pier, a block at its head; at the ends the
      // head runs down beside the window with toothed edges.
      const pale = P + 0.05;
      f.block(c - wide / 2, c + wide / 2, S + 0.44, S + 0.9, W, pale, cast);
      f.block(c - wide * 0.27, c + wide * 0.27, S + 0.2, S + 1.34, W, pale + 0.02, cast);
      if (end(Math.min(k, bays - 1)) || end(Math.max(0, k - 1))) {
        const head = kit.top - 0.75;
        f.block(c - wide * 0.3, c + wide * 0.3, head - 2.3, head, W, pale, cast);
        for (const [drop, high] of [[0, 0.5], [0.95, 0.42], [1.72, 0.36]])
          f.block(c - wide / 2, c + wide / 2, head - drop - high, head - drop, W, pale + 0.02, cast);
      } else f.block(c - wide / 2, c + wide / 2, kit.top - 1.25, kit.top - 0.78, W, pale, cast);
      if (k < bays && end(k)) {
        // The brick course over the street rises to a peak in each end bay.
        const m = (k + 0.5) * pitch, foot = S - 0.18;
        for (const step of [0, 0.24]) {
          f.bar(k * pitch + 0.5, foot + step, m - 0.45, foot + step + 0.62, 0.15, W, P + 0.08 - step / 4, red);
          f.bar(m - 0.45, foot + step + 0.62, m + 0.45, foot + step + 0.62, 0.15, W, P + 0.08 - step / 4, red);
          f.bar(m + 0.45, foot + step + 0.62, (k + 1) * pitch - 0.5, foot + step, 0.15, W, P + 0.08 - step / 4, red);
        }
      }
    }
    f.band(S - 0.42, S - 0.18, W, P + 0.1, red);
    for (let floor = 2; floor < kit.floors; floor++) {
      f.band(floor * S - 0.02, floor * S + 0.26, W, P + 0.03, channel);
      f.band(floor * S + 0.5, floor * S + 0.68, W, P + 0.02, blond);
    }
    f.band(kit.top - 0.42, kit.top - 0.2, W, P + 0.02, red);

    // Flat along the middle, peaked over three bays at each end.
    if (!dressed) {
      f.wall(kit.top - 0.2, rim, W, red);
      f.parapet(W, kit.top, rim, 0.8, red, tarred);
    } else {
      const [a, b] = f.ends(W), profile: Point[] = [];
      const add = (u: number, z: number) => { const last = profile.at(-1); if (!last || Math.hypot(last[0] - u, last[1] - z) > 0.005) profile.push([u, z]); };
      const shape = (t: number) => [0.35, 0.95, 1.15][Math.min(2, Math.floor(Math.min(t, 3 - t)))];
      for (let k = 0; k < bays; k++) {
        const place = before + k, u0 = k ? k * pitch : a, u1 = k < bays - 1 ? (k + 1) * pitch : b;
        const t = place < 3 ? place : place >= total - 3 ? place - total + 3 : -1;
        if (t < 0) { add(u0, rim); add(u1, rim); continue; }
        if (t === 1) {
          const m = (k + 0.5) * pitch;
          for (const [u, z] of [[u0, 1.05], [m - 0.75, 1.3], [m - 0.75, 1.6], [m, 1.72], [m + 0.75, 1.6], [m + 0.75, 1.3], [u1, 1.05]]) add(u, rim + z);
        } else if (t === 0) { add(u0, rim + shape(0)); add(u1, rim + 0.8); }
        else { add(u0, rim + 0.8); add(u1, rim + shape(0)); }
        f.rect(k * pitch + 0.75, (k + 1) * pitch - 0.75, kit.top + 0.35, kit.top + (t === 1 ? 1.85 : 1.45), W + 0.03, parging);
      }
      f.gable(profile, kit.top - 0.2, W, 0.8, red, tarred);
    }
    const stair = (k: number) => f.fireEscape((k + 0.5) * pitch - 2.1, 4.2,
      Array.from({ length: kit.floors - 1 }, (_, i) => (i + 1) * S + 0.6), P, iron);
    if (east && bays > 9) {
      stair(6);
      stair(bays - 6);
      // The dock where wagons once loaded, a raised walk now.
      const [from, to] = [pitch, f.span - 0.5];
      f.block(from, to, -1.2, 0.62, P, 2.7, stone(0x8d8a85));
      for (const h of [1.1, 1.58]) f.block(from, to, h, h + 0.05, 2.58, 2.63, iron);
      for (let u = from; u < to; u += 2.2) f.block(u, u + 0.05, 0.62, 1.6, 2.57, 2.62, iron);
      for (let k = 2; k < bays; k += 3) f.awning(k * pitch + 0.75, (k + 1) * pitch - 0.75, 0.86 * S, 0.68 * S, P, 1.3, canvas);
    } else if (south && bays > 6) {
      stair(4);
      for (let k = bays - 5; k < bays; k++) f.awning(k * pitch + 0.7, (k + 1) * pitch - 0.7, 0.86 * S, 0.68 * S, P, 1.3, canvas);
    } else if (!dressed && bays > 6) stair(Math.round(bays * 0.6));
    if (north) f.awning(0, f.span, 0.93 * S, 0.7 * S, P + 0.12, 1.7, canvas);
    if (east && bays < 9) f.awning(0, f.span, 0.93 * S, 0.7 * S, P + 0.12, 1.7, canvas);
  }
}

/**
 * 101 Townsend: a reinforced concrete warehouse by the engineer A. E. Hornlein,
 * 1913, in the South End district. Eight bays on Second Street and four on
 * Townsend and the alley; steel sash, a belt course over the street floor and
 * a plain cornice; brown over darker brown since the approved work of 2014. Its
 * two metal roof houses would stand on the logo and are left out. The building
 * at 111 Townsend covers its west side.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2013.1211A.pdf
 */
function townsend(kit: Kit) {
  const body = stone(0xa07c58), base = stone(0x6c5747), dark = metal(0x2e2f31);
  const W = 0.42, H = kit.top;
  // The drawings give 16'5", 12' and 18' of 46'5"; an open office keeps the map's even floors.
  const level = (i: number) => (kit.bare ? (i * H) / 3 : [0, 0.354 * H, 0.612 * H, H][i]);
  const rim = kit.deck + 0.6;
  kit.square(kit.fronts.filter((f) => !f.faces(225)), W);
  for (const f of kit.fronts) {
    const second = f.faces(45), front = f.faces(315), alley = f.faces(135);
    if (f.span < 3 || !(second || front || alley)) {
      f.wall(-1, rim, W, body);
      f.parapet(W, H, rim, 0.5, body, tarred);
      continue;
    }
    const bays = second ? 8 : 4, pitch = f.span / bays;
    const w = second ? 0.69 * pitch : 0.78 * pitch;
    for (let floor = 0; floor < 3; floor++) {
      const z = level(floor), holes: Hole[] = [];
      for (let k = 0; k < bays; k++) {
        const u = (k + 0.5) * pitch - w / 2;
        if (floor) {
          const lo = z + 0.42, hi = lo + 2.62;
          if (alley) for (let i = 0; i < 3; i++)
            holes.push({ u: u + (i * w) / 3 + 0.12, w: w / 3 - 0.24, lo, hi, sash: { cols: 4, rows: 6 } });
          else holes.push({ u, w, lo, hi, sash: { cols: second ? 8 : 14, rows: 6, group: second ? 4 : 7 } });
          continue;
        }
        const head = level(1) - 1.05;
        if (alley) {
          if (!k) for (let i = 0; i < 3; i++)
            holes.push({ u: u + (i * w) / 3 + 0.12, w: w / 3 - 0.24, lo: 1.5, hi: head, sash: { cols: 4, rows: 5 } });
          else holes.push({ u: u + 0.6, w: w - 1.2, lo: k === 1 ? 1.9 : 0.1, hi: head, sash: { cols: 6, rows: 6 } });
        } else if ((second && k === 7) || (front && !k)) holes.push({ u: u + 0.9, w: w - 1.8, lo: 0.95, hi: head, sash: { cols: 1, rows: 1, shop: true } });
        else holes.push({ u, w, lo: 0.12, hi: head, sash: { cols: 3, rows: second && !k ? 5 : 2, shop: true } });
      }
      f.wall(floor ? z : -1.2, floor === 2 ? H : level(floor + 1), W, floor ? body : base, holes);
      if (floor) for (const { u, w: wide, lo } of holes) f.block(u - 0.06, u + wide + 0.06, lo - 0.1, lo, W, W + 0.09, body);
    }
    // The belt course, then a string course and the cornice.
    f.band(level(1) - 0.62, level(1) - 0.5, W, W + 0.08, base);
    f.band(level(1) - 0.12, level(1) + 0.18, W, W + 0.22, base);
    f.band(level(1) + 0.18, level(1) + 0.27, W, W + 0.3, base);
    if (!alley) {
      kit.square(kit.fronts.filter((g) => g.faces(45) || g.faces(315)), W);
      f.band(H - 0.62, H - 0.5, W, W + 0.08, body);
      f.wall(H, rim - 0.5, W, body);
      f.band(rim - 0.72, rim - 0.5, W, W + 0.2, body);
      f.band(rim - 0.5, rim - 0.12, W, W + 0.36, body);
      f.band(rim - 0.12, rim, W, W + 0.44, body);
    } else f.wall(H, rim, W, body);
    f.parapet(W, H, rim, 0.5, body, tarred);
    // A steel canopy on hangers over each door.
    if (second || front) {
      const k = second ? 6 : 2, u = k * pitch + 0.2, z = level(1) - 1.55;
      f.block(u, u + pitch - 0.4, z, z + 0.16, W, W + 1.5, dark);
      for (const x of [u + 0.4, u + pitch - 0.85]) f.quad([[x, W, z + 1], [x + 0.05, W, z + 1], [x + 0.05, W + 1.3, z + 0.16], [x, W + 1.3, z + 0.16]], dark, 7, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
}

/**
 * 1355 Market: the Western Furniture Exchange and Merchandise Mart, 1937, later
 * the offices of Twitter. Buff terracotta by Gladding, McBean with Mayan
 * ornament at the friezes, the crown and the entrance; dark cast-iron panels
 * between the windows; a stepped tower with a flagpole. Bays, storeys and the
 * tower's outline follow the elevations in the 2012 permit. The survey gives
 * the whole block the height of the tower and the plain storeys of 1958 and
 * 1963, so here the terracotta stops at the eighth storey as it does on the
 * street, and the rest stands back in stucco. Ninth Street's bays are assumed
 * to be all alike, and the rears are simplified.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2012.0502E.pdf
 */
function mart(kit: Kit) {
  const clay = stone(0xb3a08e), pale = stone(0xc0ae9b), stucco = stone(0xa3978b), granite = stone(0x625c57);
  const iron = metal(0x54453f), bronze = 0x4d392c, ornament = 0xb9a591, red = metal(0x7c2a26), white = metal(0xe4ddcf);
  const S = kit.storey, W = 1.15, P = W + 0.36, half = 0.86;
  const parapet = 8 * S, eave = 2 * S - 0.95, rim = kit.deck + 0.6;
  const window = (u: number, w: number, z: number, v: number, dark = iron) => ({ u, w, lo: z + 0.32 * S, hi: z + 0.86 * S, back: v, sash: { cols: 4, rows: 4 }, dark });

  /** Windows and dark panels in one tall slot. */
  const slot = (f: Front, u: number, w: number, from: number, to: number, back = W - 0.42) => {
    for (let floor = from; floor < to; floor++) {
      const z = floor * S;
      f.glaze(window(u, w, z, back));
      f.block(u, u + w, z - 0.14 * S, z + 0.32 * S, back, back + 0.16, iron);
      if (floor === to - 1) f.block(u, u + w, z + 0.86 * S, z + S, back, back + 0.16, iron);
    }
  };
  /** The street storeys of one bay: shop, dark panel, a row of windows. */
  const street = (f: Front, u: number, w: number, door = false) => {
    const back = W - 0.5;
    f.glaze({ u, w, lo: door ? 0 : 0.4, hi: S - 0.85, back, sash: { cols: 3, rows: door ? 2 : 1, shop: true } });
    if (!door) f.block(u, u + w, -1, 0.4, back, back + 0.2, granite);
    f.block(u, u + w, S - 0.85, S + 0.42, back, back + 0.2, iron);
    f.glaze({ u, w, lo: S + 0.42, hi: eave, back, sash: { cols: 6, rows: 3, group: 2 } });
  };

  const market = kit.fronts.find((f) => f.faces(315) && f.span > 100)!;
  const ninth = kit.fronts.find((f) => f.faces(45) && f.span > 80), tenth = kit.fronts.find((f) => f.faces(225) && f.span > 49);
  kit.square(kit.fronts.filter((f) => f === market || f === ninth || f === tenth), P);
  for (const f of kit.fronts) {
    if (f !== market && f !== ninth && f !== tenth) {
      // Plain walls round the yard behind.
      const bays = Math.max(1, Math.round(f.span / 4.4)), pitch = f.span / bays;
      for (let floor = 0; floor < kit.floors; floor++) {
        const holes: Hole[] = [];
        if (floor) for (let k = 0; k < bays; k++)
          holes.push({ u: (k + 0.5) * pitch - 0.95, w: 1.9, lo: (floor + 0.3) * S, hi: (floor + 0.78) * S, back: 0.1, sash: { cols: 4, rows: 4, group: 2 } });
        f.wall(floor ? floor * S : -1.5, (floor + 1) * S, 0.34, stucco, holes);
      }
      f.wall(kit.top, rim, 0.34, stucco);
      f.parapet(0.34, kit.top, rim, 0.6, stucco, tarred);
      continue;
    }

    // Bays from left to right, in the proportions of the drawings.
    type Bay = { kind: "pair" | "single" | "shoulder" | "tower"; w: number };
    const pairs = (n: number, w = 6.05): Bay[] => Array.from({ length: n }, () => ({ kind: "pair", w }));
    const list: Bay[] = f === market
      ? [...pairs(4), { kind: "single", w: 8 }, ...pairs(5), { kind: "shoulder", w: 6.2 }, { kind: "tower", w: 12.4 }, { kind: "shoulder", w: 6.2 }, ...pairs(5), { kind: "single", w: 8 }]
      : f === ninth ? pairs(16) : [{ kind: "single", w: 7.4 }, ...pairs(6), { kind: "single", w: 7.4 }];
    const scale = f.span / list.reduce((n, bay) => n + bay.w, 0);
    const [left, right] = f.ends(P);
    let u = 0;
    f.close(P, -1.5, parapet + 0.3, clay);

    f.band(eave, 2 * S + 0.5, W - 0.3, W + 0.2, clay);
    list.forEach((bay, k) => {
      const w = bay.w * scale, a = k ? u : left, b = k < list.length - 1 ? u + w : right;
      const mid = u + w / 2, one = 1.95;
      const from = (p: number) => (k ? u : f.ends(p)[0]), to = (p: number) => (k < list.length - 1 ? u + w : f.ends(p)[1]);
      if (bay.kind === "pair" || bay.kind === "single") {
        const pair = bay.kind === "pair", open = pair ? w - 2 * half : 4.1, edge = (w - open) / 2;
        const door = f === market ? k % 3 === 1 || k === 4 : k % 4 === 2;
        // Piers, plain below and channelled above.
        f.wall(-1.5, 1.1, P, granite, [], a, u + edge);
        f.wall(-1.5, 1.1, P, granite, [], u + w - edge, b);
        for (const [x0, x1] of [[a, u + edge], [u + w - edge, b]]) f.wall(1.1, eave, P, clay, [], x0, x1);
        f.side(u + edge, W - 0.5, P, -1.5, eave, clay, 1);
        f.side(u + w - edge, W - 0.5, P, -1.5, eave, clay, -1);
        f.flat(u + edge, u + w - edge, W - 0.5, W + 0.2, eave, clay, false);
        street(f, u + edge, open, door);
        f.carved(u + edge - 0.1, u + w - edge + 0.1, eave + 0.22, 2 * S + 0.32, W + 0.24, ornament);
        for (const [x0, x1] of [[a, u + edge - 0.1], [u + w - edge + 0.1, b]]) f.wall(eave, 2 * S + 0.5, P + 0.06, pale, [], x0, x1);
        f.flat(a, u + edge - 0.1, W, P + 0.06, 2 * S + 0.5, pale); f.flat(u + w - edge + 0.1, b, W, P + 0.06, 2 * S + 0.5, pale);
        f.side(u + edge - 0.1, W, P + 0.06, eave, 2 * S + 0.5, pale, 1); f.side(u + w - edge + 0.1, W, P + 0.06, eave, 2 * S + 0.5, pale, -1);

        // The shaft of the wall: terracotta uprights, dark slots between them.
        const lo = 2 * S + 0.5, high = parapet + (pair ? 0.35 : 1.75), slots = pair ? [mid - 0.3 - one, mid + 0.3] : [mid - one / 2];
        const tall = parapet - 0.95;
        let x = from(W);
        for (const s of slots) {
          f.wall(lo, tall, W, clay, [], x, s);
          f.side(s, W - 0.42, W, lo, tall, clay, 1);
          f.side(s + one, W - 0.42, W, lo, tall, clay, -1);
          f.flat(s, s + one, W - 0.42, W, lo, clay);
          f.flat(s, s + one, W - 0.42, W, tall, clay, false);
          slot(f, s, one, 2, 8);
          x = s + one;
        }
        f.wall(lo, tall, W, clay, [], x, to(W));
        // Steps from the wall out to the pier and back.
        for (const [x0, x1, near] of [[a, u + half * 0.62, 1], [u + w - half * 0.62, b, 0]] as const) {
          f.wall(lo, high, P, pale, [], x0, x1);
          f.side(near ? x1 : x0, W, P, lo, high, pale, near ? 1 : -1);
          f.flat(x0, x1, W - 0.35, P, high, pale);
          f.rect(near ? x1 - 0.2 : x0 + 0.12, near ? x1 - 0.12 : x0 + 0.2, lo + 0.4, high - 0.6, P + 0.015, stone(0x84766a));
        }
        if (pair) f.block(mid - 0.2, mid + 0.2, lo, tall + 0.1, W, W + 0.16, pale);
        else for (const at of [mid - one / 2 - 0.75, mid + one / 2 + 0.25]) f.block(at, at + 0.5, lo, high - 0.5, W, W + 0.2, pale);
        // The carved parapet over the eighth storey.
        const c0 = u + half * 0.62, c1 = u + w - half * 0.62;
        f.wall(tall, high - 0.3, W, clay, [], c0, c1);
        f.carved(c0 + 0.1, c1 - 0.1, tall + 0.1, parapet + 0.02, W + 0.1, ornament, 1.05);
        f.block(c0, c1, parapet + 0.05, parapet + 0.3, W - 0.35, W + 0.16, pale);
        f.block(c0, c1, tall - 0.12, tall + 0.06, W, W + 0.14, pale);
        if (!pair) {
          f.carved(mid - 1.05, mid + 1.05, parapet - 0.2, parapet + 1.25, W + 0.26, ornament, 1.45);
          for (const at of [-1.6, 1.12]) f.block(mid + at, mid + at + 0.48, parapet - 0.6, parapet + 1.5, W - 0.35, W + 0.32, pale);
          f.block(c0, c1, parapet + 1.25, high - 0.12, W - 0.35, W + 0.2, pale);
        }
        f.quad([[from(W - 0.35), W - 0.35, parapet - 0.4], [to(W - 0.35), W - 0.35, parapet - 0.4], [to(W - 0.35), W - 0.35, parapet + (pair ? 0.3 : 1.5)], [from(W - 0.35), W - 0.35, parapet + (pair ? 0.3 : 1.5)]],
          clay, kit.heading([-f.n[0], -f.n[1]]), [[0, 0], [w, 0], [w, 1], [0, 1]]);
        // The marquee over the garage on Tenth, and the canopy of the new lobby.
        if ((f === market && k === 4) || (f === tenth && k === list.length - 1)) {
          f.block(mid - 2.6, mid + 2.6, S - 0.8, S - 0.3, W, W + 2.1, metal(0x3b3937));
          for (const h of [S - 0.68, S - 0.48]) f.block(mid - 2.64, mid + 2.64, h, h + 0.06, W, W + 2.15, metal(0xa8a39b));
        }
      } else if (bay.kind === "shoulder") {
        const V = W + 0.42, top = 9 * S - 0.4, box = 10.35 * S;
        const holes: Hole[] = [{ u: mid - 0.95, w: 1.9, lo: 0.9, hi: S - 0.6, back: W, sash: { cols: 2, rows: 3, shop: true } }, { u: mid - 0.95, w: 1.9, lo: S, hi: eave, back: W, sash: { cols: 4, rows: 4 } }];
        f.wall(-1.5, 0.9, V, granite, [], u, u + w);
        f.wall(0.9, S - 0.4, V, clay, [holes[0]], u, u + w);
        f.wall(S - 0.4, eave, V, clay, [holes[1]], u, u + w);
        f.wall(eave, 2 * S + 0.5, V + 0.06, clay, [], u, u + w);
        f.flat(u, u + w, V, V + 0.06, 2 * S + 0.5, clay);
        f.carved(mid - 1.3, mid + 1.3, eave + 0.22, 2 * S + 0.32, V + 0.12, ornament);
        f.wall(2 * S + 0.5, top, V, clay, [{ u: mid - one / 2, w: one, lo: 2 * S + 0.6, hi: top - 0.9, back: W - 0.1 }], u, u + w);
        slot(f, mid - one / 2, one, 2, 9, W - 0.1);
        for (const at of [-1.75, 1.3]) f.block(mid + at, mid + at + 0.45, 2 * S + 0.5, top + 0.35, W, V + 0.2, pale);
        f.carved(mid - 1.2, mid + 1.2, top - 0.85, top - 0.05, V + 0.08, ornament, 0.8);
        f.block(u, u + w, top, top + 0.3, 0, V + 0.1, pale);
        // The glazed room of 1958 above it.
        f.wall(top + 0.3, box, V - 0.25, stucco, [{ u: u + 0.5, w: w - 1, lo: top + 0.9, hi: box - 0.75, back: V - 0.6, sash: { cols: 4, rows: 2, group: 2 } }], u, u + w);
        f.flat(u, u + w, 0, V - 0.25, box, tarred);
        f.wall(box, rim, 0.14, stucco, [], u, u + w);
        for (const [x, side] of [[u, -1], [u + w, 1]] as [number, 1 | -1][]) {
          f.side(x, 0, V, -1.5, top, clay, side);
          f.side(x, 0, V - 0.25, top + 0.3, box, stucco, side);
        }
      } else {
        const V = W + 1.15, bays3 = [mid - 3.05, mid - 0.9, mid + 1.25], wide = 1.8, crown = kit.deck + 1.7;
        const beam = 10.05 * S, panel = 10.32 * S;
        // Three doors two storeys tall behind pierced bronze screens.
        f.wall(-1.5, 0, V, granite, [], u, u + w);
        f.wall(0, eave, V, clay, bays3.map((x) => ({ u: x, w: wide, lo: 0, hi: eave - 0.35, back: V - 0.95 })), u, u + w);
        for (const [x0, x1] of [[u - 0.02, bays3[0] - 0.12], [bays3[2] + wide + 0.12, u + w + 0.02]]) f.block(x0, x1, 0, 1.1, V - 0.2, V + 0.04, granite);
        for (const x of bays3) {
          f.glaze({ u: x, w: wide, lo: 0, hi: 2.6, back: V - 0.95, sash: { cols: 2, rows: 2, shop: true } });
          f.carved(x, x + wide, 2.6, eave - 0.35, V - 0.9, bronze, wide / 2);
          f.block(x, x + wide, 2.5, 2.72, V - 0.95, V - 0.78, metal(0x3a2c24));
        }
        for (const x of [bays3[0] - 0.36, bays3[1] - 0.36, bays3[2] - 0.36, bays3[2] + wide]) {
          f.carved(x, x + 0.36, eave - 1.5, eave + 0.1, V + 0.12, ornament, 0.36);
          f.block(x, x + 0.36, eave - 1.5, eave + 0.1, V, V + 0.11, pale);
        }
        f.wall(eave, 2 * S + 0.5, V, clay, [], u, u + w);
        f.carved(u + 0.3, u + w - 0.3, eave + 0.2, 2 * S + 0.36, V + 0.1, ornament);
        f.block(u - 0.05, u + w + 0.05, 2 * S + 0.36, 2 * S + 0.55, V - 0.2, V + 0.16, pale);
        // The shaft: three slots, then the wide window cut in 1958 under its beam.
        f.wall(2 * S + 0.5, 9 * S, V, clay, bays3.map((x) => ({ u: x, w: wide, lo: 2 * S + 0.6, hi: 9 * S - 0.15, back: V - 0.5 })), u, u + w);
        for (const x of bays3) slot(f, x, wide, 2, 9, V - 0.5);
        for (const x of [bays3[1] - 0.29, bays3[2] - 0.29]) f.block(x, x + 0.23, 2 * S + 0.55, 9 * S - 0.3, V, V + 0.18, pale);
        f.wall(9 * S, beam, V, clay, [{ u: bays3[0], w: bays3[2] + wide - bays3[0], lo: 9 * S + 0.1, hi: beam - 0.05, back: V - 0.5, sash: { cols: 6, rows: 2, group: 2 } }], u, u + w);
        f.block(bays3[0] - 0.3, bays3[2] + wide + 0.3, beam, panel, V - 0.2, V + 0.14, stone(0x9f9488));
        f.wall(beam, kit.top, V, clay, [], u, u + w);
        for (const [x, side] of [[u, -1], [u + w, 1]] as [number, 1 | -1][]) f.side(x, 0, V, -1.5, kit.top, clay, side);
        // Ribs either side, stepping in towards the crown.
        for (const s of [-1, 1]) for (const [at, wideRib, out, up] of [[5.55, 0.62, 0.3, kit.top - 1.1], [4.75, 0.62, 0.46, kit.top + 0.1], [3.95, 0.62, 0.34, kit.top + 0.6]]) {
          const x = mid + s * at * scale - wideRib / 2;
          f.block(x, x + wideRib, 2 * S + 0.55, up, V - 0.3, V + out, pale);
          f.carved(x, x + wideRib, up - 1.3, up - 0.1, V + out + 0.02, ornament, wideRib);
        }
        // The crown stands clear above the roof: carved panels, a toothed band,
        // a cap that steps in, the flagpole.
        const deep = -6.2, c = [u + 0.7, u + w - 0.7] as Point, base = kit.top - 0.1;
        kit.solid(f, c, [deep, V - 0.1], base, crown, clay);
        for (let i = 0; i < 3; i++) {
          const x = c[0] + 0.5 + (i * (c[1] - c[0] - 1)) / 3, wideP = (c[1] - c[0] - 1) / 3;
          f.carved(x + 0.18, x + wideP - 0.18, panel + 0.1, crown - 0.3, V + 0.06, ornament, wideP - 0.36);
          f.block(x - 0.16, x + 0.16, panel, crown - 0.1, V - 0.1, V + 0.22, pale);
        }
        f.block(c[1] - 0.66, c[1] - 0.34, panel, crown - 0.1, V - 0.1, V + 0.22, pale);
        f.wall(kit.top, crown, V, clay, [], c[0], c[1]);
        for (const [x, side] of [[c[0], -1], [c[1], 1]] as [number, 1 | -1][]) f.side(x, V - 0.1, V, kit.top, crown, clay, side);
        kit.solid(f, [c[0] - 0.15, c[1] + 0.15], [deep - 0.15, V + 0.12], crown, crown + 0.22, pale);
        kit.solid(f, c, [deep, V - 0.03], crown + 0.22, crown + 0.85, clay);
        for (let x = c[0] + 0.1; x < c[1] - 0.2; x += 0.62) f.block(x, x + 0.3, crown + 0.22, crown + 0.85, V - 0.03, V + 0.14, pale);
        kit.solid(f, [c[0] - 0.1, c[1] + 0.1], [deep - 0.1, V + 0.18], crown + 0.85, crown + 1.05, pale);
        for (let i = 0; i < 4; i++) {
          const inset = 0.7 + i * 1.0;
          kit.solid(f, [c[0] + inset, c[1] - inset], [deep + inset * 0.62, V - inset * 0.62], crown + 1.05 + i * 0.42, crown + 1.47 + i * 0.42, i % 2 ? clay : pale, pale, 0.18);
        }
        const hub = (deep + V) / 2, foot = crown + 2.7;
        kit.solid(f, [mid - 0.8, mid + 0.8], [hub - 0.8, hub + 0.8], foot, foot + 0.55, pale, pale, 0.15);
        kit.solid(f, [mid - 0.15, mid + 0.15], [hub - 0.15, hub + 0.15], foot + 0.5, foot + 8.4, white, white, 0.05);
      }
      // Stucco storeys behind the terracotta.
      if (bay.kind === "pair" || bay.kind === "single") {
        const back = 0.14, x0 = from(back), x1 = to(back);
        f.flat(u, u + w, back, W - 0.3, parapet, tarred);
        f.wall(parapet, 9 * S + 0.3, back, stucco, [mid - 2, mid + 0.4].map((x) => ({ u: x, w: 1.6, lo: parapet + 1.1, hi: 9 * S - 0.7, back: 0.03, sash: { cols: 2, rows: 2 } })), x0, x1);
        f.block(u - 0.3, u + 0.3, parapet, 9 * S + 0.42, back, back + 0.22, stucco);
        for (const floor of [9, 10])
          f.wall(floor * S + (floor === 9 ? 0.3 : 0), (floor + 1) * S, back, stucco, [{ u: u + 0.12, w: w - 0.24, lo: floor * S + 1.35, hi: floor * S + 2.95, back: 0.03, sash: { cols: 6, rows: 1, group: 2 } }], x0, x1);
        f.wall(kit.top, rim, back, stucco, [], x0, x1);
      }
      u += w;
    });
    f.parapet(0.14, kit.top, rim, 0.5, stucco, tarred);
    if (f === tenth) {
      // The upright sign on the Tenth Street corner: red, lettered SF MART.
      const at = 0.5, v0 = P + 0.35, v1 = P + 2.2, lo = 2 * S + 1.2, hi = 4 * S + 1.6;
      f.block(at, at + 0.42, lo, hi, v0, v1, red);
      f.block(at - 0.03, at + 0.45, hi, hi + 0.3, v0 + 0.25, v1 - 0.25, red);
      f.block(at - 0.04, at + 0.46, lo - 0.16, lo, v0 - 0.06, v1 + 0.06, white);
      for (const h of [lo + 1, hi - 1]) f.block(at + 0.12, at + 0.3, h, h + 0.12, P, v0, iron);
      const glyphs: Record<string, string> = { S: "111100111001111", F: "111100110100100", M: "101111111101101", A: "010101111101101", R: "110101110101101", T: "111010010010010" };
      const cell = (hi - lo - 0.7) / 6;
      [..."SFMART"].forEach((letter, i) => {
        const top = hi - 0.35 - i * cell, px = (v1 - v0 - 0.7) / 3, pz = (cell - 0.35) / 5;
        [...glyphs[letter]].forEach((on, j) => {
          if (on === "0") return;
          const row = Math.floor(j / 3), col = j % 3, z = top - (row + 1) * pz;
          // Read from up Tenth Street and from down it.
          for (const [x, side] of [[at - 0.03, -1], [at + 0.45, 1]] as [number, 1 | -1][]) {
            const v = side < 0 ? v1 - 0.35 - (col + 1) * px : v0 + 0.35 + col * px;
            f.side(x, v, v + px * 1.02, z, z + pz * 1.02, white, side);
          }
        });
      });
    }
  }
}

/**
 * 85 Second Street: the Wells Fargo building at Mission, by Percy & Hamilton,
 * 1898, repaired after 1906. Two storeys of pale stone, five of tan brick with
 * paired windows set back between plain piers, a low attic and a heavy dark
 * cornice; seven bays on Second Street with an arched entrance in the middle,
 * five on Mission. Read from the photograph in the city's Transit Center
 * survey; the two rear walls are a guess.
 * https://sfplanning.s3.amazonaws.com/archives/documents/4039-Final%20Transit%20Center.pdf
 */
function wells(kit: Kit) {
  const tan = brick(0x9f8972), pale = stone(0xc3bfb6), dark = metal(0x2c3330), cream = stone(0xb7a48e), slate = metal(0x47545a);
  const S = kit.storey, W = 0.45, P = W + 0.38, n = kit.floors;
  const attic = (n - 1) * S + 0.1, rim = kit.deck + 0.8;
  kit.square(kit.fronts.filter((f) => f.faces(225) || f.faces(135)), P);
  for (const f of kit.fronts) {
    const second = f.faces(225), mission = f.faces(135);
    if (!second && !mission) {
      const bays = Math.round(f.span / 5.2), pitch = f.span / bays;
      for (let floor = 0; floor < n; floor++) {
        const holes: Hole[] = floor > 1 ? Array.from({ length: bays }, (_, k) => ({ u: (k + 0.5) * pitch - 0.75, w: 1.5, lo: (floor + 0.24) * S, hi: (floor + 0.72) * S, arch: 0.22, sash: { cols: 1, rows: 2 } })) : [];
        f.wall(floor ? floor * S : -1, (floor + 1) * S, W, tan, holes);
      }
      f.wall(kit.top, rim, W, tan);
      f.parapet(W, kit.top, rim, 0.6, tan, tarred);
      continue;
    }
    const bays = second ? 7 : 5, corner = 2.6, pitch = (f.span - 2 * corner) / bays;
    const open = pitch - 2.1, at = (k: number) => corner + k * pitch + (pitch - open) / 2;
    const middle = second ? 3 : -1;
    const [left, right] = f.ends(P);

    // Stone below: broad openings to the street, paired windows over them.
    const shop = 0.82 * S, sill = S + 0.22 * S, head = S + 0.84 * S;
    f.wall(-1, S, W, pale, Array.from({ length: bays }, (_, k) => k === middle
      ? { u: at(k) + 0.25, w: open - 0.5, lo: 0, hi: shop, back: -0.35, sash: { cols: 2, rows: 3, shop: true } }
      : { u: at(k), w: open, lo: 0.1, hi: shop, back: 0.12 }));
    for (let k = 0; k < bays; k++) if (k !== middle) {
      f.glaze({ u: at(k), w: open, lo: 1.15, hi: shop, back: 0.12, sash: { cols: 3, rows: 3, shop: true } });
      f.block(at(k), at(k) + open, 0.1, 1.15, 0.12, 0.2, slate);
    }
    f.wall(S, 2 * S, W, pale, Array.from({ length: bays }, (_, k) => k === middle
      ? [{ u: at(k) - 0.1, w: open + 0.2, lo: S + 0.55, hi: 2 * S - 0.45, arch: open / 2 + 0.05, sash: { cols: 6, rows: 5, group: 3 } }]
      : [0, 1].map((i) => ({ u: at(k) + (i * (open + 0.6)) / 2, w: (open - 0.6) / 2, lo: sill, hi: head, sash: { cols: 1, rows: 2 } }))).flat());
    for (let k = 0; k <= bays; k++) {
      // Giant pilasters with a plain cap, and the wide corners.
      const x0 = k ? at(k - 1) + open + 0.2 : left, x1 = k < bays ? at(k) - 0.2 : right;
      f.block(x0, x1, -1, S - 0.35, W, P, pale);
      f.block(x0 - 0.1, x1 + 0.1, S - 0.8, S - 0.55, W, P + 0.1, pale);
      f.block(x0, x1, S + 0.3, 2 * S - 0.6, W, P - 0.12, pale);
    }
    f.band(S - 0.35, S, W, P + 0.14, pale);
    f.band(S, S + 0.24, W, P + 0.42, pale);
    f.band(2 * S - 0.6, 2 * S - 0.2, W, P + 0.1, pale);
    f.band(2 * S - 0.2, 2 * S + 0.1, W, P + 0.5, stone(0x9c988f));
    if (second) {
      // A balustrade across the arch, on brackets over the door.
      const u0 = at(3) - 0.5, u1 = at(3) + open + 0.5;
      f.block(u0, u1, S + 0.24, S + 0.42, W, P + 0.75, pale);
      f.block(u0, u1, S + 1.12, S + 1.28, P + 0.5, P + 0.72, pale);
      for (let u = u0 + 0.1; u < u1; u += 0.36) f.block(u, u + 0.16, S + 0.42, S + 1.12, P + 0.54, P + 0.68, pale);
      for (const u of [u0, u1 - 0.5]) f.block(u, u + 0.5, S - 1, S + 0.24, W, P + 0.62, pale);
      f.block(at(3) + open / 2 - 0.28, at(3) + open / 2 + 0.28, 2 * S - 1, 2 * S - 0.2, W, P + 0.3, pale);
      f.block(u0 + 0.5, u1 - 0.5, 2 * S + 0.1, 2 * S + 0.62, W, P + 0.55, pale);
    }

    // Brick above.
    for (let floor = 2; floor < n; floor++) {
      const z = floor * S, top = floor === n - 1, lo = z + (top ? 0.36 : 0.27) * S, hi = z + (top ? 0.7 : 0.79) * S;
      const holes: Hole[] = [];
      for (let k = 0; k < bays; k++) for (const i of [0, 1])
        holes.push({ u: at(k) + (i * (open + 0.66)) / 2, w: (open - 0.66) / 2, lo, hi, sash: { cols: 1, rows: 2 } });
      f.wall(z, z + S, W, tan, holes);
      for (let k = 0; k < bays; k++) {
        f.block(at(k) - 0.05, at(k) + open + 0.05, lo - 0.2, lo, W, W + 0.24, cream);
        f.block(at(k) - 0.05, at(k) + open + 0.05, hi, hi + 0.24, W, W + 0.12, cream);
        // The stubby pale column between each pair.
        f.block(at(k) + open / 2 - 0.2, at(k) + open / 2 + 0.2, lo, hi, W, W + 0.17, cream);
        f.block(at(k) + open / 2 - 0.3, at(k) + open / 2 + 0.3, hi - 0.24, hi, W, W + 0.22, cream);
      }
    }
    for (let k = 0; k <= bays; k++) {
      const x0 = k ? at(k - 1) + open + 0.32 : left, x1 = k < bays ? at(k) - 0.32 : right;
      f.block(x0, x1, 2 * S + 0.1, attic - 0.62, W, P, tan);
      f.block(x0 - 0.1, x1 + 0.1, attic - 0.98, attic - 0.62, W, P + 0.1, cream);
      f.block(x0 - 0.18, x1 + 0.18, attic - 0.62, attic - 0.32, W, P + 0.2, cream);
    }
    f.band(attic - 0.32, attic + 0.1, W, P + 0.3, cream);
    f.band(kit.top - 0.75, kit.top - 0.45, W, P, cream);

    // The cornice: a bed moulding, brackets, a deep dark overhang.
    f.band(kit.top - 0.45, kit.top - 0.1, W, P + 0.24, dark);
    const count = Math.round(f.span / 1.25);
    for (let i = 0; i <= count; i++) {
      const u = -P + ((f.span + 2 * P - 0.42) * i) / count;
      f.block(u, u + 0.42, kit.top - 0.1, kit.top + 0.38, W, P + 1.05, dark);
    }
    f.band(kit.top - 0.1, kit.top + 0.38, W, P + 0.3, dark);
    f.band(kit.top + 0.38, kit.top + 0.72, W, P + 1.25, dark);
    f.band(kit.top + 0.72, kit.top + 1.06, W, P + 1.5, dark);
    f.wall(kit.top + 1.06, rim, W, dark);
    f.parapet(W, kit.top, rim, 0.6, tan, tarred);
  }
}

/**
 * 665 Third Street: the M.J. Brandenstein (MJB) coffee works, 1916, in the
 * South End district. Reinforced concrete, five storeys; nine bays on Third
 * Street, ten on the open side, nine on Clarence Place, all filled with steel
 * sash of many small panes; a cornice on Third Street alone. Bays, storeys and
 * sash come from the city's drawings. The paint colour is a guess.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcmotions/R713.pdf
 */
function brandenstein(kit: Kit) {
  const paint = stone(0xaea38f), trim = stone(0xbeb4a1), dark = metal(0x34373a);
  const S = kit.storey, W = 0.42, rim = kit.deck + 0.6;
  kit.square(kit.fronts.filter((f) => f.faces(225)), W);
  for (const f of kit.fronts) {
    const third = f.faces(225), side = f.faces(315), lane = f.faces(45);
    if (!third && !side && !lane) {
      f.wall(-1, rim, W, paint);
      f.parapet(W, kit.top, rim, 0.6, paint, tarred);
      continue;
    }
    const bays = side ? 10 : 9, pitch = f.span / bays, w = side ? 0.74 * pitch : 0.76 * pitch;
    for (let floor = 0; floor < kit.floors; floor++) {
      const z = floor * S, holes: Hole[] = [];
      for (let k = 0; k < bays; k++) {
        const u = (k + 0.5) * pitch - w / 2;
        if (floor) holes.push({ u, w, lo: z + 0.2 * S, hi: z + 0.83 * S, sash: { cols: 8, rows: 6, group: 4 } });
        else if (third) {
          const door = k === 4 || k === 7;
          holes.push({ u, w, lo: door ? 0 : 0.12, hi: 0.83 * S, sash: door ? { cols: 2, rows: 3, shop: true } : { cols: 4, rows: 4, group: 2, shop: true } });
        } else if (lane) holes.push({ u: u + 0.1, w: w - 0.2, lo: 0, hi: 0.72 * S, back: 0.02, ...(k % 3 === 1 ? { sash: { cols: 3, rows: 2, shop: true } } : { fill: dark }) });
        else if ([1, 2, 3, 7].includes(k)) holes.push({ u, w, lo: 0.1, hi: 0.62 * S, sash: { cols: 3, rows: 1, shop: true } });
        else if (!k) holes.push({ u, w, lo: 0, hi: 0.66 * S, back: 0.02, fill: dark });
      }
      f.wall(floor ? z : -1.2, z + S, W, paint, holes);
      if (floor || third) for (const { u, lo } of holes) if (lo > z) f.block(u - 0.08, u + w + 0.08, lo - 0.16, lo, W, W + 0.12, trim);
    }
    if (third) {
      f.band(S - 0.28, S - 0.06, W, W + 0.14, trim);
      f.band(kit.top - 0.42, kit.top - 0.2, W, W + 0.16, trim);
      f.wall(kit.top, rim, W, paint);
      const count = Math.round(f.span / 0.8);
      for (let i = 0; i < count; i++) { const u = (i + 0.3) * (f.span / count); f.block(u, u + 0.32, kit.top - 0.2, kit.top + 0.12, W, W + 0.4, trim); }
      f.band(kit.top + 0.12, kit.top + 0.4, W, W + 0.62, trim);
      f.band(kit.top + 0.4, kit.top + 0.56, W, W + 0.78, trim);
      f.block(f.span - 0.55, f.span - 0.25, 1.35 * S, 2.7 * S, W + 0.3, W + 1.35, dark); // the plain upright sign
      for (const h of [1.5, 2.5]) f.block(f.span - 0.45, f.span - 0.35, h * S, h * S + 0.1, W, W + 0.3, iron);
    } else f.wall(kit.top, rim, W, paint);
    f.parapet(W, kit.top, rim, 0.6, paint, tarred);
    if (lane) f.fireEscape(5.5 * pitch - 2.2, 4.4, Array.from({ length: kit.floors - 1 }, (_, i) => (i + 1) * S + 0.2), W, iron);
  }
}

/**
 * 731 Market: the Bancroft Building, Cunningham & Politeo, 1908. Six storeys,
 * five bays, brick faced in painted stucco: an arcade to the street, a plain
 * shaft with quoined end bays, shallow arches with keystones across the middle
 * of the fifth storey, scrolls on its piers, an attic, and a bracketed,
 * dentilled cornice. The rear on Stevenson Street has paired windows and two
 * fire escapes. All of it is in the photographs of the 2013 permit.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2013.0140H.pdf
 */
function bancroft(kit: Kit) {
  const paint = stone(0xb0aa9e), trim = stone(0xc6c1b5), green = stone(0x565c55), back = stone(0xb3a892);
  const S = kit.storey, W = 0.45, n = kit.floors, rim = kit.deck + 0.6;
  kit.square(kit.fronts.filter((f) => (f.faces(315) && f.span > 20) || f.faces(135)), W);
  for (const f of kit.fronts) {
    const market = f.faces(315) && f.span > 20, rear = f.faces(135);
    if (!market && !rear) {
      // Party walls, bare where they rise over the neighbours.
      f.wall(-1, rim, W, back);
      f.parapet(W, kit.top, rim, 0.6, back, tarred);
      continue;
    }
    if (rear) {
      const bays = 6, pitch = f.span / bays;
      for (let floor = 0; floor < n; floor++) {
        const holes: Hole[] = [];
        for (let k = 0; k < bays; k++) for (const i of [-1, 1]) {
          if (floor) holes.push({ u: (k + 0.5) * pitch + (i < 0 ? -1.75 : 0.25), w: 1.5, lo: (floor + 0.22) * S, hi: (floor + 0.8) * S, sash: { cols: 1, rows: 2 } });
          else if (i > 0) holes.push({ u: (k + 0.5) * pitch - 1.5, w: 3, lo: 0, hi: 0.74 * S, ...(k % 2 ? { fill: metal(0x4a4d49) } : { sash: { cols: 3, rows: 3, shop: true } }) });
        }
        f.wall(floor ? floor * S : -1, (floor + 1) * S, W, back, holes);
        if (floor) for (const { u, w, lo } of holes) f.block(u - 0.08, u + w + 0.08, lo - 0.14, lo, W, W + 0.12, trim);
      }
      f.wall(kit.top, rim, W, back);
      f.band(kit.top - 0.3, kit.top, W, W + 0.2, back);
      f.parapet(W, kit.top, rim, 0.6, back, tarred);
      for (const k of [1, 4]) f.fireEscape((k + 0.5) * pitch - 2.1, 4.2, Array.from({ length: n - 1 }, (_, i) => (i + 1) * S + 0.25), W, iron);
      continue;
    }
    const bays = 5, pitch = f.span / bays, w = 3.25, u = (k: number) => (k + 0.5) * pitch - w / 2;
    const centre = (k: number) => k > 0 && k < bays - 1;
    f.wall(-1, S + 0.3, W + 0.1, green, Array.from({ length: bays }, (_, k) => ({ u: u(k) - 0.2, w: w + 0.4, lo: 0, hi: 0.8 * S, arch: 0.72, back: -0.2, sash: { cols: 2, rows: 3, shop: true } })));
    f.band(S + 0.3, S + 0.62, W, W + 0.42, trim);
    f.flat(0, f.span, W, W + 0.1, S + 0.3, green);
    for (let floor = 1; floor < n; floor++) {
      const z = floor * S, arched = floor === n - 2, attic = floor === n - 1;
      const lo = z + (attic ? 0.2 : 0.24) * S + (floor === 1 ? 0.3 : 0), hi = z + (attic ? 0.72 : 0.82) * S;
      f.wall(floor === 1 ? z + 0.3 : z, z + S, W, paint, Array.from({ length: bays }, (_, k) => ({
        u: u(k), w, lo, hi, arch: arched && centre(k) ? 0.62 : 0, sash: attic ? { cols: 3, rows: 2 } : { cols: 4, rows: 2 },
      })));
      for (let k = 0; k < bays; k++) {
        f.block(u(k) - 0.22, u(k) + w + 0.22, lo - 0.2, lo, W, W + 0.22, trim);
        if (arched && centre(k)) {
          // An arched hood and its keystone.
          const steps = 8, rise = 0.62;
          for (let i = 0; i < steps; i++) {
            const y = (t: number) => hi - rise + rise * (1 - (2 * t - 1) ** 2) + 0.05;
            const [a, b] = [i / steps, (i + 1) / steps];
            f.bar(u(k) - 0.25 + a * (w + 0.5), y(a), u(k) - 0.25 + b * (w + 0.5), y(b), 0.26, W, W + 0.16, trim);
          }
          f.block(u(k) + w / 2 - 0.2, u(k) + w / 2 + 0.2, hi + 0.02, hi + 0.55, W, W + 0.3, trim);
        } else if (!attic) {
          f.block(u(k) - 0.16, u(k) + w + 0.16, hi, hi + 0.2, W, W + 0.12, trim);
          // Quoins beside the windows of the end bays.
          if (!centre(k)) for (let q = 0; q < 6; q++) for (const x of [u(k) - 0.5, u(k) + w + 0.08])
            f.block(x + (q % 2 ? 0.1 : 0), x + 0.42 - (q % 2 ? 0.1 : 0), lo + q * ((hi - lo) / 6), lo + (q + 0.8) * ((hi - lo) / 6), W, W + 0.08, trim);
        }
      }
      if (arched) for (let k = 0; k <= bays; k++) {
        const x = k * pitch;
        const c = k ? (k === bays ? x - 0.48 : x) : 0.48;
        // Scrolls hang from the attic's sill.
        f.block(c - 0.34, c + 0.34, z + 0.86 * S, z + S, W, W + 0.42, trim);
        f.block(c - 0.26, c + 0.26, z + 0.66 * S, z + 0.86 * S, W, W + 0.28, trim);
        f.block(c - 0.18, c + 0.18, z + 0.5 * S, z + 0.66 * S, W, W + 0.18, trim);
      }
      if (attic) for (let k = 0; k <= bays; k++) for (const s of k ? (k === bays ? [-0.85] : [-0.62, 0.12]) : [0.35]) f.block(k * pitch + s, k * pitch + s + 0.5, lo, hi, W, W + 0.1, trim);
      if (attic) f.band(z - 0.02, z + 0.24, W, W + 0.34, trim);
    }
    f.band(kit.top - 0.5, kit.top - 0.28, W, W + 0.18, trim);
    for (let x = 0.05; x < f.span - 0.2; x += 0.36) f.block(x, x + 0.2, kit.top - 0.28, kit.top - 0.06, W, W + 0.26, trim);
    f.band(kit.top - 0.06, kit.top + 0.1, W, W + 0.34, trim);
    for (let i = 0; i <= 20; i++) { const x = (i / 20) * (f.span - 0.42); f.block(x, x + 0.42, kit.top + 0.1, kit.top + 0.52, W, W + 0.95, trim); }
    f.wall(kit.top, rim, W, trim);
    f.band(kit.top + 0.52, kit.top + 0.84, W, W + 1.15, trim);
    f.band(kit.top + 0.84, kit.top + 1.1, W, W + 1.36, trim);
    f.parapet(W, kit.top, rim, 0.6, paint, tarred);
  }
}

type Loft = {
  body: Paint; trim: Paint; base?: Paint; sash: Partial<Sash> & { cols: number; rows: number };
  /** Bay width aimed at, and how much of a bay is window. */
  bay: number; open: number;
  /** Directions that face a street; every other wall is plain. */
  streets: number[];
  /** Rise of the window heads. */
  arch?: number;
  /** Piers standing out from the wall. */
  piers?: boolean;
  /** Where the fire escape and the loading dock are. */
  stairs?: number; dock?: number;
};

/**
 * A warehouse of South of Market's common kind, for buildings whose age and
 * structure are on record but whose fronts are not published where we could
 * read them. Masonry walls round a heavy timber frame were the common sort here
 * (source below, on 275 Brannan). The wide steel sash, corbelled cornice, roll-up
 * doors and fire escape are our guess at the type, not known of the building.
 * https://sfplanning.s3.amazonaws.com/default/files/meetingarchive/planning_dept/commissions.sfplanning.org/hpcpackets/2011.1410A.pdf
 */
const loft = (look: Loft) => (kit: Kit) => {
  const S = kit.storey, W = 0.42, P = look.piers ? W + 0.24 : W, rim = kit.deck + 0.6;
  const { body, trim, base = body } = look, shutter = metal(0x55585a);
  const faces = (f: Front) => look.streets.some((bearing) => f.faces(bearing, 20));
  kit.square(kit.fronts.filter(faces), P);
  for (const f of kit.fronts) {
    const street = faces(f);
    const bays = Math.max(1, Math.round(f.span / look.bay)), pitch = f.span / bays, w = pitch * look.open;
    if (f.span < 3) {
      f.wall(-1, rim, P, body);
      f.parapet(P, kit.top, rim, 0.6, body, tarred);
      continue;
    }
    for (let floor = 0; floor < kit.floors; floor++) {
      const z = floor * S, holes: Hole[] = [];
      for (let k = 0; k < bays; k++) {
        const u = (k + 0.5) * pitch - w / 2;
        if (floor) holes.push({ u, w, lo: z + 0.24 * S, hi: z + 0.84 * S, arch: look.arch, sash: look.sash });
        else if (!street) continue;
        else if (look.dock !== undefined && f.faces(look.dock, 20) && k % 3 === 1) holes.push({ u, w, lo: 0, hi: 0.8 * S, back: 0.05, fill: shutter });
        else {
          const door = k === Math.floor(bays / 2);
          holes.push({ u, w, lo: door ? 0 : 0.14 * S, hi: 0.84 * S, arch: look.arch, sash: door ? { cols: 2, rows: 3, shop: true } : { cols: Math.max(3, Math.ceil(look.sash.cols / 2)), rows: 2, shop: true } });
        }
      }
      f.wall(floor ? z : -1.2, z + S, W, floor ? body : base, holes);
      for (const { u, w: wide, lo, hi, fill } of holes) {
        if (lo > z && !fill) f.block(u - 0.1, u + wide + 0.1, lo - 0.16, lo, W, W + 0.13, trim);
        if (!look.arch && street) f.block(u - 0.1, u + wide + 0.1, hi, hi + 0.2, W, W + 0.05, trim);
      }
    }
    if (street) {
      if (look.piers) {
        const [left, right] = f.ends(P);
        for (let k = 0; k <= bays; k++) {
          const half = (pitch - w) / 2 - 0.16, a = k ? k * pitch - half : left, b = k < bays ? k * pitch + half : right;
          f.block(a, b, -1.2, S - 0.2, W, P, base);
          f.block(a, b, S - 0.2, kit.top - 0.5, W, P, body);
        }
      }
      f.band(S - 0.22, S + 0.04, W, P + 0.12, trim);
      // Brick stepped out under a plain cornice.
      f.band(kit.top - 0.5, kit.top - 0.3, W, P + 0.08, body);
      const teeth = Math.round(f.span / 0.55);
      for (let i = 0; i < teeth; i++) f.block((i + 0.25) * (f.span / teeth), (i + 0.75) * (f.span / teeth), kit.top - 0.3, kit.top, W, P + 0.18, body);
      f.wall(kit.top, rim, W, body);
      f.band(kit.top, kit.top + 0.2, W, P + 0.26, body);
      f.band(kit.top + 0.2, kit.top + 0.42, W, P + 0.4, trim);
    } else f.wall(kit.top, rim, W, body);
    f.parapet(W, kit.top, rim, 0.6, body, tarred);
    if (look.stairs !== undefined && f.faces(look.stairs, 20) && f.span > 15)
      f.fireEscape((Math.max(1, Math.round(bays * 0.3)) + 0.5) * pitch - 2, 4, Array.from({ length: kit.floors - 1 }, (_, i) => (i + 1) * S + 0.2), P, iron);
  }
};

/**
 * 475 Brannan: a brick building of 1908, two storeys, with two more added
 * behind its parapet after a 1980s environmental report that describes them:
 * set back from Brannan, wide aluminium windows, walls canted in and out. The
 * survey runs the whole block straight up, so the brick stands forward here
 * instead. Its arched windows, the colours and the count of bays are a guess.
 * https://archive.org/download/475brannanstreet2199sanf/475brannanstreet2199sanf.pdf
 */
function brannan(kit: Kit) {
  const red = brick(0x8f5541), trim = stone(0xb3a893), panel = stone(0x9da0a0), dark = metal(0x3b3f42);
  const S = kit.storey, half = kit.floors / 2, B = 1.15, U = 0.2, rim = kit.deck + 0.6, wall = half * S;
  for (const f of kit.fronts) {
    if (f.span < 3.5) {
      f.wall(-1, wall + 0.9, B, red);
      f.parapet(B, wall, wall + 0.9, 0.5, red, tarred);
      f.wall(wall, rim, U, panel);
      f.parapet(U, kit.top, rim, 0.5, panel, tarred);
      continue;
    }
    const street = f.faces(315, 12), bays = Math.max(1, Math.round(f.span / 4.4)), pitch = f.span / bays, w = 0.62 * pitch;
    for (let floor = 0; floor < half; floor++) {
      const z = floor * S, holes: Hole[] = [];
      for (let k = 0; k < bays; k++) {
        const door = street && !floor && k === Math.floor(bays / 2);
        if (floor || street) holes.push({ u: (k + 0.5) * pitch - w / 2, w, lo: z + (door ? 0 : floor ? 0.22 : 0.16) * S, hi: z + 0.86 * S, arch: 0.46, back: 0.7, sash: { cols: 6, rows: floor ? 6 : 4, group: 2, shop: !floor } });
      }
      f.wall(floor ? z : -1.2, z + S, B, red, holes);
      for (const { u, lo } of holes) if (lo > z) f.block(u - 0.1, u + w + 0.1, lo - 0.16, lo, B, B + 0.14, trim);
    }
    const top = wall + 0.9;
    if (street) {
      f.band(S - 0.1, S + 0.14, B, B + 0.14, trim);
      f.band(wall - 0.35, wall - 0.15, B, B + 0.12, red);
      const teeth = Math.round(f.span / 0.6);
      for (let i = 0; i < teeth; i++) f.block((i + 0.25) * (f.span / teeth), (i + 0.75) * (f.span / teeth), wall - 0.15, wall + 0.15, B, B + 0.2, red);
      f.band(wall + 0.15, wall + 0.4, B, B + 0.32, trim);
    }
    f.wall(wall, top, B, red);
    f.parapet(B, wall, top, 0.42, red, tarred);
    f.flat(0, 0, U, B - 0.4, wall + 0.06, tarred, true, true);
    // The newer storeys, their bays leaning in and out by turns.
    for (let floor = half; floor < kit.floors; floor++) {
      const z = floor * S;
      f.wall(z, z + S, U, panel, Array.from({ length: bays }, (_, k) => ({ u: k * pitch + 0.3, w: pitch - 0.6, lo: z + 0.36 * S, hi: z + 0.8 * S, back: 0.04, sash: { cols: 3, rows: 1 } })));
      if (street) for (let k = 0; k < bays; k += 2) {
        for (const [lo, hi] of [[z + 0.06, z + 0.32 * S], [z + 0.84 * S, z + S - 0.02]])
          f.block(k * pitch + 0.06, (k + 1) * pitch - 0.06, lo, hi, U, U + 0.3, panel);
        f.block(k * pitch + 0.06, (k + 1) * pitch - 0.06, z + 0.32 * S, z + 0.345 * S, U, U + 0.34, dark);
      }
    }
    f.wall(kit.top, rim, U, panel);
    f.parapet(U, kit.top, rim, 0.5, panel, tarred);
  }
}

/** Fronts drawn in the round (oldFronts.ts); fronts.ts paints them from afar. */
export const designs: Record<string, Design> = {
  ...civic,
  ...downtown,
  ...southern,
  ...warehouses,
  "b-300-toni-stone-xing": { floors: 13, build: visa },
  ...works,
  ...piers,
  ...studios,
  ...landmark7,
  ...towers,
  ...schwabacherDesign,
  ...jackson,
  ...chinaBasinDesign,
  ...exchangeDesign,
  ...centers,
  ...offices,
  ...telegraphs,
  ...skyline,
  ...pier70,
  ...exchangeDesign,
  ...schwabacherDesign,
  ...brannan270,
  ...southParkDesign,
  ...pioneerDesign,
  ...hillsBrosDesign,
  ...rinconAnnexDesign,
  ...greyhoundDesign,
  ...harrisonDesign,
  ...alabamaDesign,
  ...singFatDesign,
  ...californiaDesign,
  ...batteryDesign,
  ...townsend144Design,
  ...market800Design,
  ...rhodeIslandDesign,
  ...missionDesign,
  ...montgomeryDesign,
  ...sansome180Design,
  ...twentiethDesign,
  ...bealeDesign,
  ...frontDesign,
  ...decatur41,
  ...eighth680,
  ...mariposa2505,
  ...treat438,
  ...treat400,
  ...kansas340,
  ...mississippi150,
  ...sixteenth2445,
  ...brannan999,
  ...bryant2122,
  ...alabama660,
  ...treat396,
  ...treat350,
  ...potrero255,
  ...hallidieDesign,
  ...flatironDesign,
  ...mariposa1040,
  ...hopkinsDesign,
  ...newMontgomery77,
  ...shotwell438,
  ...alabama450,
  ...bryant1300,
  ...kansas398,
  ...division290,
  ...rhodeIsland251,
  ...mississippi135,
  ...textile660,
  ...veronica649,
  ...koret611,
  ...howard639,
  ...merritt612,
  ...atlas604,
  ...stevenson88,
  ...california430,
  ...market1Design,
  ...trunkDesign,
  ...stocktonDesign,
  ...bryant457Design,
  ...pacificDesign,
  ...bryant539Design,
  ...chinaBasinDesign,
  ...towers,
  ...jackson,
  ...centers,
  ...corners,
  "b-1090-dr-maya-angelou-ln": { floors: 9, build: layers },
  "b-2-henry-adams-st": { floors: 4, build: dunham },
  "b-101-townsend-st": { floors: 3, build: townsend },
  "b-1355-market-st": { floors: 11, build: mart },
  "b-85-2nd-st": { floors: 8, build: wells },
  "b-665-3rd-st": { floors: 5, build: brandenstein },
  "b-731-market-st": { floors: 6, build: bancroft },
  "b-475-brannan-st": { floors: 4, build: brannan },
  // 1912: concrete below, brick on heavy timber above; "Digital Media Building".
  "b-410-townsend-st": { floors: 5, build: loft({
    body: brick(0x8e5a45), trim: stone(0xb5aa96), base: stone(0xa39b8d), bay: 4.9, open: 0.66,
    sash: { cols: 6, rows: 5, group: 2 }, streets: [135, 143, 315], piers: true, stairs: 45, dock: 315,
  }) },
  // 1907, Henry Schulze: a brick block on New Montgomery, Natoma and Minna.
  "b-149-new-montgomery-st": { floors: 6, build: loft({
    body: brick(0x94664f), trim: stone(0xc2b7a2), base: stone(0xb0a693), bay: 4.7, open: 0.6,
    sash: { cols: 2, rows: 2 }, arch: 0.3, streets: [225, 135, 315], piers: true, stairs: 135,
  }) },
  // The California Wine Association's, 1905, its third storey of 1921: brick,
  // with doors and windows by BAR Architects after the old ones. The arches,
  // the bays, the cornice and the shades are guesses.
  // https://www.bararch.com/180-townsend
  "b-180-townsend-st": { floors: 3, build: loft({
    body: brick(0x95543f), trim: stone(0xb9a68c), bay: 4.4, open: 0.56,
    sash: { cols: 4, rows: 4, group: 2 }, arch: 0.45, streets: [135], piers: true,
  }) },
  // George Haas & Sons' candy factory, 1907, by William Curlett: five storeys
  // of concrete clad in brick, since painted, with doors of glass and
  // aluminium. The bays, the sash, the cornice and the paint are guesses.
  // https://theclio.com/entry/188465
  "b-14-mint-plz": { floors: 5, build: loft({
    body: brick(0xc4b9a6), trim: stone(0xa79c89), base: stone(0x6e6a63), bay: 3.9, open: 0.66,
    sash: { cols: 4, rows: 4, group: 2 }, arch: 0.3, streets: [135, 45], piers: true,
  }) },
  // Sloss & Brittain's hardware warehouse, 1910: three storeys of brick and
  // timber. The bays, the arches, the cornice and the shades are guesses.
  // https://bcciconst.com/projects/100-potrero/
  "b-100-potrero-ave": { floors: 3, build: loft({
    body: brick(0x92553f), trim: stone(0xb5a78f), bay: 5.3, open: 0.6,
    sash: { cols: 6, rows: 5, group: 2 }, arch: 0.5, streets: [85, 356, 266], piers: true, dock: 266,
  }) },
  // A warehouse of the Haslett company, 1909, brick and timber, made offices in
  // 1985 with a canopy over the door and balustrades of wrought iron. The bays,
  // the arches, where the balconies hang, the canopy's shape and the shades are
  // guesses.
  // https://www.commercialcafe.com/commercial-property/us/ca/san-francisco/139-townsend-street-1/
  // https://ohp.parks.ca.gov/?page_id=27283
  "b-139-townsend-st": { floors: 5, build: (kit) => {
    loft({
      body: brick(0x8a5340), trim: stone(0xb8a88f), bay: 4.4, open: 0.56,
      sash: { cols: 4, rows: 4, group: 2 }, arch: 0.5, streets: [315], piers: true,
    })(kit);
    const front = kit.fronts.find((f) => f.faces(315, 20))!, bays = Math.round(front.span / 4.4), pitch = front.span / bays, mid = (Math.floor(bays / 2) + 0.5) * pitch;
    front.block(mid - 2, mid + 2, 4.36, 4.58, 0.66, 3.1, metal(0x2f3a36));
    front.block(mid - 1.8, mid + 1.8, 4.58, 4.88, 0.66, 2.8, metal(0x3b4a45));
    for (const k of [Math.floor(bays / 2) - 1, Math.floor(bays / 2) + 1])
      for (let i = 1; i < kit.floors; i++) balcony(front, (k + 0.5) * pitch - 1.35, 2.7, (i + 0.2) * kit.storey, 0.42, 0.75, iron);
  } },
  // 1907, brick and timber. Everything else is a guess.
  // https://www.loopnet.com/Listing/32-34-Page-St-San-Francisco-CA/23251991/
  "b-32-page-st": { floors: 2, build: loft({
    body: brick(0x9a6148), trim: stone(0xc2b49c), bay: 2.45, open: 0.62,
    sash: { cols: 2, rows: 3 }, arch: 0.32, streets: [171, 351], piers: true,
  }) },
  // 1927, reinforced concrete on the assessor's roll.
  "b-500-3rd-st": { floors: 6, build: loft({
    body: stone(0xb0a690), trim: stone(0xbfb59f), bay: 5.4, open: 0.78,
    sash: { cols: 9, rows: 6, group: 3 }, streets: [45, 315, 225], piers: true, stairs: 225, dock: 225,
  }) },
};
