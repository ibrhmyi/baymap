import { shade } from "./buildingKit";
import type { Point } from "./catalog";
import type { GeoBuilder, LANDMARK_BUILDERS, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";
import { sides, type Side } from "./walls";

/**
 * Montgomery-Washington Tower, 655 Montgomery Street, 1983: offices with homes
 * on the top storeys. The city's 2018 case file has photographs of it from all
 * three of its streets. They give the pale stone, the punched windows, the
 * corner at Washington Street stepped back in three all-glass corners over a
 * stone band, the square piers two storeys tall with the lobby behind them, the
 * storey of round grilles in square panels over these, and the brass canopy
 * with a glass half dome at the homes' door. The steps are in the survey of the
 * outline as well. Heights are judged from the photographs. Guesses: the second
 * stepped corner, towards Merchant Street, in glass too, the wall towards the
 * hotel, everything above the storeys in the photographs.
 * https://sfplanning.s3.amazonaws.com/commissions/cpcpackets/2017-010480CUAVAR.pdf
 */
export const washingtonTower: typeof LANDMARK_BUILDERS = [["Montgomery-Washington Tower", build]];

const TOP = 92, STOREY = TOP / 23, BASE = 3 * STOREY, PIERS = 7.1, V = 0.42;
/** The outline with its steps: which walls are glass from pier to pier, and which face a street. */
const WALLS: [x: number, y: number, kind: "stone" | "glass" | "plain"][] = [
  [-16.9, -22.9, "stone"], [19.8, -17.1, "glass"], [19.35, -13.5, "glass"], [21.65, -13.1, "glass"], [21.25, -10.75, "glass"], [23.35, -10.4, "stone"],
  [19.1, 16.95, "glass"], [16.5, 16.55, "glass"], [16.15, 19.05, "glass"], [13.85, 18.7, "glass"], [13.5, 20.9, "glass"], [11.1, 20.55, "glass"], [10.75, 22.95, "stone"],
  [-23.2, 17.4, "plain"],
];
const stone: RGB = [0.86, 0.8, 0.7], pale: RGB = [0.92, 0.87, 0.78], worn: RGB = [0.64, 0.58, 0.5], dark: RGB = [0.1, 0.1, 0.1], lobby: RGB = [0.8, 0.62, 0.38], brass: RGB = [0.62, 0.45, 0.17];

function build(g: GeoBuilder) {
  const f = g.frame(-122.40360945, 37.7952393), all = sides(g, f, WALLS.map(([x, y]) => [x, y] as Point));
  all.forEach((s, i) => (WALLS[i][2] === "glass" ? step(s) : wall(s, WALLS[i][2] === "plain")));
  canopy(all[12], 0.85 + (3.5 * (all[12].long - 1.7)) / 7);

  /** A strip the length of the wall, mitred at its ends, with its top and underside if asked. */
  function strip(s: Side, v: number, lo: number, hi: number, color: RGB, from = 0, flats = true) {
    const at = (d: number, z: number, end: boolean) => s.at(end ? s.long + d * s.right : -d * s.left, d, z);
    g.panel(f, at(v, lo, false), at(v, lo, true), at(v, hi, true), at(v, hi, false), color, MAT_STONE);
    if (!flats) return;
    g.panel(f, at(v, hi, false), at(v, hi, true), at(from, hi, true), at(from, hi, false), shade(color, 0.9), MAT_STONE);
    g.panel(f, at(from, lo, false), at(from, lo, true), at(v, lo, true), at(v, lo, false), shade(color, 0.7), MAT_STONE);
  }

  /** One side of a stepped corner: a stone band to a storey, all glass between. */
  function step(s: Side) {
    const open = s.left > 0 && s.right < 0 ? 0 : 1;
    for (let k = 3; k <= 23; k++) strip(s, V, k === 3 ? BASE - 1.4 : k * STOREY - 0.72, k === 23 ? TOP + 1.1 : k * STOREY + 0.62, stone);
    // Dark posts at both ends of the glass and a rail low across it.
    for (let k = 3; k < 23; k++) {
      const lo = k * STOREY + 0.62, hi = (k + 1) * STOREY - 0.72;
      s.rect(0.02, s.long - 0.02, 0.17, lo + 0.62, lo + 0.72, dark, MAT_STEEL);
      s.rect(open ? 0.02 : s.long - 0.14, open ? 0.14 : s.long - 0.02, 0.17, lo, hi, dark, MAT_STEEL);
    }
    // Two bands of plain stone under it, the lower one set back, over the open corner.
    strip(s, V + 0.3, PIERS + 1.5, BASE - 1.4, pale, V);
    strip(s, 0.52, PIERS - 1, PIERS + 1.5, worn, 0, false);
    const soffit = (d: number, end: boolean) => s.at(end ? s.long + d * s.right : -d * s.left, d, PIERS - 1);
    g.panel(f, soffit(0.16, false), soffit(0.16, true), soffit(0.52, true), soffit(0.52, false), shade(worn, 0.7), MAT_STONE);
    const glass = (v: number, end: boolean) => (end ? s.long + v * s.right : -v * s.left), half = s.long / 2;
    s.rect(glass(0.16, false), half, 0.16, 0, PIERS - 1, shade(lobby, 0.34), MAT_EMISSIVE);
    s.rect(half, glass(0.16, true), 0.16, 0, PIERS - 1, shade(lobby, 0.46), MAT_EMISSIVE);
    for (const u of [0.12, half, s.long - 0.12]) s.rect(u - 0.06, u + 0.06, 0.33, 0, PIERS - 1, dark, MAT_STEEL);
    s.rect(glass(0.5, false), glass(0.5, true), 0.5, 2.7, 2.85, dark, MAT_STEEL);
  }

  function wall(s: Side, plain: boolean) {
    const n = Math.round((s.long - 1.6) / 2.42), edge = (s.long - n * 2.42 + 0.86) / 2, bay = 2.42, wide = 1.56;
    const l = (v: number) => -v * s.left, r = (v: number) => s.long + v * s.right;
    const posts = (lo: number, hi: number) => {
      for (let i = 0; i <= n; i++) {
        const a = i ? edge + (i - 1) * bay + wide : l(V), b = i < n ? edge + i * bay : r(V);
        s.rect(a, b, V, lo, hi, stone);
        if (i) reveal(s, a, lo, hi, false);
        if (i < n) reveal(s, b, lo, hi, true);
      }
    };
    // The windows, square but for a pair in the middle that reaches down to the floor below.
    for (let k = 3; k <= 23; k++) strip(s, V, k === 3 ? BASE - 0.2 : k * STOREY - 0.95, k === 23 ? TOP + 1.1 : k * STOREY + 0.9, stone);
    for (let k = 3; k < 23; k++) posts(k * STOREY + 0.9, (k + 1) * STOREY - 0.95);
    if (!plain) for (let k = 3; k < 23; k++) for (const i of [0, Math.floor(n / 2) - 1, Math.floor(n / 2)]) {
      const a = edge + i * bay;
      s.rect(a, a + wide, V + 0.16, k * STOREY + 0.36, k * STOREY + 0.9, [0.16, 0.2, 0.24], MAT_STEEL);
    }
    if (plain) { strip(s, V, -1, BASE - 0.2, worn, 0, false); return; }
    // The storey of grilles: a disc in a square panel to every other bay.
    strip(s, V + 0.2, PIERS + 0.9, BASE - 0.2, pale, V);
    const piers = Math.round(s.long / 4.9), pitch = (s.long - 1.7) / piers;
    for (let i = 0; i < piers; i++) {
      const u = 0.85 + (i + 0.5) * pitch, z = PIERS + 2.75;
      s.rect(u - 1.25, u + 1.25, V + 0.36, z - 1.25, z + 1.25, worn);
      disc(s, u, z, V + 0.52, 0.98, pale);
      disc(s, u, z, V + 0.68, 0.76, dark);
      disc(s, u, z, V + 0.84, 0.2, worn);
    }
    // Square piers, with the glass of the lobby and the shops between them.
    strip(s, 0.3, PIERS - 1, PIERS + 0.9, worn, 0, false);
    for (let i = 0; i <= piers; i++) {
      const u = 0.85 + i * pitch;
      s.fin(u - 0.85, u + 0.85, 0, 1.05, -1, PIERS + 0.9, pale);
      s.flat(u - 0.85, u + 0.85, V + 0.2, 1.05, PIERS + 0.9, pale);
      for (const z of [2.4, 4.75]) s.rect(u - 0.85, u + 0.85, 1.21, z - 0.02, z + 0.02, worn);
      if (i === piers) break;
      const a = u + 0.85, b = u + pitch - 0.85;
      s.rect(a, b, 0.05, 0.1, PIERS - 1, shade(lobby, 0.72 + 0.26 * ((i * 7) % 3) / 2), MAT_EMISSIVE);
      for (const m of [a + (b - a) / 3, a + (2 * (b - a)) / 3]) s.fin(m - 0.085, m + 0.085, 0.05, 0.26, 0.1, PIERS - 1, dark, MAT_STEEL);
      s.rect(a, b, 0.42, 2.75, 2.92, dark, MAT_STEEL);
    }
  }

  function reveal(s: Side, u: number, lo: number, hi: number, leftSide: boolean) {
    const p: Vec3[] = [s.at(u, V, lo), s.at(u, 0, lo), s.at(u, 0, hi), s.at(u, V, hi)];
    if (!leftSide) p.reverse();
    g.panel(f, p[0], p[1], p[2], p[3], shade(stone, 0.8), MAT_STONE);
  }

  function disc(s: Side, u: number, z: number, v: number, radius: number, color: RGB) {
    const round = (i: number): Vec3 => s.at(u + radius * Math.cos((i * Math.PI) / 8), v, z + radius * Math.sin((i * Math.PI) / 8));
    for (let i = 0; i < 16; i++) g.tri(f, s.at(u, v, z), round(i), round(i + 1), color, MAT_STONE);
  }

  /** The homes' door on Washington Street. */
  function canopy(s: Side, mid: number) {
    const half = 1.75, out = 3.9, up = 3.7;
    for (const u of [mid - half, mid + half - 0.24]) s.fin(u, u + 0.24, out - 0.24, out, 0, up, brass, MAT_STEEL);
    s.block(mid - half - 0.1, mid + half + 0.1, 1.3, out + 0.12, up, up + 0.45, brass, MAT_STEEL);
    s.rect(mid - 1.2, mid + 1.2, 0.58, 0.1, 3, shade(lobby, 1.2), MAT_EMISSIVE);
    const arc = (i: number, v: number): Vec3 => { const a = Math.PI * (i / 10); return s.at(mid - half * Math.cos(a), v, up + 0.45 + 1.5 * Math.sin(a)); };
    for (let i = 0; i < 10; i++) {
      g.panel(f, arc(i, out), arc(i + 1, out), arc(i + 1, 1.3), arc(i, 1.3), i % 2 ? [0.36, 0.46, 0.44] : [0.42, 0.52, 0.5], MAT_STEEL);
      g.tri(f, s.at(mid, out, up + 0.45), arc(i + 1, out), arc(i, out), [0.46, 0.56, 0.54], MAT_STEEL);
    }
  }
}
