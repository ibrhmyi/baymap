import type { Kind } from "./character";

/** Where one edge of an outline lies along the wall it is part of. */
export type Stretch = {
  /** Metres of that wall before this edge, and its whole length. */
  from: number;
  total: number;
  /** A corner or a narrow return: stone, with no room for a window. */
  solid: boolean;
};

/** An edge too short for a window of its own. */
const SHORT = 2.4;
/** The most two edges of one curved wall turn from each other. */
const GENTLE = (50 * Math.PI) / 180;
/** The longest a rounded corner between two walls gets before it is a wall. */
const CORNER = 7;

/** Kinds that set out their windows edge by edge, short ones too. */
const apart = new Set<Kind>(["serrated", "hoods", "bowed", "commons", "tilted", "shingle", "finned"]);
export const joins = (kind: Kind) => !apart.has(kind);

/** The same for an outline with corners cut out of it; nothing for the edges inside a cut. */
export function remains(whole: number[][], cut: number[][]): (Stretch | undefined)[] {
  const stretches = curves(whole);
  return cut.slice(1).map((end, i) => {
    for (const [k, stretch] of stretches.entries()) {
      const [[x, y], [far, up]] = [whole[k], whole[k + 1]], length = Math.hypot(far - x, up - y);
      const along = ([u, v]: number[]) => ((u - x) * (far - x) + (v - y) * (up - y)) / length;
      const off = ([u, v]: number[]) => Math.abs((v - y) * (far - x) - (u - x) * (up - y)) / length;
      const [a, b] = [along(cut[i]), along(end)];
      if (b > a && a > -0.05 && b < length + 0.05 && off(cut[i]) < 0.05 && off(end) < 0.05)
        return { ...stretch, from: stretch.from + Math.max(0, a) };
    }
  });
}

/**
 * A curved wall is surveyed as a run of short edges. Runs that turn gently
 * are put back together here, so that windows can be set out along the whole
 * curve. A short run that only turns the corner between two straight walls
 * stays solid. `ring` is closed and in metres.
 */
export function curves(ring: ArrayLike<number>[]): Stretch[] {
  const n = ring.length - 1;
  const edges = Array.from({ length: n }, (_, i) => {
    const dx = ring[i + 1][0] - ring[i][0], dy = ring[i + 1][1] - ring[i][1];
    return { length: Math.hypot(dx, dy), heading: Math.atan2(dy, dx) };
  });
  /** How far the outline turns between an edge and the next. */
  const turn = (i: number) => {
    const by = edges[(i + 1) % n].heading - edges[i % n].heading;
    return Math.atan2(Math.sin(by), Math.cos(by));
  };
  const short = (i: number) => edges[i % n].length < SHORT;
  const joined = edges.map((_, i) => short(i) && short(i + 1) && Math.abs(turn(i)) < GENTLE);
  // Start after a break, so that no run is cut in two where the ring closes.
  const start = Math.max(0, joined.indexOf(false) + 1);
  const out: Stretch[] = [];
  for (let k = 0; k < n; ) {
    const first = start + k;
    let last = first, total = edges[first % n].length, turned = 0;
    while (joined[last % n] && last - first < n - 1) {
      turned += turn(last++);
      total += edges[last % n].length;
    }
    let solid = total < SHORT;
    if (!solid && short(first) && total < CORNER) {
      const [before, after] = [turn(first + n - 1), turn(last)];
      const flows = [
        !short(first + n - 1) && Math.abs(before) < GENTLE,
        !short(last + 1) && Math.abs(after) < GENTLE,
      ];
      turned += (flows[0] ? before : 0) + (flows[1] ? after : 0);
      solid = (flows[0] || flows[1]) && Math.abs(turned) > GENTLE;
    }
    for (let i = first, from = 0; i <= last; i++) {
      out[i % n] = { from, total, solid };
      from += edges[i % n].length;
    }
    k += last - first + 1;
  }
  return out;
}

/** The city view's walls: seven numbers to a vertex, six vertices to an edge. */
export type Walls = { grid: Float32Array; meta: Float32Array; metres: number };

/**
 * Counts the bays along the whole of a curved wall instead of along each of
 * the short edges it was surveyed in. No bays at all marks a solid corner,
 * and a fraction of one a curve: it tells this curve from the others.
 */
export function joinCurves({ grid, meta, metres }: Walls, start: number, end: number): boolean {
  const point = (v: number) => [grid[7 * v] * metres, grid[7 * v + 1] * metres];
  const same = (a: number, b: number) => grid[7 * a] === grid[7 * b] && grid[7 * a + 1] === grid[7 * b + 1];
  let changed = false;
  for (let v = start; v < end; ) {
    const first = v;
    const ring = [point(v)];
    do ring.push(point(v + 1)); while ((v += 6) < end && same(v, v - 5) && !same(v, first));
    if (!same(v - 5, first)) continue;
    curves(ring).forEach(({ from, total, solid }, i) => {
      const bays = Math.max(1, Math.round(total / 4.2));
      const [x, y] = ring[i], [bx, by] = ring[i + 1];
      const span = Math.hypot(bx - x, by - y);
      // Which corners of the quad are at its far end: see addWalls.
      [0, 1, 1, 1, 0, 0].forEach((far, k) => {
        const at = first + 6 * i + k;
        const nextG = ((from + far * span) * bays) / total;
        const nextM = solid ? 0 : total > span + 0.01 ? bays + 0.1 + 0.8 * ((total * 37.7) % 1) : bays;
        if (Math.abs(grid[7 * at + 3] - nextG) > 1e-5) {
          grid[7 * at + 3] = nextG;
          changed = true;
        }
        if (Math.abs(meta[2 * at + 1] - nextM) > 1e-5) {
          meta[2 * at + 1] = nextM;
          changed = true;
        }
      });
    });
  }
  return changed;
}
