import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { brick, iron, letters, levels, metal, stone, tarred, teeth } from "./oldPaint";

/** Fronts drawn after the elevations and photographs in planning files. */

/**
 * 123 Townsend, the Southern Pacific warehouse of 1903, now the Townsend
 * Building. After the measured elevations of both streets and the photographs
 * in its certificate of appropriateness (2009.0718A): orange brick, few and
 * small windows under segmental arches, an iron escape up one side, a parapet
 * that sweeps up in two scrolls to a peak, a green iron canopy over green
 * shopfronts, the name painted across the top on Townsend and raised on the
 * canopy on King. King Street lies 2.4 m lower; the map's ground is level, so
 * the doors on Townsend are drawn taller. The long party walls are plain
 * guesses.
 */
function townsend(kit: Kit) {
  const red = brick(0xa85d3f), trim = brick(0x9c5338), green = metal(0x1f5c55), deep = metal(0x17463f), panel = stone(0x4c4844), white = stone(0xd6d0c4), plate = metal(0x4a3a33), pipe = metal(0x8f8a84);
  // The elevations were measured in their own units, 878 from King Street to the eaves.
  const W = 0.6, rim = kit.deck + 0.1, k = rim / 878, h = levels(kit, [0, 233, 353, 472, 591, 710, kit.top / k].map((z) => z * k));
  const at = (z: number) => (z < 860 ? h(z * k) : z * k);
  for (const f of kit.fronts) {
    if (f.span > 40) {
      f.wall(-1.3, rim, W, red);
      f.parapet(W, kit.top, rim, 0.45, red, tarred);
      continue;
    }
    const king = f.faces(135), s = f.span / 953, u = (x: number) => (king ? 953 - x : x) * s, wide = 41 * s;
    const hole = (x: number, sill: number, head: number, rows: number, w = wide): Hole =>
      ({ u: u(x) - w / 2, w, lo: at(sill), hi: at(head), arch: w > 0.8 ? 0.16 : 0.08, back: 0.16, sash: { cols: w > 0.8 ? 2 : 1, rows } });
    f.wall(at(233), at(353), W, red, [126, 303, 483, 663, 840].map((x) => hole(x, 239, 308, x < 200 || x > 800 ? 4 : 2)));
    for (const [floor, z] of [[353, 382], [472, 501], [591, 620]] as const)
      f.wall(at(floor), at(floor + 119), W, red, [126, 303, 483, 663, 840].map((x) => {
        const end = x < 200 || x > 800;
        return hole(x, end ? z - 23 : z, z + 45, end ? 4 : 2);
      }));
    f.wall(at(710), at(784), W, red, [126, 840].map((x) => hole(x, 716, 785, 4)).map((o) => ({ ...o, hi: at(784) - 0.02 })));
    f.wall(at(784), at(870), W, red, [hole(483, 784.5, 869.5, 3, 23 * s), hole(443, 815, 842, 1, 23 * s), hole(523, 815, 842, 1, 23 * s)]);
    f.wall(at(870), rim, W, red);
    for (const x of [126, 303, 483, 663, 840]) for (const z of [239, 382, 501, 620]) {
      const end = x < 200 || x > 800, sill = at(end && z > 300 ? z - 23 : z);
      f.block(u(x) - wide / 2 - 0.08, u(x) + wide / 2 + 0.08, sill - 0.12, sill, W, W + 0.08, trim);
    }
    // Anchor plates of the floor beams, in pairs between the windows.
    for (const z of [340, 460, 579, 698]) for (const x of [214, 393, 573, 752]) for (const d of [-6, 6])
      f.block(u(x + d) - 0.07, u(x + d) + 0.07, at(z) - 0.07, at(z) + 0.07, W, W + 0.05, plate);

    // The parapet: two scrolls and a peak, over a moulding that follows it.
    const rise: [number, number][] = [[75, 0], [105, 4], [135, 13], [165, 22], [190, 28], [209, 30], [209, 73], [396, 73], [420, 77], [445, 85], [465, 91], [483, 98]];
    const left = rise.map(([x, z]): [number, number] => [x * s, rim + z * 0.0267]), [a, b] = f.ends(W);
    const line: [number, number][] = [[a, rim], ...left, ...left.slice(0, -1).reverse().map(([x, z]): [number, number] => [f.span - x, z]), [b, rim]];
    f.parapet(W - 0.12, kit.top, rim, 0.33, red, trim);
    f.gable(line, rim, W + 0.02, 0.45, red, trim);
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      if (q[0] - p[0] < 0.01) continue;
      f.bar(p[0], p[1] - 0.12, q[0], q[1] - 0.12, 0.14, W, W + 0.2, trim);
      f.bar(p[0], p[1] - 0.24, q[0], q[1] - 0.24, 0.12, W, W + 0.11, trim);
    }

    if (king) {
      f.wall(-1.3, at(233), W, red, [[36, 193], [212, 371], [389, 548], [568, 726], [746, 903]].map(([x, y]) => ({ u: x * s, w: (y - x) * s, lo: 0, hi: at(204), back: 0.2 })));
      for (const [i, [x, y]] of [[36, 193], [212, 371], [389, 548], [568, 726], [746, 903]].entries()) {
        const c = x * s, w = (y - x) * s, door = i === 2;
        f.glaze({ u: c, w, lo: at(145), hi: at(204), back: 0.2, sash: { cols: 8, rows: 2, shop: true } });
        f.block(c, c + w, at(117), at(145), 0.2, 0.36, green);
        f.glaze({ u: c, w, lo: 0.1, hi: at(117), back: 0.2, sash: { cols: 4, rows: door ? 1 : 3, shop: true } });
        if (door) {
          f.block(c, c + w, at(78), at(82), 0.2, 0.32, green);
          for (const e of [0.27, 0.49, 0.71]) f.block(c + e * w - 0.05, c + e * w + 0.05, 0, at(78), 0.2, 0.34, green);
        }
      }
      for (const x of [27, 202, 380, 558, 736, 912]) f.block(x * s - 0.24, x * s + 0.24, -1.3, at(204), W, W + 0.08, green);
    } else {
      f.wall(-1.3, at(233), W, red, [[47, 208], [227, 384], [402, 565], [584, 741], [760, 917]].map(([x, y]) => ({ u: x * s, w: (y - x) * s, lo: 0, hi: at(204), back: 0.16, fill: deep })));
      for (const [i, [x, y]] of [[47, 208], [227, 384], [402, 565], [584, 741], [760, 917]].entries()) {
        const c = x * s, w = (y - x) * s, door = i === 2;
        f.glaze({ u: c + 0.06, w: w - 0.12, lo: at(168), hi: at(202), back: 0.24, sash: { cols: 3, rows: 1, shop: true } });
        f.block(c, c + w, at(162), at(168), 0.16, 0.34, green);
        if (door) f.glaze({ u: c + 0.06, w: w - 0.12, lo: 0.1, hi: at(160), back: 0.24, sash: { cols: 4, rows: 2, shop: true } });
        else {
          // A roller door beside a narrow pane.
          const flip = i % 2, side = 0.4 * w, e = flip ? c + w - side : c;
          f.glaze({ u: e + 0.06, w: side - 0.12, lo: 0.9, hi: at(160), back: 0.24, sash: { cols: 1, rows: 2, shop: true } });
          const r = flip ? c : c + side;
          for (let j = 0; j < 7; j++) f.block(r + 0.05, r + w - side - 0.05, 0.08 + j * at(22), 0.02 + (j + 1) * at(22), 0.16, 0.26, green);
        }
      }
      for (const x of [38, 217, 393, 574, 750, 926]) f.block(x * s - 0.2, x * s + 0.2, -1.3, at(204), W, W + 0.08, green);
      // TOWNSEND BLDG., painted on a dark ground.
      f.rect(218 * s, 750 * s, at(861), rim + 1.55, W + 0.06, panel);
      const text = "TOWNSEND BLDG.", size = 1.02, long = letters(f, text, 0, 0, size, 0, white, false);
      letters(f, text, 483 * s - long / 2, rim + 0.2, size, W + 0.1, white);
    }
    // The canopy runs the length of the front.
    f.block(23 * s, 930 * s, at(204), at(233), W, W + 0.75, green);
    f.block(20 * s, 933 * s, at(231), at(235), W, W + 0.85, deep);
    if (king) {
      const text = "THE TOWNSEND BUILDING", size = 0.46, long = letters(f, text, 0, 0, size, 0, white, false);
      letters(f, text, 477 * s - long / 2, at(210), size, W + 0.79, white);
    }

    const e = king ? f.span - 201 * s : 44 * s;
    f.fireEscape(e, 157 * s, [236, 353, 472, 591, 710].map(at), W, iron);
    const ladder = king ? e + 132 * s : e + 8 * s;
    for (const x of [ladder, ladder + 0.62]) f.block(x, x + 0.05, at(710), rim + 0.85, W + 0.5, W + 0.55, iron);
    for (let z = at(710) + 0.3; z < rim + 0.7; z += 0.34) f.block(ladder, ladder + 0.65, z, z + 0.035, W + 0.51, W + 0.54, iron);
    const drain = king ? e - 0.5 : f.span - 0.75;
    f.block(drain, drain + 0.13, at(236), rim - 0.4, W, W + 0.15, pipe);
  }
}

/**
 * 444 De Haro, the Western Can Company's factory of 1927: two concrete
 * buildings joined in 1985, painted a dark red brown. After the four measured
 * elevations and the photographs in its office allocation file (2012.0041B):
 * steel sash two storeys high between plain piers, shop glass below, a glazed
 * entrance on De Haro and another on Rhode Island, the south part under a
 * stepped parapet, saw-tooth skylights right across the roof. The street
 * climbs to the south; the map's ground is level. Two of the saw-teeth and
 * the trussed skylight between them would stand over the logos, so they are
 * left out.
 */
function western(kit: Kit) {
  const brown = stone(0x72493d), ledge = stone(0x64403a), wood = metal(0x40332d), sheet = metal(0x9d9a92), dark = metal(0x2d2b2a), pale = stone(0xd8d2c6), roller = metal(0x9c978e), buff = stone(0xb09a78);
  const N = 0.4, W = 0.85, rim = kit.deck + 0.1, k = rim / 200, n = kit.floors, S = kit.storey;
  // Heights were measured down from the parapet, 200 units above 17th Street.
  const y = (t: number) => rim - t * k;
  type Bay = { x: [number, number]; high?: [number, number]; low?: [number, number]; fill?: typeof brown; tall?: boolean };
  const main = (x0: number, x1: number, low: [number, number] = [105, 176]): Bay => ({ x: [x0, x1], high: [34, 83], low });
  const east: Bay[] = [
    { x: [583, 660], high: [38, 79], low: [105, 171] }, { x: [676, 758], high: [38, 79], low: [105, 171] },
    { x: [776, 858], high: [38, 79], low: [105, 171] }, { x: [875, 951], high: [38, 79], low: [105, 171] },
    main(979, 1054), main(1069, 1158), { x: [1179, 1264], tall: true }, { x: [1277, 1353], tall: true },
    main(1367, 1443), main(1457, 1532), main(1549, 1625, [132, 176]), main(1639, 1715, [132, 176]), main(1729, 1805, [132, 176]),
    main(1824, 1854), main(1878, 1958), main(1984, 2064, [105, 135]), main(2080, 2104),
  ];
  const north: Bay[] = [
    { x: [135, 210], high: [38, 85], low: [108, 178], fill: buff },
    ...[[221, 302], [314, 395], [407, 488], [501, 582], [596, 677], [688, 769], [781, 862], [876, 957], [970, 1046]].map(([a, b]): Bay => ({ x: [a, b], high: [38, 85], low: [108, a === 596 ? 200 : 178] })),
  ];
  const west: Bay[] = [
    ...[[267, 343, 145], [369, 445, 145], [464, 540, 135], [552, 628, 128], [643, 719, 122], [732, 808, 122], [821, 897, 122], [910, 986, 111], [1003, 1075, 111]]
      .map(([a, b, t]): Bay => ({ x: [a, b], high: [29, 77], low: [95, t] })),
    { x: [1096, 1182], tall: true }, { x: [1208, 1291], low: [29, 200], fill: roller }, { x: [1311, 1396], high: [29, 58] },
    ...[[1416, 1491, 70], [1510, 1592, 70], [1611, 1692, 63], [1711, 1786, 54]].map(([a, b, t]): Bay => ({ x: [a, b], high: [28, t] })),
  ];
  const south: Bay[] = [[1312, 1388], [1401, 1477], [1493, 1570], [1587, 1662], [1680, 1752]].map(([a, b], i) => ({ x: [a, b], high: [32, 83], ...(i % 4 ? { low: [107, 139] as [number, number] } : {}) }));

  const wing = (f: Front, from: number, scale: number, bays: Bay[], annex: boolean) => {
    const u = (x: number) => (x - from) * scale, [left, right] = f.ends(W);
    const open = bays.map((b) => ({ ...b, u: u(b.x[0]), w: u(b.x[1]) - u(b.x[0]) }));
    const sash = (w: number, rows: number, shop = false) => ({ cols: Math.max(2, Math.round(w / (shop ? 1.25 : 0.52))), rows, white: !shop, shop });
    if (kit.bare) for (let i = 0; i < n; i++) f.wall(i ? i * S : -1.3, i < n - 1 ? (i + 1) * S : rim, N, brown, open.map((b) => (
      { u: b.u, w: b.w, lo: i ? (i + 0.24) * S : b.tall ? 0 : 0.3 * S, hi: (i + 0.86) * S, back: 0.1 })));
    else {
      f.wall(-1.3, y(92), N, brown, open.flatMap((b): Hole[] => b.tall ? [{ u: b.u, w: b.w, lo: 0, hi: y(105), back: 0.08, sash: { cols: 5, rows: 5, shop: true } }]
        : b.low ? [{ u: b.u, w: b.w, lo: Math.max(0, y(b.low[1])), hi: y(Math.max(94, b.low[0])), back: 0.1, ...(b.fill ? { fill: b.fill } : { sash: f.faces(266) || f.faces(176) ? sash(b.w, Math.round((b.low[1] - b.low[0]) / 8)) : sash(b.w, 2, true) }) }] : []));
      f.wall(y(92), rim, N, brown, open.flatMap((b): Hole[] => b.tall ? [{ u: b.u, w: b.w, lo: y(90), hi: y(34), back: 0.08, sash: { cols: 5, rows: 4, shop: true } }]
        : b.high ? [{ u: b.u, w: b.w, lo: y(b.high[1]), hi: y(b.high[0]), back: 0.1, sash: sash(b.w, 6) }]
          : b.fill ? [{ u: b.u, w: b.w, lo: y(91), hi: y(29), back: 0.1, fill: b.fill }] : []));
      for (const b of open) if (b.high) f.block(b.u - 0.1, b.u + b.w + 0.1, y(b.high[1]) - 0.2, y(b.high[1]), N, N + 0.18, ledge);
      for (const b of open) if (b.fill === roller) for (let z = 0.4; z < y(29); z += 0.42) f.block(b.u, b.u + b.w, z, z + 0.06, 0.1, 0.16, sheet);
    }
    // Piers stand forward between the bays, under a deep lintel.
    open.forEach((b, i) => {
      const a = i ? open[i - 1].u + open[i - 1].w + 0.16 : left, z = b.u - 0.16;
      f.block(a, z, -1.3, y(24), N, W, brown);
      if (i === open.length - 1) f.block(b.u + b.w + 0.16, right, -1.3, y(24), N, W, brown);
    });
    f.wall(y(24), rim, W, brown);
    f.quad([[left, N, y(24)], [right, N, y(24)], [right, W, y(24)], [left, W, y(24)]], brown, 8, [[left, 0], [right, 0], [right, 1], [left, 1]]);
    f.parapet(W, kit.top, rim, 0.4, brown, tarred);
    if (annex) return;
    f.band(y(17), y(12), W, W + 0.16, ledge);
    f.band(y(12), y(7), W, W + 0.34, brown);
  };
  const sign = (f: Front, a: number, b: number) => {
    const text = "444 DE HARO", size = 0.72, long = letters(f, text, 0, 0, size, 0, pale, false);
    f.block(a - 0.2, b + 0.2, y(105), y(90), N, W + 0.05, brown);
    letters(f, text, (a + b - long) / 2, y(105) + 0.12, size, W + 0.12, pale);
  };
  const [backs, haro, seventeenth, rhode] = [176, 86, 356, 266].map((way) => kit.fronts.find((f) => f.faces(way, 10))!);
  const cut = (f: Front, from: number, to: number) => {
    const part = f.part(from, to);
    part.stop = [from > 1 ? 0 : Infinity, to < f.span - 1 ? 0 : Infinity];
    return part;
  };
  const steps: Record<"haro" | "rhode", number[][]> = {
    haro: [[570, 18], [634, 18], [634, 23], [699, 23], [699, 29], [833, 29], [833, 23], [899, 23], [899, 18], [966, 18]],
    rhode: [[1400, 14], [1467, 14], [1467, 19], [1533, 19], [1533, 25], [1667, 25], [1667, 19], [1732, 19], [1732, 14], [1800, 14]],
  };
  {
    const s = haro.span / 1547, split = 396 * s, stepped = cut(haro, 0, split);
    wing(stepped, 570, s, east.slice(0, 4), true);
    wing(cut(haro, split, haro.span), 966, s, east.slice(4), false);
    stepped.gable(steps.haro.map(([x, t]) => [(x - 570) * s, rim + t * k]), rim, W + 0.02, 0.4, brown, tarred);
    sign(haro, (1179 - 570) * s, (1353 - 570) * s);
  }
  {
    const s = rhode.span / 1550, split = 1150 * s, stepped = cut(rhode, split, rhode.span);
    wing(cut(rhode, 0, split), 250, s, west.slice(0, 12), false);
    wing(stepped, 1400, s, west.slice(12), true);
    stepped.gable(steps.rhode.map(([x, t]) => [(x - 1400) * s, rim + t * k]), rim, W + 0.02, 0.4, brown, tarred);
    sign(rhode, (1096 - 250) * s, (1182 - 250) * s);
  }
  wing(seventeenth, 123, seventeenth.span / 933, north, false);
  wing(backs, 1302, backs.span / 933, south, true);
  backs.gable([[0, rim + 1.1], [backs.span, rim + 1.1]], rim, W + 0.02, 0.4, brown, tarred);

  // Saw-teeth: glass to the north, a long slope to the south.
  const f = seventeenth, wide: [number, number] = [6, f.span - 2.2], high = kit.deck + 3.1;
  for (const start of [2.7, 14.4, 26]) {
    const v = -start - 0.6, foot = -start - 8.6, [a, b] = wide;
    f.wall(kit.top, high, v, wood, Array.from({ length: 9 }, (_, i) => {
      const w = (b - a - 0.4) / 9;
      return { u: a + 0.3 + i * w, w: w - 0.2, lo: kit.deck + 0.6, hi: high - 0.4, back: v - 0.12, ...(kit.bare ? { fill: metal(0x3c474d) } : { sash: { cols: 6, rows: 2, shop: i % 4 > 1 } }) };
    }), a, b);
    f.quad([[a - 0.2, foot, kit.deck], [b + 0.2, foot, kit.deck], [b + 0.2, v + 0.25, high + 0.12], [a - 0.2, v + 0.25, high + 0.12]], sheet, 7, [[a, 0], [b, 0], [b, 9], [a, 9]]);
    for (const [x, side] of [[a, -1], [b, 1]] as const)
      f.quad([[x, foot, kit.deck], [x, v, kit.deck], [x, v, high], [x, foot, kit.deck]], wood, kit.heading([f.dir[0] * side, f.dir[1] * side]), [[0, 0], [8, 0], [8, 3], [0, 0]]);
  }
  // The timber box that closes the first two along De Haro.
  kit.solid(haro, [haro.span - 25.6, haro.span - 0.2], [-5.6, 0.2], kit.top, kit.deck + 2.7, wood, tarred);
  haro.glaze({ u: haro.span - 4.6, w: 3.6, lo: kit.deck + 1.2, hi: kit.deck + 2.4, back: 0.26, ...(kit.bare ? { fill: dark } : { sash: { cols: 4, rows: 2 } }) });
  // Small skylights over the south part.
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const at = 8 + i * 11.4 + (j % 2) * 2.4, v = -5.6 - j * 7.2;
    kit.solid(backs, [at, at + 1.8], [v - 1.6, v + 1.6], kit.top, kit.deck + 0.75, sheet, pale, 0.25);
  }
}

/**
 * 340 Bryant, 1932: a concrete warehouse whose back bends with the freeway
 * ramp. After Fee Munson Ebert's measured drawings and the photographs beside
 * them in its office allocation file (2013.1600B): four bands of steel sash
 * between broad piers round the curve, two tall rows on Bryant and Rincon
 * under a lower parapet with a sloping roof behind it, a slot of glass where
 * the two meet, a blind wall to the north. The new stair houses and the steel
 * sign of the proposal are left out, since no picture shows them built.
 */
function ramp(kit: Kit) {
  const pale = stone(0xb6ab99), panel = stone(0xaca18f), dark = metal(0x35383a), white = stone(0xc9c5bb);
  const N = 0.42, W = 0.8, rim = kit.deck + 0.1, k = rim / 47.83, z = (feet: number) => (feet + 4) * k, n = kit.floors, S = kit.storey;
  const curve = [[3.7, 7.2], [13.2, 16.8], [22.1, 29.3], [35.8, 39.5]], tall = [[3.6, 16.3], [21, 30]];
  const bryant = kit.fronts.find((f) => f.faces(135, 8))!, rincon = kit.fronts.find((f) => f.faces(45, 8))!;
  const long = kit.fronts.find((f) => f.faces(168, 5) && f.span > 15)!, eaves = z(34.2);
  for (const f of kit.fronts) {
    const low = f === bryant || f === rincon, [left, right] = f.ends(W);
    const blind = f.bearing > 300 && f.bearing < 360;
    if (blind) {
      f.wall(-1.3, rim, W, pale);
      for (const feet of [9.5, 18.5, 31.5]) f.rect(left, right, z(feet) - 0.04, z(feet), W + 0.02, panel);
      f.parapet(W, kit.top, rim, 0.4, pale, tarred);
      continue;
    }
    const s = f.span / (low ? (f === bryant ? 623 : 678) : 436);
    const bays: [number, number][] = f === bryant ? [[30, 136], [168, 294], [325, 451], [482, 588]].map(([a, b]) => [a * s, (b - a) * s])
      : f === rincon ? [[34, 151], [180, 315], [346, 482], [512, 644]].map(([a, b]) => [a * s, (b - a) * s])
        : f === long ? [[7, 101], [136, 234], [274, 373]].map(([a, b]) => [a * s, (b - a) * s])
          : f.span < 4 ? [] : [[0.95, f.span - 1.9]];
    const top = low ? eaves : rim, rows = kit.bare ? Array.from({ length: n }, (_, i) => [i + 0.28, i + 0.84]) : low ? tall : curve;
    const level = (v: number) => (kit.bare ? v * S : z(v));
    rows.forEach(([lo, hi], i) => {
      const next = rows[i + 1], to = next ? (kit.bare ? (i + 1) * S : (level(hi) + level(next[0])) / 2) : top;
      const from = i ? (kit.bare ? i * S : (level(rows[i - 1][1]) + level(lo)) / 2) : -1.3;
      const cols = (w: number) => Math.max(3, Math.round(w / 0.55));
      f.wall(from, to, N, i % 2 ? pale : panel, bays.map(([u, w], j) => {
        const shop = !i && low && (f === bryant ? j < 3 : j === 1), base = !i && !low && f === long;
        return { u, w, lo: shop || base ? Math.max(0.1, level(kit.bare ? 0.04 : -2.6)) : level(lo), hi: level(hi), back: 0.12,
          sash: { cols: shop || base ? 5 : cols(w), rows: shop ? 3 : base ? 2 : low ? (i ? 5 : 7) : i === 2 ? 5 : 3, shop: shop || base } };
      }));
      if (!i && low && !kit.bare) for (const [j, [u, w]] of bays.entries())
        if (f === bryant ? j < 3 : j === 1) f.block(u, u + w, z(9), z(10.7), 0.12, N + 0.05, dark);
      for (const [u, w] of bays) if (i || !low) f.block(u - 0.05, u + w + 0.05, level(lo) - 0.13, level(lo), N, N + 0.12, pale);
    });
    if (f === long) {
      // The slot of glass between the bent wall and the straight one.
      f.glaze({ u: 402 * s, w: 23 * s, lo: 0.2, hi: rim - 0.8, back: N + 0.06, sash: { cols: 1, rows: 9 } });
      for (const u of [400 * s, 425 * s]) f.block(u - 0.06, u + 0.06, 0.2, rim - 0.8, N, W + 0.05, dark);
    }
    // Broad piers, carried up past the lower parapet.
    const edges = bays.length ? bays : [[f.span, 0] as [number, number]];
    edges.forEach(([u], i) => f.block(i ? bays[i - 1][0] + bays[i - 1][1] + 0.1 : left, u - (bays.length ? 0.1 : 0), -1.3, top, N, W, pale));
    if (bays.length) f.block(bays[bays.length - 1][0] + bays[bays.length - 1][1] + 0.1, f === long ? 398 * s : right, -1.3, top, N, W, pale);
    if (!low) {
      f.band(rim - 1.05, rim, N, W + 0.02, pale);
      f.parapet(W, kit.top, rim, 0.4, pale, tarred);
      // The iron guard rail on the edge of the roof.
      const [a, b] = f.ends(W - 0.3), posts = Math.max(1, Math.round((b - a) / 1.6));
      for (const up of [0.5, 0.95]) f.block(a, b, rim + 0.13 + up, rim + 0.18 + up, W - 0.33, W - 0.28, dark);
      for (let i = 0; i <= posts; i++) f.block(a + ((b - a - 0.05) * i) / posts, a + ((b - a - 0.05) * i) / posts + 0.05, rim + 0.13, rim + 1.13, W - 0.33, W - 0.28, dark);
      continue;
    }
    for (const [i, [u, w]] of [[0, 0], ...bays].entries()) {
      const a = i ? u + w + 0.1 : left, b = i < bays.length ? bays[i][0] - 0.1 : right;
      f.block(a, b, eaves, eaves + 0.32, N, W, pale);
    }
    // The roof behind the parapet; the map's block is as tall here as the rest.
    f.band(eaves - 0.12, eaves, 0, W, pale);
    const [a0, b0] = f.ends(W - 0.35), [a1, b1] = f.ends(0.06);
    f.quad([[a0, W - 0.35, eaves], [b0, W - 0.35, eaves], [b1, 0.06, rim], [a1, 0.06, rim]], white, kit.heading(f.n), [[a0, 0], [b0, 0], [b1, 4], [a1, 4]]);
    f.parapet(0.06, kit.top, rim, 0.3, white, white);
  }
}

/**
 * 165 Jessie, the California Demokrat's newspaper building: C. A.
 * Meussdorffer, 1912. After the description and photograph in the Transit
 * Center District survey (Kelley & VerPlanck 2007, Carey & Co. 2010): cream
 * stucco, five storeys, two bays to each street, three double-hung windows
 * in red-brown frames to a bay, shopfronts under a transom band, a sheet
 * metal string course, an ornamented frieze and a deep modillioned cornice,
 * an iron escape on Annie. Its size on the map is larger than the lot in the
 * survey, so the bays are wider here; the two walls to the neighbours are
 * plain guesses.
 */
function demokrat(kit: Kit) {
  const cream = stone(0xcdc2ac), trim = stone(0xb9ad95), tin = metal(0x5b554c), wood = metal(0x6e3d2c), dark = metal(0x2e2f2e), rail = metal(0x77736a);
  const W = 0.55, rim = kit.deck + 0.1, h = levels(kit, [0, 5, 8.45, 11.9, 15.35, kit.top]), eaves = kit.top - 0.45;
  const jessie = kit.fronts.find((f) => f.faces(317, 12))!, annie = kit.fronts.find((f) => f.faces(45, 12))!;
  kit.square([jessie, annie], W);
  for (const f of kit.fronts) {
    if (f !== jessie && f !== annie) {
      f.wall(-1.3, rim, 0.4, trim);
      f.parapet(0.4, kit.top, rim, 0.3, trim, tarred);
      continue;
    }
    // Annie keeps a blank strip between its bays, for the escape to land on.
    const bays: [number, number][] = f === jessie ? [[0.95, 6.75], [7.45, f.span - 0.9]] : [[1.3, 6.4], [f.span - 6.75, f.span - 0.95]];
    f.wall(-1.3, h(5), W, cream, bays.map(([a, b]) => ({ u: a, w: b - a, lo: -1.25, hi: h(4.55), back: 0.12 })));
    for (const [i, [a, b]] of bays.entries()) {
      const w = b - a, entry = f === jessie ? (i ? 0.62 : 0.4) : -1;
      f.glaze({ u: a, w, lo: h(3.5), hi: h(4.5), back: 0.14, sash: { cols: 6, rows: 1, shop: true } });
      f.block(a, b, h(3.36), h(3.5), 0.14, 0.4, cream);
      f.glaze({ u: a, w, lo: 0.95, hi: h(3.36), back: 0.14, sash: { cols: 3, rows: 1, shop: true } });
      if (entry < 0) f.block(a, b, -1.3, 0.95, 0.1, W - 0.05, cream);
      else {
        const x = a + entry * w;
        f.block(a, x, -1.3, 0.95, 0.1, W - 0.05, cream);
        f.block(x + 1.25, b, -1.3, 0.95, 0.1, W - 0.05, cream);
        f.block(x, x + 1.25, 0, h(3.36), 0.14, 0.24, dark);
        f.glaze({ u: x + 0.14, w: 0.97, lo: 0.3, hi: h(2.5), back: 0.28, sash: { cols: 1, rows: 1, shop: true } });
      }
    }
    f.band(h(4.72), h(4.9), W, W + 0.18, tin);
    f.band(h(4.9), h(5.12), W, W + 0.4, tin);

    for (let i = 0; i < 4; i++) {
      const z = 5 + i * 3.45, sill = h(z + 0.88), head = h(z + 2.92), gap = 0.3;
      f.wall(h(z), i < 3 ? h(z + 3.45) : rim, W, cream, bays.flatMap(([a, b]) => [0, 1, 2].map((j) => {
        const w = (b - a - 2 * gap) / 3;
        return { u: a + j * (w + gap), w, lo: sill, hi: head, back: 0.2, sash: { cols: 1, rows: 2 } };
      })));
      for (const [a, b] of bays) {
        f.block(a - 0.12, b + 0.12, sill - 0.16, sill, W, W + 0.14, trim);
        const w = (b - a - 2 * gap) / 3;
        for (let j = 0; j < 3; j++) {
          const x = a + j * (w + gap);
          for (const e of [x, x + w - 0.08]) f.block(e, e + 0.08, sill, head, 0.2, 0.34, wood);
          f.block(x, x + w, (sill + head) / 2 - 0.04, (sill + head) / 2 + 0.04, 0.2, 0.32, wood);
          f.block(x, x + w, head - 0.08, head, 0.2, 0.34, wood);
        }
      }
    }

    // Frieze, egg-and-dart, brackets and a deep cornice.
    const [left, right] = f.ends(W);
    f.band(eaves - 0.12, eaves, W, W + 0.1, trim);
    f.carved(left, right, eaves, eaves + 0.62, W + 0.05, 0xc3b491, 0.62);
    teeth(f, left, right, 0.2, 0.11, eaves + 0.66, eaves + 0.82, W, W + 0.16, trim);
    f.band(eaves + 0.82, eaves + 0.92, W, W + 0.22, cream);
    teeth(f, left + 0.05, right - 0.05, 0.78, 0.3, eaves + 0.92, eaves + 1.2, W, W + 0.86, cream);
    f.band(eaves + 1.2, eaves + 1.42, W, W + 1, cream);
    f.band(eaves + 1.42, rim, W, W + 1.14, trim);
    f.parapet(W, kit.top, rim, 0.4, cream, tarred);
    if (f === annie) f.fireEscape(1.9, 3.7, [5.35, 8.8, 12.25, 15.7].map(h), W, rail);
  }
}

export const warehouses: Record<string, Design> = {
  "b-123-townsend-st": { floors: 6, build: townsend },
  "b-444-de-haro-st": { floors: 3, build: western },
  "b-165-jessie-st": { floors: 5, build: demokrat },
  "b-340-bryant-st": { floors: 3, build: ramp },
};
