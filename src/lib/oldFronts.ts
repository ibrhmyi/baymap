import type { MercatorCoordinate } from "maplibre-gl";
import type { Point, Site } from "./catalog";
import { facadeGrid, ROOF_CAP_M } from "./colors";
import { designs } from "./oldDesigns";
import { roofParts } from "./roofs";
import { inFrame, sunFragment, sunVertex, type SunMesh, type Sunlight } from "./sun";

/**
 * San Francisco's old commercial fronts, built in the round: brick piers,
 * belt courses, cornices, steel sash, fire escapes. fronts.ts paints a wall
 * from afar; from zoom 16 these solids stand in front of it, for the buildings
 * whose fronts are known (oldDesigns.ts). A front is measured in metres along
 * the wall from its left end as seen from the street (u), out from the
 * surveyed outline (v) and up from the ground (z).
 */
export type Skin = "glass" | "brick" | "carved" | "stone" | "metal" | "cast";
export type Paint = { hex: number; skin: Skin };
const skins: Skin[] = ["glass", "brick", "carved", "stone", "metal", "cast"];
const LEVEL = 7, UNDER = 8;

/** Panes across and up; `group` puts a heavier bar at every so many panes. */
export type Sash = {
  cols: number; rows: number; group?: number; white?: boolean; shop?: boolean;
  /** Which room lies behind, 0 to 255: the same for panes that share one. */
  seed?: number;
};
export type Hole = {
  u: number; w: number; lo: number; hi: number;
  /** Where the glass or the door stands. */
  back?: number;
  /** Height of a segmental or round arch, inside `hi`. */
  arch?: number;
  /** How pointed that arch is, from round (0) to straight-sided (1). */
  point?: number;
  sash?: Sash;
  /** A door, a grille or a panel in place of glass. */
  fill?: Paint;
};

const steps = 10;

export class Front {
  constructor(
    readonly kit: Kit, readonly a: Point, readonly dir: Point, readonly n: Point,
    readonly span: number, readonly left: number, readonly right: number,
  ) {}
  /** Which way it looks, in degrees from north. */
  get bearing() { return ((Math.atan2(this.n[0], -this.n[1]) * 180) / Math.PI + 360) % 360; }
  faces(bearing: number, within = 30) {
    return Math.abs(((this.bearing - bearing + 540) % 360) - 180) < within;
  }
  at(u: number, v: number, z: number): [number, number, number] {
    return [this.a[0] + u * this.dir[0] + v * this.n[0], this.a[1] + u * this.dir[1] + v * this.n[1], z];
  }
  /** The same wall from one point of it to another, or on past its ends. */
  part(from: number, to: number) {
    const [x, y] = this.at(from, 0, 0);
    return new Front(this.kit, [x, y], this.dir, this.n, to - from, this.left, this.right);
  }
  /** A narrow front of its own between two points of the plan: one side of a bow. */
  facet(from: Point, to: Point) {
    const [x0, y0] = this.at(...from, 0), [x1, y1] = this.at(...to, 0), long = Math.hypot(x1 - x0, y1 - y0);
    const dir: Point = [(x1 - x0) / long, (y1 - y0) / long];
    return new Front(this.kit, [x0, y0], dir, [-dir[1], dir[0]], long, 0, 0);
  }
  /** How far out this front turns each corner; past that, a course stops square. */
  stop: Point = [Infinity, Infinity];
  /** Where the plane v metres out meets the ones next to it. */
  ends(v: number): Point {
    return [-Math.min(v, this.stop[0]) * this.left, this.span + Math.min(v, this.stop[1]) * this.right];
  }
  /** Close the ends of a wall that stands further out than its neighbour. */
  close(v: number, lo: number, hi: number, paint: Paint) {
    const [a, b] = this.ends(v);
    for (const [k, u, corner, facing] of [[0, a, 0, -1], [1, b, this.span, 1]] as const) {
      if (this.stop[k] === Infinity) continue;
      this.side(u, 0, v, lo, hi, paint, facing);
      this.quad([[u, 0, lo], [corner, 0, lo], [corner, 0, hi], [u, 0, hi]], paint,
        this.kit.heading([-this.n[0], -this.n[1]]), [[0, lo], [1, lo], [1, hi], [0, hi]]);
      this.quad([[u, 0, hi], [corner, 0, hi], [corner, v, hi], [u, v, hi]], paint, LEVEL, [[0, 0], [1, 0], [1, v], [0, v]]);
    }
  }
  private get turn() { return this.kit.heading(this.n); }

  quad(points: [number, number, number][], paint: Paint, turn: number, uv: Point[]) {
    for (const i of [0, 1, 2, 2, 3, 0]) this.kit.vertex(this.at(...points[i]), uv[i], paint, turn);
  }
  /** A convex piece of wall, facing the street. */
  face(points: Point[], v: number, paint: Paint) {
    for (let i = 2; i < points.length; i++)
      for (const [u, z] of [points[0], points[i - 1], points[i]])
        this.kit.vertex(this.at(u, v, z), [u, z], paint, this.turn);
  }
  rect(u0: number, u1: number, lo: number, hi: number, v: number, paint: Paint) {
    if (u1 - u0 > 0.01 && hi - lo > 0.01) this.face([[u0, lo], [u1, lo], [u1, hi], [u0, hi]], v, paint);
  }
  /** A moulded frieze, its pattern fitted to the height and the length. */
  carved(u0: number, u1: number, lo: number, hi: number, v: number, hex: number, tile = hi - lo) {
    const across = Math.max(1, Math.round((u1 - u0) / tile)), up = Math.max(1, Math.round((hi - lo) / tile));
    this.quad([[u0, v, lo], [u1, v, lo], [u1, v, hi], [u0, v, hi]], { hex, skin: "carved" }, this.turn, [[0, 0], [across, 0], [across, up], [0, up]]);
  }
  /** A parapet that steps and peaks along `profile`. */
  gable(profile: Point[], lo: number, v: number, thick: number, paint: Paint, coping: Paint) {
    const back = v - thick, over = 0.06, tall = 0.13;
    for (let i = 1; i < profile.length; i++) {
      const [a, b] = [profile[i - 1], profile[i]];
      if (b[0] - a[0] < 0.01) {
        this.side(a[0], back, v, Math.min(a[1], b[1]), Math.max(a[1], b[1]) + tall, coping, b[1] > a[1] ? -1 : 1);
        continue;
      }
      this.face([[a[0], lo], [b[0], lo], b, a], v, paint);
      this.quad([[a[0], back, lo], [b[0], back, lo], [b[0], back, b[1]], [a[0], back, a[1]]], paint,
        this.kit.heading([-this.n[0], -this.n[1]]), [[a[0], lo], [b[0], lo], b, a]);
      this.bar(a[0], a[1], b[0], b[1], tall, back - over, v + over, coping);
    }
    const [first, last] = [profile[0], profile[profile.length - 1]];
    this.side(first[0], back, v, lo, first[1] + tall, paint, -1);
    this.side(last[0], back, v, lo, last[1] + tall, paint, 1);
  }
  /** An end or a jamb: across the wall, facing right (1) or left (-1). */
  side(u: number, v0: number, v1: number, lo: number, hi: number, paint: Paint, facing: 1 | -1) {
    this.quad([[u, v0, lo], [u, v1, lo], [u, v1, hi], [u, v0, hi]], paint,
      this.kit.heading([this.dir[0] * facing, this.dir[1] * facing]), [[v0, lo], [v1, lo], [v1, hi], [v0, hi]]);
  }
  flat(u0: number, u1: number, v0: number, v1: number, z: number, paint: Paint, up = true, mitred = false) {
    const [a, b] = mitred ? this.ends(v0) : [u0, u1], [c, d] = mitred ? this.ends(v1) : [u0, u1];
    this.quad([[a, v0, z], [b, v0, z], [d, v1, z], [c, v1, z]], paint, up ? LEVEL : UNDER, [[a, v0], [b, v0], [d, v1], [c, v1]]);
  }
  block(u0: number, u1: number, lo: number, hi: number, v0: number, v1: number, paint: Paint, lid = paint) {
    this.rect(u0, u1, lo, hi, v1, paint);
    this.side(u0, v0, v1, lo, hi, paint, -1);
    this.side(u1, v0, v1, lo, hi, paint, 1);
    this.flat(u0, u1, v0, v1, hi, lid);
    this.flat(u0, u1, v0, v1, lo, paint, false);
  }
  /** A course the whole length of the front, turning the corner with its neighbours. */
  band(lo: number, hi: number, v0: number, v1: number, paint: Paint) {
    const [a, b] = this.ends(v1);
    this.rect(a, b, lo, hi, v1, paint);
    this.flat(0, 0, v0, v1, hi, paint, true, true);
    this.flat(0, 0, v0, v1, lo, paint, false, true);
    if (v1 > this.stop[0]) this.side(a, v0, v1, lo, hi, paint, -1);
    if (v1 > this.stop[1]) this.side(b, v0, v1, lo, hi, paint, 1);
  }
  /** The top of a wall seen from its roof: the back of the parapet and its coping. */
  parapet(v: number, lo: number, hi: number, thick: number, paint: Paint, coping: Paint) {
    const [a, b] = this.ends(v - thick);
    this.quad([[a, v - thick, lo], [b, v - thick, lo], [b, v - thick, hi], [a, v - thick, hi]], paint,
      this.kit.heading([-this.n[0], -this.n[1]]), [[a, lo], [b, lo], [b, hi], [a, hi]]);
    this.band(hi, hi + 0.13, v - thick - 0.06, v + 0.06, coping);
    const [c, d] = this.ends(v - thick - 0.06);
    this.quad([[c, v - thick - 0.06, hi], [d, v - thick - 0.06, hi], [d, v - thick - 0.06, hi + 0.13], [c, v - thick - 0.06, hi + 0.13]],
      coping, this.kit.heading([-this.n[0], -this.n[1]]), [[c, 0], [d, 0], [d, 0.13], [c, 0.13]]);
  }
  /** A strip of wall between two heights, with its openings cut and glazed. */
  wall(lo: number, hi: number, v: number, paint: Paint, holes: Hole[] = [], from?: number, to?: number) {
    const [a, b] = this.ends(v);
    let x = from ?? a;
    for (const hole of [...holes].sort((p, q) => p.u - q.u)) {
      const { u, w, lo: sill, hi: head, arch = 0, back = 0.12 } = hole;
      this.rect(x, u, lo, hi, v, paint);
      this.rect(u, u + w, lo, sill, v, paint);
      x = u + w;
      const curve = this.curve(hole);
      if (!arch) this.rect(u, x, head, hi, v, paint);
      else for (let i = 0; i < steps; i++)
        this.face([curve[i], curve[i + 1], [curve[i + 1][0], hi], [curve[i][0], hi]], v, paint);
      const spring = head - arch;
      this.side(u, back, v, sill, spring, paint, 1);
      this.side(x, back, v, sill, spring, paint, -1);
      this.flat(u, x, back, v, sill, paint);
      for (let i = 0; i < curve.length - 1; i++) {
        const [p, q] = [curve[i], curve[i + 1]];
        this.quad([[p[0], back, p[1]], [q[0], back, q[1]], [q[0], v, q[1]], [p[0], v, p[1]]], paint, UNDER, [[p[0], 0], [q[0], 0], [q[0], v], [p[0], v]]);
      }
      this.pane(hole, curve);
    }
    this.rect(x, to ?? b, lo, hi, v, paint);
  }
  private curve({ u, w, hi, arch = 0, point }: Hole): Point[] {
    if (!arch) return [[u, hi], [u + w, hi]];
    if (point) return Array.from({ length: steps + 1 }, (_, i) => {
      const t = -Math.cos((Math.PI * i) / steps), side = Math.abs(t);
      return [u + ((t + 1) * w) / 2, hi - arch + arch * ((1 - point) * Math.sqrt(1 - t * t) + point * (1 - side))];
    });
    // The circle through both springing points and the crown.
    const radius = (w * w / 4 + arch * arch) / (2 * arch), half = Math.asin(Math.min(1, w / 2 / radius));
    const reach = arch > w / 2 - 0.01 ? Math.PI / 2 : half;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = -reach + (2 * reach * i) / steps;
      return [u + w / 2 + Math.sin(t) * radius, hi - radius + Math.cos(t) * radius];
    });
  }
  /** Glass, or whatever else fills an opening. */
  glaze(hole: Hole) { this.pane(hole, this.curve(hole)); }
  private pane({ u, w, lo, hi, back = 0.12, sash, fill }: Hole, curve: Point[]) {
    if (fill) {
      for (let i = 1; i < curve.length; i++)
        this.face([[curve[i - 1][0], lo], [curve[i][0], lo], curve[i], curve[i - 1]], back, fill);
      return;
    }
    // An opened office has rooms behind its walls, and glass of its own.
    if (this.kit.bare || !sash) return;
    const { cols, rows, group = 0, white, shop, seed = Math.floor(this.kit.random() * 256) } = sash;
    const hex = rows + 32 * cols + 1024 * seed + 262144 * group + (white ? 2097152 : 0) + (shop ? 4194304 : 0);
    const uv = ([x, z]: Point): Point => [((x - u) / w) * cols, ((z - lo) / (hi - lo)) * rows];
    for (let i = 1; i < curve.length; i++) {
      const piece: Point[] = [[curve[i - 1][0], lo], [curve[i][0], lo], curve[i], curve[i - 1]];
      this.quad(piece.map(([x, z]) => [x, back, z]), { hex, skin: "glass" }, this.turn, piece.map(uv));
    }
  }
  /** A bar from one point of the wall to another: a brace, a stair, a peak. */
  bar(u0: number, z0: number, u1: number, z1: number, tall: number, v0: number, v1: number, paint: Paint) {
    this.face([[u0, z0], [u1, z1], [u1, z1 + tall], [u0, z0 + tall]], v1, paint);
    this.quad([[u0, v0, z0 + tall], [u1, v0, z1 + tall], [u1, v1, z1 + tall], [u0, v1, z0 + tall]], paint, LEVEL, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    this.quad([[u0, v0, z0], [u1, v0, z1], [u1, v1, z1], [u0, v1, z0]], paint, UNDER, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  }
  /** A canvas awning on a frame. */
  awning(u0: number, u1: number, head: number, foot: number, v: number, reach: number, paint: Paint) {
    this.quad([[u0, v + reach, foot], [u1, v + reach, foot], [u1, v, head], [u0, v, head]], paint, LEVEL, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]]);
    this.rect(u0, u1, foot - 0.26, foot, v + reach, paint);
    for (const [u, facing] of [[u0, -1], [u1, 1]] as [number, 1 | -1][])
      this.quad([[u, v, head], [u, v, foot], [u, v + reach, foot], [u, v, head]], paint,
        this.kit.heading([this.dir[0] * facing, this.dir[1] * facing]), [[0, 1], [0, 0], [1, 0], [0, 1]]);
  }
  /** Iron balconies at the given heights, joined by stairs, and the drop ladder. */
  fireEscape(u: number, w: number, levels: number[], v: number, iron: Paint) {
    const deep = 1.05, out = v + deep;
    levels.forEach((z, i) => {
      this.block(u, u + w, z - 0.07, z, v, out, iron);
      for (const rail of [0.52, 1.0]) {
        this.block(u, u + w, z + rail, z + rail + 0.05, out - 0.05, out, iron);
        for (const end of [u, u + w - 0.05]) this.block(end, end + 0.05, z + rail, z + rail + 0.05, v, out, iron);
      }
      const posts = Math.round(w / 0.42);
      for (let k = 0; k <= posts; k++)
        this.block(u + (k / posts) * (w - 0.035), u + (k / posts) * (w - 0.035) + 0.035, z, z + 1, out - 0.045, out - 0.01, iron);
      if (i === levels.length - 1) return;
      const up = levels[i + 1], flip = i % 2;
      const [from, to] = flip ? [u + w - 0.5, u + 0.6] : [u + 0.5, u + w - 0.6];
      for (const at of [v + 0.32, v + 0.8]) this.bar(from, z, to, up, 0.16, at, at + 0.05, iron);
      const treads = 9;
      for (let k = 1; k < treads; k++) {
        const x = from + ((to - from) * k) / treads, h = z + ((up - z) * k) / treads;
        this.block(x - 0.11, x + 0.11, h + 0.08, h + 0.11, v + 0.34, v + 0.8, iron);
      }
    });
    for (const x of [u + w * 0.5, u + w * 0.5 + 0.42]) this.block(x, x + 0.05, levels[0] - 2.4, levels[0] + 1, out - 0.05, out, iron);
    for (let k = 1; k < 6; k++) this.block(u + w * 0.5, u + w * 0.5 + 0.45, levels[0] - 2.4 + k * 0.42, levels[0] - 2.36 + k * 0.42, out - 0.045, out - 0.01, iron);
  }
}

export class Kit {
  readonly out: number[] = [];
  readonly fronts: Front[];
  readonly deck: number;
  private seed = 1;
  constructor(
    readonly outline: Point[], readonly top: number,
    /** Storeys, and how high each is. */
    readonly floors: number,
    /** Opened: no brand cap, and rooms behind the windows. */
    readonly bare: boolean,
  ) {
    this.deck = bare ? top + 0.06 : top + ROOF_CAP_M;
    this.fronts = this.trace(outline);
  }
  /** Stop courses square, v metres out, where a front meets one not in `fronts`. */
  square(fronts: Front[], v: number) {
    fronts.forEach((front) => {
      const i = this.fronts.indexOf(front), n = this.fronts.length;
      const meets = (other: Front) => (fronts.includes(other) ? Infinity : v);
      front.stop = [meets(this.fronts[(i + n - 1) % n]), meets(this.fronts[(i + 1) % n])];
    });
  }
  get storey() { return this.top / this.floors; }
  random() { return (this.seed = (this.seed * 7919 + 4871) % 9973) / 9973; }
  heading([x, y]: Point) { return (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI); }
  vertex(p: [number, number, number], uv: Point, { hex, skin }: Paint, turn: number) {
    this.out.push(...p, ...uv, hex, skins.indexOf(skin), turn);
  }
  /** A block that may narrow upward, on a front's axes but anywhere on the plan. */
  solid(front: Front, [u0, u1]: Point, [v0, v1]: Point, lo: number, hi: number, paint: Paint, lid = paint, inset = 0) {
    const low: Point[] = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]];
    const high: Point[] = [[u0 + inset, v1 - inset], [u1 - inset, v1 - inset], [u1 - inset, v0 + inset], [u0 + inset, v0 + inset]];
    const normals: Point[] = [front.n, front.dir, [-front.n[0], -front.n[1]], [-front.dir[0], -front.dir[1]]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, long = Math.hypot(low[j][0] - low[i][0], low[j][1] - low[i][1]);
      front.quad([[...low[i], lo], [...low[j], lo], [...high[j], hi], [...high[i], hi]], paint, this.heading(normals[i]), [[0, lo], [long, lo], [long - inset, hi], [inset, hi]]);
    }
    front.quad(high.map(([u, v]) => [u, v, hi]), lid, LEVEL, high);
  }
  /** The straight walls of an outline whose corners the survey rounded off. */
  private trace(ring: Point[]) {
    const open = ring.slice(0, -1);
    const area = ring.slice(1).reduce((n, b, i) => n + ring[i][0] * b[1] - b[0] * ring[i][1], 0);
    // Seen from the street, left to right. The map's y runs south.
    if (area > 0) open.reverse();
    let edges = open.map((a, i) => ({ a, b: open[(i + 1) % open.length] }))
      .filter(({ a, b }) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.7);
    // Survey points along one straight wall are one wall.
    const line = ({ a, b }: { a: Point; b: Point }) => {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[0] - a[0]) / long, (b[1] - a[1]) / long, long];
    };
    for (let i = 0; i < edges.length && edges.length > 3;) {
      const next = edges[(i + 1) % edges.length], p = line(edges[i]), q = line(next);
      const off = Math.abs((next.a[0] - edges[i].b[0]) * p[1] - (next.a[1] - edges[i].b[1]) * p[0]);
      if (p[0] * q[0] + p[1] * q[1] > 0.995 && off < 0.3) {
        edges[i] = { a: edges[i].a, b: next.b };
        edges = edges.filter((edge) => edge !== next);
      } else i++;
    }
    // Where a wall steps in or out a little and runs on, square the step off
    // outside the survey's rounded one, so nothing of the old wall shows.
    edges = edges.map(({ a, b }) => ({ a, b }));
    edges = edges.flatMap((edge, i) => {
      const next = edges[(i + 1) % edges.length], p = line(edge), q = line(next);
      const [x, y] = [next.a[0] - edge.b[0], next.a[1] - edge.b[1]];
      const bend = Math.abs(p[0] * q[1] - p[1] * q[0]), gap = Math.hypot(x, y);
      if (p[0] * q[0] + p[1] * q[1] < 0.7 || gap < (bend < 0.25 ? 0.3 : 1.2)) return [edge];
      const on = x * p[0] + y * p[1], out = -x * p[1] + y * p[0];
      if (Math.abs(out) < 0.3) return [edge];
      const step: Point = out > 0
        ? [edge.b[0] - out * p[1], edge.b[1] + out * p[0]]
        : [edge.b[0] + on * p[0], edge.b[1] + on * p[1]];
      if (out < 0) edge.b = step;
      else next.a = step;
      return [edge, { a: edge.b, b: next.a }];
    });
    const corners = edges.map((edge, i) => {
      const next = edges[(i + 1) % edges.length], p = line(edge), q = line(next);
      const cross = p[0] * q[1] - p[1] * q[0];
      if (Math.abs(cross) < 0.25) {
        // Meet halfway across a rounded bend.
        const mid: Point = [(edge.b[0] + next.a[0]) / 2, (edge.b[1] + next.a[1]) / 2];
        return Math.hypot(next.a[0] - edge.b[0], next.a[1] - edge.b[1]) < 0.8 ? [mid, mid] : [edge.b, next.a];
      }
      const t = ((next.a[0] - edge.a[0]) * q[1] - (next.a[1] - edge.a[1]) * q[0]) / cross;
      const meet: Point = [edge.a[0] + p[0] * t, edge.a[1] + p[1] * t];
      return [meet, meet];
    });
    const walls = edges.map((_, i) => {
      const a = corners[(i + edges.length - 1) % edges.length][1], b = corners[i][0];
      const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const dir: Point = [(b[0] - a[0]) / span, (b[1] - a[1]) / span];
      return { a, span, dir, n: [-dir[1], dir[0]] as Point };
    });
    return walls.map(({ a, span, dir, n }, i) => {
      const spread = (other: { n: Point }) => {
        const side = other.n[0] * dir[0] + other.n[1] * dir[1], same = other.n[0] * n[0] + other.n[1] * n[1];
        return Math.max(-2, Math.min(2, side / (1 + same)));
      };
      return new Front(this, a, dir, n, span, -spread(walls[(i + walls.length - 1) % walls.length]), spread(walls[(i + 1) % walls.length]));
    });
  }
}

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec2 grid;
layout(location=2) in vec3 material; // colour or sash, skin, which way it faces
layout(location=4) in float lift;
${sunVertex}
uniform mat4 projection;
uniform float unit;
uniform vec3 eye;
out vec3 toEye;
out vec2 uv;
flat out vec3 style;
flat out vec3 normal;
void main() {
  float turn = material.z;
  normal = turn > 7.5 ? vec3(0.,0.,-1.) : turn > 6.5 ? vec3(0.,0.,1.) : vec3(cos(turn),sin(turn),0.);
  vec3 pos = vec3(position.xy, position.z + lift);
  // Look a wall's shadow up a little off its own face, or it speckles itself.
  ray = projectSun(pos+.4*normal);
  gl_Position = projection*vec4(pos*unit,1.);
  gl_Position.z -= .000045*gl_Position.w;
  toEye = eye-pos;
  uv = grid;
  style = material;
}`;

// The same light, stone and glass as fronts.ts, on real relief.
const fragment = `#version 300 es
precision highp float;
${sunFragment}
in vec3 toEye;
in vec2 uv;
flat in vec3 style;
flat in vec3 normal;
uniform float shown;
uniform float daylight;
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(p.xyx*vec3(.1031,.103,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float covered(float x, float a, float b, float w) {
  float hi = x+.5*w, lo = x-.5*w;
  return clamp((floor(hi)*(b-a)+clamp(fract(hi),a,b)-floor(lo)*(b-a)-clamp(fract(lo),a,b))/w,0.,1.);
}
float line(float x, float width, float w) { return covered(x+width*.5,0.,width,w); }

// Moulded terracotta: stepped frets and a boss, in blocks of a metre.
float relief(vec2 p) {
  vec2 q = abs(fract(p)-.5);
  vec2 s = floor(q*9.)/9.;
  float fret = step(.5,fract((s.x+s.y)*3.4));
  float frame = step(.43,max(q.x,q.y));
  float boss = 1.-smoothstep(.1,.17,length(q));
  return max(fret*.8,max(frame,boss));
}

vec3 glazing(vec3 light, float shadow) {
  int code = int(style.x+.5);
  vec2 panes = vec2(float((code>>5)&31),float(code&31));
  float seed = float((code>>10)&255);
  int group = (code>>18)&7;
  bool white = (code&2097152) != 0, shop = (code&4194304) != 0;
  vec3 view = normalize(toEye);
  float facing = max(dot(normal,view),.1);
  vec2 along = vec2(normal.y,-normal.x);
  vec2 p = uv/panes, w = fwidth(uv);
  vec2 slide = -vec2(dot(view.xy,along),view.z)/facing;
  float own = hash(vec2(seed,3.));
  // The sky, and the block across the street.
  vec3 mirror = reflect(-view,normal);
  mirror.xy += (hash(floor(uv)+seed)-.5)*.035;
  float azimuth = atan(mirror.y,mirror.x)*5.;
  float roofs = .16+.34*hash(vec2(floor(azimuth),floor(seed/64.)));
  float block = smoothstep(roofs-.05,roofs+.05,.5+.42*mirror.z);
  float west = pow(max(0.,dot(normalize(mirror.xy+1e-4),vec2(-.786,.618))),6.);
  vec3 heaven = mix(vec3(.34,.36,.41),vec3(.13,.16,.22),smoothstep(.0,.8,mirror.z+.2));
  heaven += vec3(.62,.36,.16)*west*(1.-smoothstep(.05,.7,abs(mirror.z)));
  vec3 image = mix(vec3(.035,.04,.05),heaven,block*smoothstep(-.35,.5,mirror.z+.1));
  float fresnel = .16+.84*pow(1.-facing,4.);
  vec3 glass = vec3(.19,.24,.28)*.17+image*(.22+.7*fresnel);
  glass *= 1.-.3*shadow;
  // At dusk a third of the rooms are still lit; most have a blind half down.
  float on = shop ? .85 : step(.7,own);
  vec3 warm = mix(vec3(1.,.76,.50),vec3(.84,.91,1.),step(.8,fract(own*7.)));
  float deep = clamp(p.y+.22*slide.y,0.,1.);
  vec3 room = warm*(.3+.6*smoothstep(.1,.95,deep));
  room *= 1.-.5*step(p.y,.2+.12*hash(vec2(floor(p.x*5.+slide.x*.4),seed)));
  float blind = 1.-.55*step(.6,fract(own*13.))*fract(own*29.);
  vec3 behind = mix(warm*.035,room*.86,on);
  if (!shop) behind = mix(mix(vec3(.24,.23,.21),vec3(.5,.42,.33),on)*(light*.8+.06),behind,1.-smoothstep(blind-.015,blind+.015,p.y));
  glass += behind*(1.-.55*fresnel);
  glass *= 1.-.4*smoothstep(.86,1.,p.y)*(1.-on);
  vec3 metal = white ? vec3(.62,.60,.55)*(light+.05) : vec3(.05,.052,.055)*(light*2.+.3);
  float bars = max(line(uv.x,white ? .09 : .075,w.x),line(uv.y,white ? .09 : .075,w.y));
  vec2 rim = min(uv,panes-uv);
  bars = max(bars,1.-smoothstep(.13-.5*min(w.x,.2),.13+.5*w.x,min(rim.x,rim.y)));
  if (group > 0) bars = max(bars,line(uv.x/float(group),.2/float(group),w.x/float(group)));
  return mix(glass,metal,clamp(bars,0.,1.)*.94);
}

void main() {
  // Dissolve into the painted wall behind on the way out.
  if (shown < 1. && hash(floor(gl_FragCoord.xy)) > shown) discard;
  bool wall = abs(normal.z) < .5;
  int skin = int(style.y+.5);
  float sunRaw = wall ? max(0.,dot(normal.xy,vec2(-.786,.618))) : normal.z > 0. ? .5 : 0.;
  float shadow = (sunRaw > 0. || skin == 0) ? shade() : 0.;
  float sun = sunRaw*(1.-shadow);
  vec3 light = vec3(.235,.275,.35)*(normal.z < -.5 ? .5 : normal.z > .5 ? 1.1 : .86)+vec3(.77,.66,.53)*sun;
  // Smooth folds in the shade still part: more sky reaches one side than the other.
  if (skin == 5 && wall) light += vec3(.07,.08,.10)*dot(normal.xy,vec2(.71,-.71));
  vec3 rgb;
  if (skin == 0) rgb = glazing(light,shadow);
  else {
    int code = int(style.x+.5);
    vec3 body = vec3(float(code>>16),float((code>>8)&255),float(code&255))/255.;
    body *= body;
    vec2 w = max(fwidth(uv),.0005);
    if (skin != 4) {
      float grain = noise(uv*vec2(.23,.11))*.6+noise(uv*1.7)*.4;
      body *= .86+.28*grain;
      if (wall) body *= 1.-.15*smoothstep(.45,.9,noise(vec2(uv.x*2.3,uv.y*.16)));
    }
    if (skin == 1 && wall) {
      vec2 brick = uv/vec2(.32,.115);
      brick.x += .5*mod(floor(brick.y),2.);
      vec2 bw = w/vec2(.32,.115);
      float fine = 1.-smoothstep(.3,1.1,max(bw.x,bw.y));
      float mortar = max(line(brick.x,.07,bw.x),line(brick.y,.16,bw.y));
      body *= 1.+fine*(.40*hash(floor(brick))-.20);
      body = mix(body,vec3(.27,.24,.21),mortar*fine*.45);
    }
    if (skin == 2) {
      // Light it from above and from the sun's side.
      float fine = 1.-smoothstep(.1,.45,max(w.x,w.y));
      float e = max(.03,.5*max(w.x,w.y));
      float up = relief(uv)-relief(uv+vec2(0.,e)), over = relief(uv)-relief(uv+vec2(e,0.));
      body *= mix(.8,.66+.34*relief(uv)+.5*up+.16*over,fine);
    }
    if (skin == 3) {
      float course = line(uv.y/.62,.03,w.y/.62), joint = line(uv.x/1.1+.5*mod(floor(uv.y/.62),2.),.018,w.x/1.1);
      if (wall) body *= 1.-.16*max(course,joint)*(1.-smoothstep(.1,.5,w.y/.62));
    }
    rgb = body*light;
    if (wall) rgb *= mix(.72,1.,smoothstep(-.4,1.4,skin == 2 ? 2. : uv.y));
  }
  color = vec4(pow(max(rgb*mix(.12,1.,daylight),0.),vec3(1./2.05)),1.);
}`;

type Placed = { site: Site; lift: number; open: boolean };
type FrontEntry = {
  vao: WebGLVertexArrayObject | null;
  buffer: WebGLBuffer | null;
  count: number;
  min: [number, number, number];
  max: [number, number, number];
};
type ActiveItem = Placed & {
  key: string;
  min: [number, number, number];
  max: [number, number, number];
};

function siteBounds(site: Site, local: (point: number[]) => Point): [[number, number, number], [number, number, number]] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const ring =
    site.footprint.type === "Polygon"
      ? site.footprint.coordinates[0]
      : site.footprint.coordinates[0][0];
  for (let i = 0; i < ring.length; i++) {
    const [x, y] = local(ring[i]);
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const top = Math.max(site.displayHeightM ?? site.heightM ?? 30, 12) + 8;
  return [[x0 - 3, y0 - 3, -1], [x1 + 3, y1 + 3, top]];
}

/** Draws the designed fronts near the camera, each on its own ground. */
export function oldFronts(
  gl: WebGL2RenderingContext,
  origin: MercatorCoordinate,
  unit: number,
  local: (point: number[]) => Point,
  compile: (gl: WebGL2RenderingContext, vs: string, fs: string, name: string) => WebGLProgram | undefined,
  onBuilt?: () => void,
  onPending?: () => void,
) {
  const program = compile(gl, vertex, fragment, "old fronts");
  if (!program) return;
  const at = Object.fromEntries(["projection", "unit", "eye", "shown", "daylight"]
    .map((name) => [name, gl.getUniformLocation(program, name)]));
  const entries = new Map<string, FrontEntry>();
  const coarse = new Map<string, [[number, number, number], [number, number, number]]>();
  let active: ActiveItem[] = [];
  let key = "";
  const shadowStub: SunMesh = { vao: null, count: 0, origin, scale: 1 };

  function buildEntry(item: ActiveItem): FrontEntry {
    const data = frontMesh(item.site, local, item.open);
    const count = data.length / 8;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity;
    let x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < data.length; i += 8) {
      const x = data[i], y = data[i + 1], z = data[i + 2];
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      if (z < z0) z0 = z;
      if (z > z1) z1 = z;
    }
    const vao = count ? gl.createVertexArray() : null;
    const buffer = count ? gl.createBuffer() : null;
    if (vao && buffer) {
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 20);
      for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
      gl.bindVertexArray(null);
    }
    const entry: FrontEntry = {
      vao,
      buffer,
      count,
      min: count ? [x0, y0, z0] : item.min,
      max: count ? [x1, y1, z1] : item.max,
    };
    entries.set(item.key, entry);
    return entry;
  }

  let shadowStale = false;
  return {
    meshes(): SunMesh[] {
      const out: SunMesh[] = [];
      for (const item of active) {
        const entry = entries.get(item.key);
        if (!entry?.vao || !entry.count) continue;
        out.push({
          vao: entry.vao,
          count: entry.count,
          origin,
          scale: 1,
          lift: item.lift,
          ranges: [{ start: 0, end: entry.count, min: entry.min, max: entry.max, lift: item.lift }],
        });
      }
      return out;
    },
    place(sites: Placed[]) {
      const next = sites.map(({ site, lift, open }) => `${site.id} ${lift.toFixed(2)} ${open}`).join();
      if (next === key) return;
      key = next;
      active = [...sites]
        .sort((a, b) => Number(a.open) - Number(b.open))
        .map(({ site, lift, open }) => {
          const itemKey = site.id + (open ? "1" : "0");
          const entry = entries.get(itemKey);
          let bounds = coarse.get(site.id);
          if (!bounds) coarse.set(site.id, (bounds = siteBounds(site, local)));
          return {
            site,
            lift,
            open,
            key: itemKey,
            min: entry ? entry.min : bounds[0],
            max: entry ? entry.max : bounds[1],
          };
        });
    },
    draw(matrix: Float32Array, eye: number[], shown: number, daylight: number, sun: Sunlight) {
      if (!active.length || !shown) return;
      const start = performance.now();
      let builtAny = false;
      let deferred = false;
      let boundProgram = false;
      let lastDaylight = -1;
      for (const item of active) {
        let entry = entries.get(item.key);
        const min = entry ? entry.min : item.min;
        const max = entry ? entry.max : item.max;
        if (!inFrame(matrix, min, max, item.lift, unit)) continue;
        if (!entry) {
          if (!item.open && builtAny && performance.now() - start >= 10) {
            deferred = true;
            continue;
          }
          entry = buildEntry(item);
          item.min = entry.min;
          item.max = entry.max;
          builtAny = true;
        }
        if (!entry.vao || !entry.count) continue;
        if (!boundProgram) {
          gl.useProgram(program);
          sun.bind?.(program, shadowStub);
          gl.uniformMatrix4fv(at.projection, false, matrix);
          gl.uniform1f(at.unit, unit);
          gl.uniform3fv(at.eye, eye);
          gl.uniform1f(at.shown, shown);
          gl.depthMask(true);
          boundProgram = true;
        }
        const dl = item.open ? 1 : daylight;
        if (dl !== lastDaylight) {
          gl.uniform1f(at.daylight, dl);
          lastDaylight = dl;
        }
        gl.bindVertexArray(entry.vao);
        gl.vertexAttrib1f(4, item.lift);
        gl.drawArrays(gl.TRIANGLES, 0, entry.count);
      }
      if (boundProgram) {
        gl.vertexAttrib1f(4, 0);
        gl.depthMask(false);
        gl.bindVertexArray(null);
      }
      if (builtAny) shadowStale = true;
      if (shadowStale && !deferred) {
        shadowStale = false;
        onBuilt?.();
      }
      if (deferred) onPending?.();
    },
    destroy() {
      gl.deleteProgram(program);
      for (const entry of entries.values()) {
        if (entry.vao) gl.deleteVertexArray(entry.vao);
        if (entry.buffer) gl.deleteBuffer(entry.buffer);
      }
      entries.clear();
    },
  };
}

/** One building's fronts in metres, on ground at zero. */
export function frontMesh(site: Site, local: (point: number[]) => Point, open: boolean) {
  const design = designs[site.id];
  const part = roofParts(site, local).reduce((a, b) => (b.top > a.top ? b : a));
  // Inside, floors follow the map's grid, so the walls of an opened office do too.
  const kit = new Kit(part.polygon[0], part.top, open ? facadeGrid(site).floors : design.floors, open);
  design.build(kit);
  return new Float32Array(kit.out);
}
