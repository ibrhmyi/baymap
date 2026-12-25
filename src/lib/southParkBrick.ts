import type { Design } from "./oldDesigns";
import type { Hole, Kit } from "./oldFronts";
import { archivolt, brick, levels, metal, stone, tarred } from "./oldPaint";

/**
 * 21 to 27 South Park, 1919, where South Park Commons is. Documented by the
 * city's survey: two storeys of reinforced concrete clad in brick, a flat roof,
 * eight bays to the park, doors of wood set back, most windows in wood sash,
 * panels of applied wood between the storeys, a belt course, segmental arches
 * round the windows, a metal coping. Guesses: which bays have doors, the panes,
 * the piers, the back and side walls, every colour.
 * https://sfplanninggis.org/docs/DPRForms/3775042.pdf
 */
function southPark(kit: Kit) {
  const red = brick(0x8e5642), arch = brick(0x7a4636), trim = stone(0xb9ab95), wood = metal(0x4a5a55), raised = metal(0x5d6f69), dark = metal(0x2c2f31), coping = metal(0x6f7474);
  const n = kit.floors, E = 0.55, rim = kit.deck + 0.55, z = levels(kit, Array.from({ length: n + 1 }, (_, i) => (i * kit.top) / n)), S = kit.storey;
  const streets = kit.fronts.filter((f) => f.faces(300, 32) && f.span > 6);
  // The survey's outline swells by half a metre at the corner: stand clear of it.
  kit.square(streets, 0.62 + E);
  for (const f of kit.fronts) {
    const street = streets.includes(f), W = street ? 0.42 + E : 0.42, P = W + 0.2, G = W - 0.3, bays = street ? 4 : Math.max(1, Math.round(f.span / 5)), bay = f.span / bays, w = street ? bay - 0.95 : 1.7;
    for (let i = 0; i < n; i++) {
      const holes = Array.from({ length: bays }, (_, k): Hole => {
        const u = (k + 0.5) * bay - w / 2;
        if (!street) return { u, w, lo: (i + 0.28) * S, hi: (i + 0.8) * S, arch: 0.22, sash: { cols: 3, rows: 4 } };
        if (i) return { u, w, lo: z((i + 0.19) * S), hi: z((i + 0.86) * S), arch: 0.5, sash: { cols: 6, rows: 4, group: 2 }, back: G };
        // Every other bay of each half has a door, set back.
        return k % 2 ? { u, w, lo: 0, hi: z(0.79 * S), back: E, sash: { cols: 4, rows: 3, shop: true } }
          : { u, w, lo: 0.6, hi: z(0.79 * S), back: G, sash: { cols: 6, rows: 3, group: 2, shop: true } };
      });
      f.wall(i ? z(i * S) : -1.2, z((i + 1) * S), W, red, street || i ? holes : []);
      if (!street || kit.bare) continue;
      for (const [k, { u, lo, hi }] of holes.entries()) {
        if (i) {
          const radius = (w * w / 4 + 0.25), half = Math.asin(w / 2 / radius);
          archivolt(f, u + w / 2, hi - radius, radius, radius + 0.36, W, 0.07, arch, half, 8);
          f.block(u - 0.12, u + w + 0.12, lo - 0.16, lo, W, W + 0.15, trim);
          for (const t of [1 / 3, 2 / 3]) f.block(u + t * w - 0.08, u + t * w + 0.08, lo, hi - 0.12, G + 0.01, G + 0.15, wood);
        } else {
          // The panel between the storeys: boards, with squares of moulding on them.
          f.block(u, u + w, hi + 0.06, hi + 0.94, W, W + 0.06, wood);
          for (let j = 0; j < 3; j++) f.block(u + ((j + 0.12) * w) / 3, u + ((j + 0.88) * w) / 3, hi + 0.2, hi + 0.8, W + 0.06, W + 0.12, raised);
          if (k % 2) for (const t of [0.25, 0.75]) f.block(u + t * w - 0.08, u + t * w + 0.08, 0, hi, E + 0.02, E + 0.16, wood);
          else f.block(u, u + w, 0.06, 0.6, W, W + 0.07, wood);
          f.block(u, u + w, hi - 0.02, hi + 0.06, W, W + 0.16, dark);
        }
      }
    }
    if (street) {
      const [left, right] = f.ends(P);
      for (let k = 0; k <= bays; k++) f.block(k ? k * bay - 0.36 : left, k < bays ? k * bay + 0.36 : right, -1.2, z(kit.top - 0.4), W, P, red);
      f.band(z(S), z(S + 0.24), W, P + 0.1, trim);
      f.band(z(kit.top - 0.4), z(kit.top - 0.2), W, P + 0.12, trim);
    }
    f.wall(kit.top, rim, W, red);
    f.parapet(W, kit.top, rim, 0.45, red, street ? coping : tarred);
  }
}

export const southParkDesign: Record<string, Design> = { "b-27-south-park-st": { floors: 2, build: southPark } };
