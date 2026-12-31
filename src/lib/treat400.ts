import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit } from "./oldFronts";
import { levels, letters, metal, stone, tarred } from "./oldPaint";
import { plainBack } from "./plainBack";
import { shutter, steel } from "./workshop";

/**
 * 400 Treat Avenue at 17th Street, 1988: two storeys of concrete under pale
 * stucco. The city's Showplace Square survey (case 2010.0485U) describes and
 * shows it: a frieze with pairs of small diamond cuts all round the top; sliding
 * windows upstairs, wide ones by the corner and narrower ones down the street;
 * glass brick, metal doors and garage doors at the pavement, on a lighter wall
 * under a ledge; the number on the corner; and a court for parking cut out of
 * the Treat Avenue side. Guesses: the shades, the measures, which bay holds
 * which door, the walls of the court, and the back.
 * https://sfplanning.s3.amazonaws.com/commissions/hpcpackets/2010.0485U.pdf
 */
const W = 0.14;

function corner(kit: Kit) {
  const wall = stone(0xb3aea4), light = stone(0xc6c3bb), ledge = stone(0xa39e95), frame = metal(0x2c2e30), door = metal(0xb9b7b0), slat = metal(0x9c9a93), dark = metal(0x25272a), brickGlass = stone(0x9caaaa), joint = stone(0x7f8d8d), cut = stone(0x7c776e);
  const z = levels(kit, [0, 4, 8]), rim = kit.deck + 0.05, line = z(3.6);

  type Low = "glass" | "garage" | "door" | "open";
  /** Windows upstairs as [from, width], and what stands at the pavement, measured from the left. */
  const front = (f: Front, high: [number, number][], low: [Low, number, number][]) => {
    const up = high.map(([u, w]): Hole => ({ u, w, lo: z(4.85), hi: z(6.25), back: 0.03 }));
    const down = low.map(([kind, u, w]): Hole => ({ u, w, lo: kind === "glass" ? 1.2 : 0.02, hi: kind === "garage" ? 3.3 : kind === "door" ? 2.5 : 2.95, back: 0.03 }));
    f.wall(-1.2, line, W - 0.05, light, down);
    f.wall(line, rim, W, wall, up);
    f.block(0, f.span, line - 0.12, line, W - 0.05, W + 0.05, ledge);
    for (const h of up) steel(f, h, frame, { cols: Math.max(2, Math.round(h.w / 1.2)), rows: 1, bars: h.w > 3 ? [0.25, 0.5, 0.75] : h.w > 1.6 ? [0.5] : [] });
    down.forEach((h, i) => {
      const kind = low[i][0];
      if (kind === "garage") shutter(f, h, door, slat);
      else if (kind !== "glass") f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, kind === "door" ? door : dark);
      else {
        f.rect(h.u, h.u + h.w, h.lo, h.hi, 0.03, brickGlass);
        for (let q = h.u + 0.2; q < h.u + h.w - 0.04; q += 0.2) f.rect(q, q + 0.022, h.lo, h.hi, 0.042, joint);
        for (let q = h.lo + 0.2; q < h.hi - 0.04; q += 0.2) f.rect(h.u, h.u + h.w, q, q + 0.022, 0.044, joint);
      }
    });
    // The frieze: a groove, and pairs of diamonds cut into the wall above it.
    f.block(0, f.span, z(7.05), z(7.05) + 0.09, W, W + 0.06, ledge);
    const n = Math.max(1, Math.round(f.span / 2.6)), m = (z(7.1) + rim) / 2 + 0.05;
    for (let i = 0; i < n; i++) for (const s of [-0.34, 0.34]) {
      const u = ((i + 0.5) * f.span) / n + s;
      f.face([[u - 0.2, m], [u, m - 0.2], [u + 0.2, m], [u, m + 0.2]], W + 0.015, cut);
    }
    f.parapet(W, kit.top, rim, 0.3, wall, tarred);
  };

  const treat = kit.fronts.filter((f) => f.faces(102, 12)).sort((p, q) => q.span - p.span), [main, south, court] = [treat[0], ...treat.slice(1).sort((p, q) => q.proud - p.proud)];
  const at = (f: Front) => kit.fronts.indexOf(f), next = (f: Front, by: number) => kit.fronts[(at(f) + by + kit.fronts.length) % kit.fronts.length];
  // The court lies between the two walls that face the street.
  const [end, back] = main && next(main, -2)?.faces(102, 12) ? [south && next(main, -4), next(main, -2)] : [south, court];
  const north = kit.fronts.find((f) => f.faces(355, 12) && f.span > 15), walls = [end, main, back, north].filter((f): f is Front => !!f), reveals = main ? [next(main, -1), next(main, -3)] : [];
  kit.square([...walls, ...reveals], 0.3);
  for (const f of kit.fronts) {
    if (f === main) {
      // Read from the corner of 17th Street, at the right.
      const s = f.span, r = (u: number, w: number): [number, number] => [s - u - w, w];
      front(f, [r(1.6, 4.4), r(8.2, 3.2), r(13.2, 1.4), r(18, 2.4), r(22.6, 1.4), r(26, 2.4), r(30.6, 2.4), r(35.4, 1.4), r(39, 2.4), r(44, 3.2)],
        [["glass", ...r(1.4, 4.6)], ["glass", ...r(7.8, 3.6)], ["door", ...r(13, 1.1)], ["open", ...r(16.2, 2.4)], ["garage", ...r(20.4, 3)], ["glass", ...r(24.6, 1.6)], ["garage", ...r(27.4, 3)], ["garage", ...r(32, 3)], ["door", ...r(36.4, 1.1)], ["garage", ...r(39, 3)], ["glass", ...r(43.6, 3.6)]] as [Low, number, number][]);
      letters(f, "400", s - 8.6, z(3.85), 0.85, W + 0.03, dark);
    } else if (f === north) front(f, [[1.6, 2.2], [6, 2], [10.4, 1.4], [14.2, 2.2]], [["glass", 1.4, 1.9], ["garage", 5, 3.2], ["door", 9.6, 1.1], ["garage", 12.4, 3.2]]);
    else if (f === end) front(f, [[1.6, 3], [7, 2.4], [12, 3]], [["garage", 1.6, 3], ["door", 6.4, 1.1], ["garage", 9.6, 3], ["glass", 14.4, 2.6]]);
    else if (f === back) front(f, [[2, 2.4], [7.4, 2.4], [12.6, 2.4]], [["garage", 1.8, 3], ["door", 7.6, 1.1], ["garage", 11.6, 3]]);
    else if (reveals.includes(f)) front(f, [[4.4, 2.4]], []);
    else plainBack(f, kit, rim, wall);
  }
}

export const treat400: Record<string, Design> = { "b-400-treat-ave": { floors: 2, build: corner } };
