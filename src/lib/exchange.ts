import type { Design } from "./oldDesigns";
import type { Front, Hole, Kit, Paint } from "./oldFronts";
import { brick, metal, stone, tarred } from "./oldPaint";

type Look = (f: Front, bay: number, bays: number) => { wall: Paint; holes: (z: number) => Hole[]; trim: Paint; dress: () => void };

/**
 * 1800 Owens, the Exchange on 16th: RIOS with Flad, 2018. Documented: one
 * complex that reads as four distinct buildings, in glass, brick, timber and
 * steel, joined to each other, with terraces and balconies along the main
 * fronts. The surveyed outline does fall into four wings with links between
 * them, and each has a skin of its own here. Which wing wears which, the
 * rhythm of the windows, the balconies and every colour are guesses. Two of
 * the four are really six storeys high; the map gives one height for all.
 * https://architizer.com/projects/the-exchange-at-16th/
 * https://www.flad.com/work/kilroy-exchange-on-16th.php
 * https://www.sfchronicle.com/bayarea/article/Dropbox-taking-entire-building-in-Mission-Bay-12267749.php
 */
function exchange(kit: Kit) {
  const S = kit.storey, W = 0.4, n = kit.floors, rim = kit.deck + 0.75;
  const xs = kit.outline.map((p) => p[0]), ys = kit.outline.map((p) => p[1]);
  const middle = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const pale = metal(0xc3c7c8), dark = metal(0x33383b), steel = metal(0x5b6266), cedar = stone(0x9a6b45), pine = stone(0xb58658);
  const red = brick(0x8d4f3d), sill = stone(0xb9ada0);

  /** Glass from floor to ceiling, in lengths of one bay. */
  const band = (f: Front, bay: number, bays: number, lo: number, gap = 0.1) => (z: number): Hole[] =>
    Array.from({ length: bays }, (_, k) => ({
      u: k * bay + gap, w: bay - 2 * gap, lo: z + lo * S, hi: z + 0.93 * S, back: 0.16, sash: { cols: Math.max(2, Math.round(bay / 1.5)), rows: 1 },
    }));
  const wings: Record<"brick" | "glass" | "timber" | "steel" | "link", Look> = {
    brick: (f, bay, bays) => ({
      wall: red, trim: sill,
      holes: (z) => Array.from({ length: bays }, (_, k) => ({ u: (k + 0.2) * bay, w: 0.6 * bay, lo: z + 0.2 * S, hi: z + 0.86 * S, sash: { cols: 2, rows: 1 } })),
      dress: () => {
        for (let i = 1; i < n; i += i < 2 || i > n - 3 ? 1 : 3) f.band(i * S - 0.1, i * S + 0.08, W, W + 0.07, sill);
      },
    }),
    glass: (f, bay, bays) => ({
      wall: pale, trim: pale, holes: band(f, bay, bays, 0.06),
      dress: () => {
        const fins = Math.round(f.span / 3);
        for (let k = 1; k < fins; k++) f.block((k / fins) * f.span - 0.05, (k / fins) * f.span + 0.05, S, kit.top, W, W + 0.42, pale);
      },
    }),
    timber: (f, bay, bays) => ({
      wall: cedar, trim: dark, holes: band(f, bay, bays, 0.22, 0.45),
      dress: () => {
        // Boards standing before the glass, moved along from floor to floor.
        for (let i = 1; i < n; i++) for (let k = 0; k < bays; k++) {
          const u = k * bay + 0.55 + (((i * 5 + k * 3) % 4) / 3) * (bay - 2.3);
          const [lo, hi, wood] = [(i + 0.08) * S, (i + 0.98) * S, (i + k) % 3 ? pine : cedar] as const;
          f.rect(u, u + 1.2, lo, hi, W + 0.12, wood);
          f.side(u, W, W + 0.12, lo, hi, wood, -1);
          f.side(u + 1.2, W, W + 0.12, lo, hi, wood, 1);
        }
        if (f.span > 25 && !kit.bare) for (let i = 2; i < n; i += 3) for (const at of [0.22, 0.7]) {
          const u = at * f.span, z = i * S;
          f.block(u, u + 5.2, z - 0.12, z + 0.1, W, W + 1.6, dark);
          f.block(u, u + 5.2, z + 0.24, z + 1.1, W + 1.5, W + 1.56, metal(0x8aa0a8));
          for (const e of [u, u + 5.14]) f.block(e, e + 0.06, z + 0.24, z + 1.1, W, W + 1.5, metal(0x8aa0a8));
        }
      },
    }),
    steel: (f, bay, bays) => ({
      wall: steel, trim: dark, holes: band(f, bay, bays, 0.12, 0.3),
      dress: () => {
        for (let k = 0; k <= 2 * bays; k++) {
          const u = Math.max(0.2, Math.min(f.span - 0.2, (k * bay) / 2));
          f.block(u - 0.2, u + 0.2, -1.2, kit.top, W, W + 0.28, dark);
        }
        for (let i = 1; i <= n; i += 2) f.band(i * S - 0.2, i * S + 0.12, W, W + 0.24, dark);
      },
    }),
    link: (f, bay, bays) => ({ wall: pale, trim: pale, holes: band(f, bay, bays, 0.04), dress: () => undefined }),
  };
  const wing = (f: Front) => {
    const [x, y] = f.at(f.span / 2, 0, 0), east = x - middle[0], north = middle[1] - y;
    if (north > 57) return wings.brick;
    if (north > 14 || (north > 8 && east < -20) || (north > 12 && east > 30)) return north > 51 && east < 0 ? wings.link : wings.timber;
    if (north < -51) return wings.steel;
    if (east < -5 || north > 3.5 || (north > -5 && east < 20.6) || (north < -46 && east < 45 && east > 24)) return wings.link;
    return wings.glass;
  };
  for (const f of kit.fronts) {
    const look = wing(f), bays = Math.max(1, Math.round(f.span / (look === wings.brick ? 5 : look === wings.timber ? 6.6 : 10.8))), bay = f.span / bays;
    const { wall, trim, holes, dress } = look(f, bay, bays);
    const shop: Hole[] = f.span < 3 ? [] : Array.from({ length: bays }, (_, k) => ({ u: k * bay + 0.35, w: bay - 0.7, lo: 0.1, hi: 0.84 * S, sash: { cols: Math.round(bay / 1.8), rows: 2, shop: true } }));
    f.wall(-1.2, S, W, look === wings.brick ? red : trim, shop);
    if (f.span < 3) f.wall(S, rim, W, wall);
    else {
      for (let i = 1; i < n; i++) f.wall(i * S, (i + 1) * S, W, wall, holes(i * S));
      f.wall(kit.top, rim, W, wall);
      dress();
    }
    f.parapet(W, kit.top, rim, 0.4, wall, tarred);
  }
}

export const exchangeDesign: Record<string, Design> = { "b-1800-owens-st": { floors: 12, build: exchange } };
