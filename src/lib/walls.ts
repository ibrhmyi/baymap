import type { Point } from "./catalog";
import type { GeoBuilder, LocalFrame, RGB, Vec3 } from "./landmarks3d";
import { MAT_EMISSIVE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * A wall of a model along one side of an outline: u metres along it from its
 * left end as seen from outside, v metres out from it, z up.
 */
export class Side {
  readonly long: number;
  private readonly dir: Point;
  private readonly n: Point;
  /** `left` and `right`: how far a course runs on past each corner for every metre it stands out. */
  constructor(private g: GeoBuilder, private f: LocalFrame, private a: Point, b: Point, readonly left = 0, readonly right = 0) {
    this.long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.dir = [(b[0] - a[0]) / this.long, (b[1] - a[1]) / this.long];
    this.n = [this.dir[1], -this.dir[0]];
  }
  at(u: number, v: number, z: number): Vec3 {
    return [this.a[0] + u * this.dir[0] + v * this.n[0], this.a[1] + u * this.dir[1] + v * this.n[1], z];
  }
  rect(u0: number, u1: number, v: number, z0: number, z1: number, col: RGB, mat = MAT_STONE) {
    this.g.panel(this.f, this.at(u0, v, z0), this.at(u1, v, z0), this.at(u1, v, z1), this.at(u0, v, z1), col, mat);
  }
  flat(u0: number, u1: number, v0: number, v1: number, z: number, col: RGB, mat = MAT_STONE) {
    this.g.panel(this.f, this.at(u0, v1, z), this.at(u1, v1, z), this.at(u1, v0, z), this.at(u0, v0, z), col, mat);
  }
  /** Standing out from the wall: front, ends, top and underside. */
  block(u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, col: RGB, mat = MAT_STONE) {
    const { g, f } = this, p = (u: number, v: number, z: number) => this.at(u, v, z);
    this.rect(u0, u1, v1, z0, z1, col, mat);
    g.panel(f, p(u0, v0, z0), p(u0, v1, z0), p(u0, v1, z1), p(u0, v0, z1), col, mat);
    g.panel(f, p(u1, v1, z0), p(u1, v0, z0), p(u1, v0, z1), p(u1, v1, z1), col, mat);
    this.flat(u0, u1, v0, v1, z1, col, mat);
    g.panel(f, p(u0, v0, z0), p(u1, v0, z0), p(u1, v1, z0), p(u0, v1, z0), col, mat);
  }
  /** An upright: front and ends only. */
  fin(u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, col: RGB, mat = MAT_STONE) {
    const { g, f } = this, p = (u: number, v: number, z: number) => this.at(u, v, z);
    this.rect(u0, u1, v1, z0, z1, col, mat);
    g.panel(f, p(u0, v0, z0), p(u0, v1, z0), p(u0, v1, z1), p(u0, v0, z1), col, mat);
    g.panel(f, p(u1, v1, z0), p(u1, v0, z0), p(u1, v0, z1), p(u1, v1, z1), col, mat);
  }
  /** Dark glass, a few panes of it lit, with one mullion. */
  pane(u0: number, u1: number, v: number, z0: number, z1: number, seed: number) {
    const n = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1, m = (n * 7) % 1;
    if (n > 0.72) this.rect(u0, u1, v, z0, z1, m > 0.7 ? [0.5, 0.48, 0.42] : [0.62 - 0.2 * m, 0.43 - 0.13 * m, 0.24 - 0.06 * m], MAT_EMISSIVE);
    else this.rect(u0, u1, v, z0, z1, [0.17 + 0.08 * m, 0.21 + 0.09 * m, 0.25 + 0.1 * m], MAT_STEEL);
  }
}

const signed = (ring: Point[]) => ring.reduce((n, [x, y], i) => {
  const [p, q] = ring[(i + 1) % ring.length];
  return n + x * q - p * y;
}, 0);
/** The outline with its inside on the left of every side, first corner not repeated. */
export const turned = (ring: Point[]) => (signed(ring) > 0 ? [...ring] : [...ring].reverse());
export const sides = (g: GeoBuilder, f: LocalFrame, ring: Point[]) =>
  turned(ring).map((a, i, all) => {
    const at = (k: number) => all[(i + k + all.length) % all.length];
    const turn = (p: Point, q: Point, r: Point) => {
      const angle = Math.atan2(r[1] - q[1], r[0] - q[0]) - Math.atan2(q[1] - p[1], q[0] - p[0]);
      return Math.tan(Math.atan2(Math.sin(angle), Math.cos(angle)) / 2);
    };
    return new Side(g, f, a, at(1), turn(at(-1), a, at(1)), turn(a, at(1), at(2)));
  });
/** The outline moved out by d on every side. */
export function wider(ring: Point[], d: number): Point[] {
  const all = turned(ring);
  return all.map((p, i) => {
    const a = all[(i + all.length - 1) % all.length], b = all[(i + 1) % all.length];
    const one = (s: Point, t: Point): Point => {
      const long = Math.hypot(t[0] - s[0], t[1] - s[1]);
      return [(t[1] - s[1]) / long, (s[0] - t[0]) / long];
    };
    const m = one(a, p), n = one(p, b), k = 1 + m[0] * n[0] + m[1] * n[1];
    return [p[0] + ((m[0] + n[0]) * d) / k, p[1] + ((m[1] + n[1]) * d) / k];
  });
}
