import { isCut, LAYERS, outAt } from "./layersPlan";
import type { Front, Kit, Paint } from "./oldFronts";
import { levels, tarred } from "./oldPaint";

/**
 * 1090 Dr. Maya Angelou Lane, Building B at Mission Rock: WORKac, 2024. Known:
 * layers that shift sideways like contour lines; white precast that ripples
 * like a curtain, in deep shadow lines; planted terraces cut away from a curved
 * corner, each backed by glass fritted a rusty orange; shops at the street.
 * Guesses: which corner is the curved one, the ripple's width, and the heights
 * of the bands. The map's outline goes straight up, so the layers stand out
 * from it, by three metres at most.
 */
const white: Paint = { hex: 0xefece4, skin: "cast" };
const shade: Paint = { hex: 0xd6d2c8, skin: "cast" };
const rust: Paint = { hex: 0xb8562b, skin: "metal" };
const frame: Paint = { hex: 0xd9d6ce, skin: "metal" };
const paving: Paint = { hex: 0xb9b1a3, skin: "cast" };
const FLOORS = 9, LOW = 0.38, HIGH = 1.05, WAVE = 1.5, SWELL = 0.24;

type Run = { a: number; b: number; v: number; first: boolean; last: boolean; mid: number };

export function layers(kit: Kit) {
  const street = 5.4, each = (kit.top - street) / (FLOORS - 1);
  const h = levels(kit, [0, ...Array.from({ length: FLOORS }, (_, i) => street + i * each)]);
  const at = (floor: number) => h(floor ? street + (floor - 1) * each : 0);
  const rim = kit.deck + 0.9;
  const fronts = kit.fronts.map((f) => ({ f, side: Math.round(((f.bearing + 4) % 360) / 90) % 4 }));
  const next = (i: number, by: number) => fronts[(i + by + fronts.length) % fronts.length].side;
  /** The curved corner is where the square's front ends and the lane's begins. */
  const curve = (v: number) => (v > 1 ? Math.min(6.5, 3.1 * v) : 0);

  // A floor's face is `out` from the wall; the band at its foot follows
  // whichever floor stands further out, and so is a parapet round a terrace.
  const out = (side: number, share: number, floor: number) => outAt(LAYERS[side], share, Math.max(0, Math.min(FLOORS - 1, floor)));
  const edge = (side: number, share: number, level: number) => Math.max(out(side, share, level - 1), out(side, share, level));

  fronts.forEach(({ f, side }, i) => {
    const runs = (depth: (side: number, share: number) => number): Run[] => {
      let from = 0;
      const list = LAYERS[side].map(({ to }, k, all) => {
        const mid = (from + to) / 2, first = !k, last = k === all.length - 1, v = depth(side, mid);
        const before = depth(next(i, -1), 1), after = depth(next(i, 1), 0);
        const a = first ? (side === 1 && before === v && curve(v) ? curve(v) - v : -before) : from * f.span;
        const b = last ? (side === 2 && after === v && curve(v) ? f.span - curve(v) + v : f.span + after) : to * f.span;
        from = to;
        return { a, b, v, first, last, mid };
      });
      // Neighbours that stand equally far out are one.
      return list.reduce<Run[]>((all, run) => {
        const before = all[all.length - 1];
        if (before && before.v === run.v) Object.assign(before, { b: run.b, last: run.last });
        else all.push({ ...run });
        return all;
      }, []);
    };
    const returns = (list: Run[], lo: number, hi: number, more = 0) => list.forEach((run, k) => {
      for (const [beside, u, facing] of [[list[k - 1], run.a, -1], [list[k + 1], run.b, 1]] as const)
        if (beside && beside.v < run.v) f.side(u, beside.v, run.v + more, lo, hi, white, facing);
    });
    const bends = ({ last, b }: Run) => side === 2 && last && b < f.span;

    for (let floor = 0; floor < FLOORS; floor++) {
      const z = at(floor), top = at(floor + 1) - LOW;
      const list = runs((s, share) => out(s, share, floor));
      returns(list, floor ? z : -1.2, top);
      for (const run of list) {
        const { a, b, v, mid } = run, terrace = floor > 0 && out(side, mid, floor - 1) > v;
        glazing(f, a, b, terrace ? z : floor ? z + HIGH - 0.1 : 0, top, v, floor === 0, isCut(v));
        if (bends(run)) bend(f, run, curve(v), (p, q) => pane(f, p, q, floor ? z + HIGH - 0.1 : 0, top));
      }
    }
    for (let level = 1; level <= FLOORS; level++) {
      const z = at(level), roof = level === FLOORS, lo = z - LOW, hi = roof ? rim : z + HIGH;
      const list = runs((s, share) => (roof ? out(s, share, level - 1) : edge(s, share, level)));
      returns(list, lo, hi, 0.1);
      for (const run of list) {
        const { a, b, v, last } = run;
        ripple(f, a, b, v, lo, hi);
        const inner = v - 0.34;
        f.flat(a, b, inner, v + SWELL * 0.5, hi, white);
        f.quad([[a, inner, z], [b, inner, z], [b, inner, hi], [a, inner, hi]], shade, kit.heading([-f.n[0], -f.n[1]]), [[a, z], [b, z], [b, hi], [a, hi]]);
        // Soffit below, floor above; where a layer covers either, it is hidden.
        f.flat(a, b, -0.1, v + SWELL * 0.3, lo, shade, false);
        if (!roof) f.flat(Math.max(a, 0), last && !bends(run) ? Math.max(b, f.span) : b, -0.1, v, z - 0.02, paving);
        if (bends(run)) {
          bend(f, run, curve(v), (p, q) => {
            ripple(f, 0, 0, 0, lo, hi, [p, q]);
            for (const [height, paint, turn] of [[hi, white, 7], [lo, shade, 8], ...(roof ? [] : [[z - 0.02, paving, 7]])] as [number, Paint, number][])
              f.quad([[f.span, 0, height], [p[0], p[1], height], [q[0], q[1], height], [f.span, 0, height]], paint, turn, [[0, 0], p, q, [0, 0]]);
          });
          if (!roof) f.quad([[f.span, 0, z - 0.02], [b, 0, z - 0.02], [b, v, z - 0.02], [f.span, 0, z - 0.02]], paving, 7, [[0, 0], [1, 0], [1, 1], [0, 0]]);
          for (const [height, turn, paint] of [[lo, 8, shade], ...(roof ? [[hi, 7, white]] : [])] as [number, number, Paint][])
            f.quad([[f.span, 0, height], [b, 0, height], [b, v, height], [f.span, 0, height]], paint, turn, [[0, 0], [1, 0], [1, 1], [0, 0]]);
        }
      }
    }
    f.flat(0.35, f.span - 0.35, -0.35, 0.3, rim - 0.03, white);
    f.quad([[0.35, -0.35, kit.top], [f.span - 0.35, -0.35, kit.top], [f.span - 0.35, -0.35, rim], [0.35, -0.35, rim]], tarred, kit.heading([-f.n[0], -f.n[1]]), [[0, 2], [1, 2], [1, 3], [0, 3]]);
  });
}

/** Points round the curved corner, from this front to the next. */
function bend(f: Front, { b, v }: Run, r: number, draw: (p: [number, number], q: [number, number]) => void) {
  const steps = Math.max(4, Math.round((r * Math.PI) / 2 / WAVE)), spot = (k: number): [number, number] => {
    const t = (Math.PI / 2) * (k / steps);
    return [b + Math.sin(t) * r, v - r + Math.cos(t) * r];
  };
  for (let k = 0; k < steps; k++) draw(spot(k), spot(k + 1));
}

/** Precast that swells and falls back like the folds of a curtain. */
function ripple(f: Front, a: number, b: number, v: number, lo: number, hi: number, [p, q]: [number, number][] = [[a, v], [b, v]]) {
  const long = Math.hypot(q[0] - p[0], q[1] - p[1]), waves = Math.max(1, Math.round(long / WAVE)), n = [-(q[1] - p[1]) / long, (q[0] - p[0]) / long];
  const steps = waves * 4;
  const spot = (k: number): [number, number] => {
    // Full at the foot of the fold, slack at its ends.
    const t = k / steps, d = SWELL * Math.sin((Math.PI * (k % 4)) / 4) ** 1.4;
    return [p[0] + (q[0] - p[0]) * t + n[0] * d, p[1] + (q[1] - p[1]) * t + n[1] * d];
  };
  for (let k = 0; k < steps; k++) {
    const [x, y] = spot(k), [s, t] = spot(k + 1), dx = s - x, dy = t - y;
    const normal: [number, number] = [f.dir[0] * -dy + f.n[0] * dx, f.dir[1] * -dy + f.n[1] * dx];
    f.quad([[x, y, lo], [s, t, lo], [s, t, hi], [x, y, hi]], white, f.kit.heading(normal), [[k * 0.4, lo + 2], [k * 0.4 + 0.4, lo + 2], [k * 0.4 + 0.4, hi + 2], [k * 0.4, hi + 2]]);
  }
}

function glazing(f: Front, a: number, b: number, lo: number, hi: number, v: number, shop: boolean, cut: boolean) {
  const bay = shop ? 5.2 : cut ? 1.55 : 3.1, count = Math.max(1, Math.round((b - a) / bay)), w = (b - a) / count;
  for (let k = 0; k < count; k++) {
    const u = a + k * w;
    // Behind a terrace two panes in three are orange, the third a door.
    if (cut && k % 3 !== 1) f.rect(u, u + w, lo, hi, v, rust);
    else f.glaze({ u, w, lo, hi, back: v, sash: { cols: shop ? 3 : cut ? 1 : 2, rows: shop ? 2 : 1, shop } });
    if (cut) f.block(u - 0.03, u + 0.03, lo, hi, v, v + 0.12, frame);
    if (shop && k) f.block(u - 0.3, u + 0.3, -1.2, hi, v, v + 0.5, white);
  }
}

function pane(f: Front, p: [number, number], q: [number, number], lo: number, hi: number) {
  if (f.kit.bare) return;
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const seed = Math.floor(f.kit.random() * 256), hex = 1 + 32 + 1024 * seed;
  f.quad([[...p, lo], [...q, lo], [...q, hi], [...p, hi]], { hex, skin: "glass" },
    f.kit.heading([f.dir[0] * -dy + f.n[0] * dx, f.dir[1] * -dy + f.n[1] * dx]), [[0, 0], [1, 0], [1, 1], [0, 1]]);
}
