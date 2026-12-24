import { curtains, rhythms, type Character } from "./character";
import type { Stretch } from "./curves";
import type { Box, Paint, RGB, Vertex } from "./officeDetail";

const tone = (hex: number, by = 1): RGB => [
  ((hex >> 16) / 255) * by,
  (((hex >> 8) & 255) / 255) * by,
  ((hex & 255) / 255) * by,
];

/** The wall colours of an open building, lit like the street view's. */
export function wallColors({ kind, wall }: Character) {
  const stone = tone(wall, 0.9);
  return {
    stone,
    pale: stone.map((c) => Math.min(0.92, c * 1.12 + 0.05)) as RGB,
    deep: stone.map((c) => c * (kind === "piers" || kind === "fins" ? 0.55 : 0.8)) as RGB,
  };
}

// The solid parts of a wall, on the same grid of windows as fronts.ts draws
// from further off: piers, the bands between floors, ledges and the cornice.
export function realFacade(
  { kind, glass }: Character,
  { stone, pale, deep }: ReturnType<typeof wallColors>,
  box: Box,
  span: number,
  base: number,
  roof: number,
  street: number,
  storey: number,
  floors: number,
  crown: boolean,
  /** The curved wall this edge is part of, if it is. */
  run?: Stretch,
  /** Whether the wall goes on above this piece of it. */
  open = false,
) {
  const { per, pier, sill, head, depth } = rhythms[kind];
  const from = run?.from ?? 0, total = run?.total ?? span;
  const bays = Math.max(1, Math.round(total / 4.2));
  const windows = Math.round(bays * per);
  const pitch = total / windows;
  /** A solid from the glass out to `out` metres in front of it. */
  const solid = (
    u: number, width: number, out: number, lo: number, hi: number, color: RGB,
  ) => hi > lo && box(u, (out - 0.25) / 2, width, out + 0.25, lo, hi, color);
  // Along the edge and round its corners. Where the wall curves on, only
  // far enough to close the joint with the next edge.
  const starts = from < 0.01, ends = from + span > total - 0.01;
  const strip = (reach: number, out: number, lo: number, hi: number, color: RGB) => {
    const left = starts ? reach : reach * 0.2, right = ends ? reach : reach * 0.2;
    return solid((span + right - left) / 2, span + left + right, out, lo, hi, color);
  };
  const across = (out: number, lo: number, hi: number, color: RGB) =>
    strip(out > 0.3 ? out : 0, out, Math.max(base, lo), Math.min(roof, hi), color);
  /** The uprights that stand on this edge, and how far along it. */
  const uprights: [k: number, u: number][] = [];
  for (let k = 0; k <= windows; k++) {
    const u = k * pitch - from;
    if ((starts || u >= 0) && (ends || u < span)) uprights.push([k, u]);
  }

  if (curtains.has(kind)) {
    const panel = tone(glass, 0.3);
    for (const [k, u] of uprights)
      solid(u, 0.07, k % per ? 0.14 : 0.24, base, roof, k % per ? stone : pale);
    for (let floor = 1; floor <= floors; floor++) {
      const z = street + floor * storey;
      if (z < base + 0.5 || z > roof + 0.01) continue;
      solid(span / 2, span, 0.07, z - 0.05, Math.min(roof, z + sill * storey), panel);
      solid(span / 2, span, 0.13, z - 0.1, z - 0.02, stone);
    }
    if (!open) solid(span / 2, span, 0.3, roof - 0.12, roof + 0.95, stone);
    return;
  }

  const tall = floors > 2;
  // Plain stone turns a rounded corner: see curves.ts.
  const turn = run ? run.solid : span < 2.4 && kind !== "serrated";
  if (turn) solid(span / 2, span + 0.1, depth, base, roof, stone);
  const shops = tall && kind !== "stucco" && base <= street + 0.5;
  const first = street + storey;
  for (const [k, u] of turn ? [] : uprights) {
    const main = kind === "crate" || k % per === 0;
    // At the street only the bay's own piers come down.
    const foot = shops && !main ? first : base;
    if (kind === "grooved") {
      // Two ribs of granite with a groove between.
      const rib = pier * pitch * 0.42;
      for (const side of [-1, 1]) solid(u + side * (pier * pitch - rib) * 0.5, rib, depth, foot, roof, stone);
      solid(u, pier * pitch * 0.3, depth - 0.3, foot, roof, deep);
    } else solid(u, pier * pitch, depth, foot, roof, stone);
    if (shops && main) solid(u, Math.max(0.55, pier * pitch), depth + 0.06, base, first, stone);
  }
  const band = kind === "piers" || kind === "fins" ? depth * 0.35 : kind === "ribbon" ? depth + 0.06 : depth * 0.8;
  for (let floor = 0; floor <= floors; floor++) {
    const z = street + floor * storey;
    const lo = z - (1 - head) * storey;
    const hi = z + (floor ? sill : 0.05) * storey;
    if (turn || hi < base || lo > roof) continue;
    if (kind === "grooved" && floor && floor < floors) {
      across(0.06, lo, hi, tone(glass, 0.46));
      across(0.13, hi - 0.07, hi, pale);
      continue;
    }
    across(band, lo, floor === floors ? roof : hi, kind === "piers" || kind === "fins" ? deep : stone);
    if (floor && floor < floors && (kind === "loft" || kind === "stucco" || kind === "palazzo"))
      across(depth + 0.05, hi - 0.1, hi, pale);
  }

  if (kind === "palazzo" || kind === "loft") {
    const rich = kind === "palazzo";
    if (tall) across(depth + 0.22, first + storey * (rich ? 1 : 0) - 0.3, first + storey * (rich ? 1 : 0) + 0.12, pale);
    if (rich && floors > 6) {
      const attic = street + (floors - 2) * storey;
      across(depth + 0.2, attic - 0.28, attic + 0.1, pale);
    }
    // The cornice throws the shadow that ends the wall.
    const reach = depth + (rich ? 0.95 : 0.4);
    const drop = rich ? 0.75 : 0.4;
    if (crown) {
      strip(depth, depth + 0.12, roof - drop - 0.35, roof - drop, pale);
      const count = Math.max(1, Math.round(span / (rich ? 1.15 : 0.85)));
      for (let k = 0; k < count; k++)
        solid(((k + 0.5) * span) / count, 0.34, reach - 0.18, roof - drop, roof - drop + 0.36, stone);
      strip(reach, reach, roof - drop + 0.36, roof + 0.02, pale);
      strip(reach - 0.2, reach - 0.2, roof + 0.02, roof + 0.16, stone);
    }
    strip(depth, depth, roof - 0.05, roof + 0.85, stone);
    strip(depth + 0.1, depth + 0.1, roof + 0.85, roof + 0.98, pale);
    return;
  }
  strip(depth, depth, roof - 0.05, roof + 0.9, stone);
  strip(depth + 0.06, depth + 0.06, roof + 0.9, roof + 1, pale);
}

/**
 * 633 Folsom: a glass wall behind bent sunshades, one over each window. An
 * arm runs along the head and another down the side; they are deepest where
 * they meet and die into the wall at their ends. Their depth is known to vary
 * with height; deeper toward the top, the bay width and the colour are guesses.
 */
export function hoodFacade(
  { stone, pale }: ReturnType<typeof wallColors>,
  box: Box,
  paint: Paint,
  span: number,
  windows: number,
  roof: number,
  street: number,
  storey: number,
  floors: number,
) {
  const metal: RGB = [0.2, 0.22, 0.25];
  const pitch = span / windows;
  const quad = (points: Vertex[], color: RGB, shade: number) => {
    for (const i of [0, 1, 2, 2, 3, 0]) paint(points[i], color, shade);
  };
  const at = (u: number, v: number, z: number) => box.point(u, v, z);
  for (let k = 0; k <= windows; k++) {
    box(k * pitch, 0.02, 0.12, 0.3, street + storey, roof, metal);
    if (k % 2 === 0) box(k * pitch, 0.1, 0.5, 0.7, street, street + storey, stone);
  }
  box(span / 2, 0.12, span, 0.66, street + storey - 0.45, street + storey + 0.1, pale);
  for (let floor = 1; floor < floors; floor++) {
    const foot = street + floor * storey + 0.3;
    const head = street + (floor + 1) * storey - 0.12;
    if (floor > 1) box(span / 2, 0.02, span, 0.24, foot - 0.42, foot, metal);
    const deep = 0.5 + (0.75 * floor) / floors;
    const thick = 0.17, tip = 0.14;
    for (let k = 0; k < windows; k++) {
      const [a, b] = [k * pitch + 0.1, (k + 1) * pitch - 0.1];
      const under = head - thick, inner = a + thick;
      quad([at(a, 0, head), at(b, 0, head), at(b, tip, head), at(a, deep, head)], pale, 1);
      quad([at(inner, 0, under), at(b, 0, under), at(b, tip, under), at(inner, deep, under)], stone, 0.5);
      quad([at(a, deep, head), at(b, tip, head), at(b, tip, under), at(a, deep, under)], pale, 0.92);
      quad([at(a, 0, head), at(a, deep, head), at(a, tip, foot), at(a, 0, foot)], stone, 0.78);
      quad([at(inner, 0, under), at(inner, deep, under), at(inner, tip, foot), at(inner, 0, foot)], stone, 0.62);
      quad([at(a, deep, head), at(inner, deep, under), at(inner, tip, foot), at(a, tip, foot)], pale, 0.88);
    }
  }
  box(span / 2, 0.1, span + 0.5, 0.55, roof - 0.12, roof + 1, pale);
}

/**
 * 580 California: bay windows in three leaves between round columns, over a
 * two-storey arcade. How far each stands out from the wall is a guess.
 */
export function bowedFacade(
  { stone, pale, deep }: ReturnType<typeof wallColors>,
  box: Box,
  paint: Paint,
  span: number,
  roof: number,
  street: number,
  storey: number,
  floors: number,
) {
  const { pier, sill, head } = rhythms.bowed;
  if (span < 2.4) {
    box(span / 2, 0.1, span + 0.1, 0.6, street, roof + 1, stone);
    return;
  }
  const metal: RGB = [0.13, 0.14, 0.15];
  const bays = Math.max(1, Math.round(span / 4.2));
  const pitch = span / bays;
  const at = (u: number, v: number, z: number) => box.point(u, v, z);
  const quad = (points: Vertex[], color: RGB, shade: number) => {
    for (const i of [0, 1, 2, 2, 3, 0]) paint(points[i], color, shade);
  };
  const upper = street + 2 * storey;
  const radius = (pier * pitch) / 2;
  for (let k = 0; k <= bays; k++) {
    const u = k * pitch;
    for (let i = 0; i < 8; i++) {
      const [a, b] = [i, i + 1].map((j) => Math.PI * (j / 8));
      const edge = (t: number, z: number) => at(u - Math.cos(t) * radius, Math.sin(t) * 0.75, z);
      const shade = 0.72 + 0.28 * Math.sin((a + b) / 2 + 0.35);
      quad([edge(a, upper), edge(b, upper), edge(b, roof - 0.5), edge(a, roof - 0.5)], stone, shade);
    }
    box(u, 0.3, 2 * radius + 0.3, 1.15, roof - 0.5, roof - 0.1, pale);
    box(u, 0.3, 2 * radius + 0.3, 1.15, upper, upper + 0.5, pale);
  }
  // Each window's foot, and the slender bars where its leaves meet.
  const out = 0.58;
  for (let k = 0; k < bays; k++) {
    const [left, right] = [k * pitch + radius, (k + 1) * pitch - radius];
    const fold = (right - left) / 4;
    const plan = [[left, 0], [left + fold, out], [right - fold, out], [right, 0]];
    for (let floor = 2; floor <= floors; floor++) {
      const z = street + floor * storey;
      const lo = floor === 2 ? z : z - (1 - head) * storey;
      const hi = floor === floors ? roof - 0.1 : z + sill * storey;
      for (let i = 0; i < 3; i++) {
        const [a, b] = [plan[i], plan[i + 1]];
        quad([at(a[0], a[1], lo), at(b[0], b[1], lo), at(b[0], b[1], hi), at(a[0], a[1], hi)], stone, [0.74, 0.92, 0.84][i]);
      }
      for (const [face, shade] of [[hi, 1], [lo, 0.45]])
        quad(plan.map(([u, v]) => at(u, v, face)), stone, shade);
      if (floor === floors) continue;
      const next = z + (head) * storey;
      for (const i of [1, 2]) box(plan[i][0], out - 0.05, 0.09, 0.1, hi, next, metal);
    }
  }
  // The arcade: piers, round arches and the ledge over them.
  const spring = street + 1.26 * storey;
  const half = 0.41 * pitch;
  const top = street + 2 * storey - 0.5;
  const reach = Math.min(half, top - spring - 0.25);
  for (let k = 0; k <= bays; k++) {
    box(k * pitch, 0.32, pitch - 2 * half, 1.1, street, spring, stone);
    box(k * pitch, 0.34, pitch - 2 * half + 0.16, 1.2, spring - 0.22, spring, pale);
  }
  for (let k = 0; k < bays; k++) {
    const middle = (k + 0.5) * pitch;
    for (let i = 0; i < 12; i++) {
      const [a, b] = [i, i + 1].map((j) => {
        const t = Math.PI * (j / 12);
        return [middle - Math.cos(t) * half, spring + Math.sin(t) * reach];
      });
      quad([at(a[0], 0.85, a[1]), at(b[0], 0.85, b[1]), at(b[0], 0.85, top), at(a[0], 0.85, top)], stone, 0.95);
      quad([at(a[0], 0.05, a[1]), at(b[0], 0.05, b[1]), at(b[0], 0.85, b[1]), at(a[0], 0.85, a[1])], deep, 0.7);
    }
    for (const side of [-1, 1]) {
      const [a, b] = [middle + side * half, middle + (side * pitch) / 2];
      quad([at(a, 0.85, spring), at(b, 0.85, spring), at(b, 0.85, top), at(a, 0.85, top)], stone, 0.95);
    }
  }
  box(span / 2, 0.4, span + 0.8, 1.3, top, upper, pale);
  box(span / 2, 0.3, span + 1.2, 1.3, roof - 0.1, roof + 0.98, pale);
}

/**
 * What stands out from three skins of glass, over the plain curtain wall of
 * realFacade. 350 Mission: panes tip up and down by turns, so wedges show
 * between neighbours. 222 Second: each storey's glass laps the one below.
 * 680 Folsom: sunshade fins, to the northwest only. How far each stands out is
 * a guess, as is the width of a pane at 350 Mission.
 */
export function layeredFacade(
  { kind }: Character,
  { stone, pale }: ReturnType<typeof wallColors>,
  box: Box,
  paint: Paint,
  span: number,
  base: number,
  roof: number,
  street: number,
  storey: number,
  floors: number,
) {
  const { per } = rhythms[kind];
  const windows = Math.max(1, Math.round(span / 4.2)) * per;
  const pitch = span / windows;
  const [here, out] = [box.point(0, 0, 0), box.point(0, 1, 0)];
  if (kind === "finned") {
    // x runs east and y south.
    if (out[0] - here[0] > -0.3 || out[1] - here[1] > -0.3) return;
    for (let k = 0; k <= windows; k++)
      box(k * pitch, 0.42, 0.07, 0.78, base + storey, roof + 0.6, pale);
    return;
  }
  const lowest = kind === "tilted" ? 4 : 2;
  for (let floor = lowest; floor < floors; floor++) {
    const [lo, hi] = [street + floor * storey, street + (floor + 1) * storey];
    if (lo < base - 0.1 || hi > roof + 0.1) continue;
    if (kind === "shingle") {
      box(span / 2, 0.22, span + 0.4, 0.4, lo - 0.16, lo - 0.05, pale);
      box(span / 2, 0.12, span, 0.2, lo - 0.36, lo - 0.16, stone);
      continue;
    }
    const reach = 0.6, middle = (lo + hi) / 2;
    for (let k = 0; k <= windows; k++) {
      const u = k * pitch;
      const wedge = (z: number) => {
        for (const p of [box.point(u, 0.02, z), box.point(u, reach, z), box.point(u, reach / 2, middle)]) paint(p, pale, 0.85);
      };
      wedge(lo);
      wedge(hi);
      // Each pane's lower edge: out where it looks up, in where it looks down.
      if (k < windows) {
        const up = (k + floor) % 2 === 1;
        box(u + pitch / 2, up ? reach : 0.1, pitch, 0.09, lo - 0.05, lo + 0.05, pale);
      }
    }
  }
}
