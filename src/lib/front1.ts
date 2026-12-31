import type { Point } from "./catalog";
import type { Design } from "./oldDesigns";
import type { Front, Kit } from "./oldFronts";
import { levels, metal, stone, tarred } from "./oldPaint";

/**
 * 1 Front Street, 1979. The city's case file 2019-001995CUA holds the approval
 * of 1975, which describes 38 storeys of flush solar-gray glass and natural
 * aluminum, a saw-toothed face to Market Street and a north wall without
 * windows, and photographs of 2019: bands with rounded corners, thin upright
 * joints, louvers beside a plain strip at the north end of Front Street, and
 * the entrance under a glass canopy near it. The storeys are read off the
 * photograph and come out at thirty-eight. Guesses: the shades, the shops'
 * divisions and the west side. The approval also steps back the top four
 * floors; the survey gives one height, so the model doesn't.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2019-001995CUA.pdf
 */
const W = 0.42, SHOPS = 5.1, FIRST = 6.9, PANE = 1.6, ROUND = 1.6;

function front(kit: Kit) {
  const alloy = metal(0xa6aaad), joint = metal(0xc0c3c5), under = metal(0x8f9497), dark = metal(0x17191b), fascia = metal(0x6f7577), slat = metal(0x9da2a5), pale = stone(0xc6baa4), brass = metal(0x8a6f42);
  // The opened building counts its storeys as the map does.
  const count = kit.bare ? Math.round(kit.top / kit.storey) - 1 : 37, per = (kit.top - FIRST) / count, floor = (i: number) => FIRST + i * per;
  const z = levels(kit, [0, ...Array.from({ length: count + 1 }, (_, i) => floor(i))]), rim = kit.deck + 0.8;

  /** Ribbons of glass between bands of aluminum, over shop windows or a plain foot. */
  const ribbons = (f: Front, u0: number, u1: number, v: number, foot: "shops" | "plain" | "none") => {
    const panes = Math.max(1, Math.min(15, Math.round((u1 - u0) / PANE)));
    for (let i = 0; i < count; i++) {
      const lo = z(floor(i)), sill = lo + (i ? 0.62 : 0), head = z(floor(i + 1)) - (i === count - 1 ? 0.1 : 1.16);
      f.rect(u0, u1, lo, sill, v, alloy);
      f.glaze({ u: u0, w: u1 - u0, lo: sill, hi: head, back: v, sash: { cols: panes, rows: 1 } });
      f.rect(u0, u1, head, z(floor(i + 1)), v, alloy);
    }
    f.rect(u0, u1, z(FIRST + per * count), rim, v, alloy);
    f.flat(u0, u1, v - 0.35, v, rim, alloy);
    f.rect(u0, u1, foot === "shops" ? SHOPS : -1.2, z(FIRST), v, alloy);
    // Joints as thin as they can be drawn, the height of the tower.
    for (let k = u1 - u0 > PANE ? 0 : 1; k < panes; k++) f.rect(u0 + ((u1 - u0) * k) / panes - 0.02, u0 + ((u1 - u0) * k) / panes + 0.02, foot === "shops" ? SHOPS : 0, rim, v + 0.02, joint);
    if (foot !== "shops") return;
    f.rect(u0, u1, 4.3, SHOPS, v + 0.02, fascia);
    f.rect(u0, u1, -1.2, 0.25, v, dark);
    f.glaze({ u: u0, w: u1 - u0, lo: 0.25, hi: 4.3, back: v, sash: { cols: panes, rows: 1, shop: true } });
    f.rect(u0, u1, 0.25, 0.7, v + 0.03, brass);
  };

  const long = (f: Front) => {
    // Front Street: ribbons, a stack of louvers, a plain strip; the door below.
    const end = f.ends(W)[1], vents = f.span - 4.2, strip = f.span - 2.5, start = cut(f, 0);
    const door: Point = [15.6, 28.2];
    ribbons(f, start, door[0] - 1.8, W, "shops");
    ribbons(f, door[0] - 1.8, vents, W, "none");
    f.wall(z(floor(0)), rim, W, alloy, [], vents, end);
    f.rect(vents, strip, -1.2, z(FIRST), W, alloy);
    f.rect(strip, end, -1.2, z(FIRST), W, alloy);
    for (let i = 0; i < count; i++) {
      const lo = z(floor(i)) + (i ? 0.62 : 0.1), hi = z(floor(i + 1)) - 1.16;
      f.rect(vents + 0.12, strip - 0.1, lo, hi, W + 0.02, fascia);
      for (let k = 0; k < 7; k++) f.rect(vents + 0.12, strip - 0.1, lo + (k * (hi - lo)) / 7, lo + ((k + 0.55) * (hi - lo)) / 7, W + 0.045, slat);
    }
    // The portal stands open in the aluminum, stone on its right.
    f.block(door[0], door[1], 0, 4.7, W, W + 0.02, dark);
    f.glaze({ u: door[0] + 0.4, w: 8.6, lo: 0.1, hi: 3.5, back: W + 0.05, sash: { cols: 6, rows: 1, shop: true } });
    f.rect(door[0] + 9.3, door[1] - 0.2, 0, 4.6, W + 0.05, pale);
    for (const u of [door[0] + 2.8, door[0] + 6.2]) f.block(u, u + 0.12, 0, 3.5, W, W + 0.12, joint);
    f.block(door[0] + 0.2, door[0] + 9.2, 3.6, 3.78, W, W + 2.6, joint, slat);
    f.block(door[0], door[1], 4.7, 4.95, W, W + 0.12, fascia);
  };

  /** Where a front's flat part begins or ends, short of a rounded corner. */
  const cut = (f: Front, side: 0 | 1) => {
    const turn = side ? f.right : f.left, reach = f.ends(W)[side];
    return turn > 0.7 ? reach + (side ? -ROUND : ROUND) * turn : reach;
  };
  kit.fronts.forEach((f, i) => {
    const next = kit.fronts[(i + 1) % kit.fronts.length], east = f.faces(81, 12) && f.span > 20, north = f.faces(351, 12) && f.span > 20;
    if (north) {
      const [a, b] = f.ends(W);
      f.rect(a, b, -1.2, rim, W, alloy);
      f.flat(a, b, W - 0.35, W, rim, alloy);
      for (let k = 0; k <= count; k++) f.rect(a, b, z(floor(k)) - 0.02, z(floor(k)) + 0.02, W + 0.02, under);
      for (let u = 4; u < f.span; u += 4) f.rect(u - 0.02, u + 0.02, 0, rim, W + 0.02, under);
    } else if (east) long(f);
    else ribbons(f, cut(f, 0), cut(f, 1), W, f.faces(261, 12) ? "plain" : "shops");
    f.parapet(W - 0.35, kit.top, rim, 0.1, alloy, tarred);
    if (f.right <= 0.7 || north || next.faces(351, 12)) return;
    // Round the corner in five narrow facets, tangent to both walls.
    const [, end] = f.ends(W), half = Math.atan(f.right), radius = ROUND;
    const from = end - ROUND * f.right, points: Point[] = Array.from({ length: 6 }, (_, k) => {
      const t = (2 * half * k) / 5;
      return [from + radius * Math.sin(t), W - radius + radius * Math.cos(t)];
    });
    for (let k = 0; k < 5; k++) {
      const facet = f.facet(points[k], points[k + 1]);
      ribbons(facet, 0, facet.span, 0, f.faces(261, 12) ? "plain" : "shops");
    }
  });
}

export const frontDesign: Record<string, Design> = { "b-1-front-st": { floors: 38, build: front } };
