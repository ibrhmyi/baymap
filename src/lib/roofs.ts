import earcut, { flatten } from "earcut";
import type { Point, Site } from "./catalog";
import { character, curtains, DRESSED } from "./character";
import { facadeGrid, ROOF_CAP_M } from "./colors";
import { foundrySquare } from "./foundrySquare";
import type { Mark } from "./rooftops";
import { polygonCentroid } from "./terrain";

/**
 * Company roofs up close. The brand colour stays, as the membrane a roofer
 * would lay: seamed, weathered and shaded. Around it stands the building's own
 * parapet, and on it the plant such a building carries. What stands where is
 * typical of the kind, not surveyed; it always keeps clear of the logos.
 *
 * Vertices match blocks.ts: position, then colour, material and a spare.
 */
export const ROOF_SOLID = -13;
export const ROOF_MEMBRANE = -14;
export const ROOF_LOUVRE = -15;

/** Ends in a mansard and a small Empire State Building: SOM, 1988. */
const EMPIRE = "b-505-montgomery-st";
/** Philip Johnson, 1987: Muriel Castanis's hooded figures line its roof. */
const GODDESSES = "b-580-california-st";
const TILED = "b-225-bush-st";

/** Roofs drawn from life in the building's own design, with nothing typical added. */
const SURVEYED = new Set(["b-300-california-st", "b-717-california-st", "b-444-de-haro-st", "b-525-20th-st", "b-560-20th-st", "b-580-20th-st"]);

/** Their lower roofs are planted terraces: foundryTerraces.ts, mission201.ts. */
const PLANTED = new Set([...foundrySquare.keys(), "b-201-mission-st"]);

type RGB = [number, number, number];
type Part = { polygon: Point[][]; base: number; top: number; at: Point };
type Disc = [x: number, y: number, radius: number];

const steel: RGB = [0.5, 0.53, 0.56];
const dark: RGB = [0.13, 0.14, 0.16];
const duct: RGB = [0.6, 0.62, 0.64];
const pane: RGB = [0.24, 0.3, 0.37];
const glow: RGB = [0.93, 0.74, 0.47];

/** Inside the outline (or outside a hole) by at least `radius` metres. */
export function clear(ring: Point[], x: number, y: number, radius: number, hole = false) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1];
    const [bx, by] = ring[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < radius) return false;
    if (ay > y !== by > y && x < ax + (dx * (y - ay)) / dy) inside = !inside;
  }
  return inside !== hole;
}

export function roofParts(site: Site, local: (point: number[]) => Point): Part[] {
  const parts = site.massing ??
    (site.footprint.type === "Polygon" ? [site.footprint.coordinates] : site.footprint.coordinates)
      .map((polygon) => ({ polygon, base: 0, top: facadeGrid(site).height }));
  // A raised part level with one from the ground lies inside it: 37 Graham St.
  const own = parts.filter((part) => !part.base || !parts.some((other) => !other.base && other.top === part.top));
  return own.map(({ polygon, base, top }) => ({
    at: polygonCentroid(polygon),
    polygon: polygon.map((ring) => ring.map(local)),
    base,
    top: base ? top : Math.max(top, 6),
  }));
}

/**
 * One building's roofs in metres, each on ground at zero and at `at`. The
 * inspected office has its own walls and no coloured cap: `bare` leaves out
 * the parapet and sets the same plant down on the roof itself.
 */
export function roofMesh(site: Site, parts: Part[], marks: Mark[], bare = false) {
  const { kind, wall } = character(site);
  const tone = (by: number) =>
    [16, 8, 0].map((shift) => (((wall >> shift) & 255) / 255) * by) as RGB;
  const stone = tone(kind === "commons" ? 0.5 : 0.8), coping = tone(0.92).map((c) => Math.min(0.9, c + 0.04)) as RGB;
  let seed = 0;
  for (const letter of site.id) seed = (seed * 31 + letter.charCodeAt(0)) % 9973;
  const random = () => (seed = (seed * 7919 + 4871) % 9973) / 9973;

  const logos: Disc[] = marks.filter((mark) => !mark[6]).map(([, x, y, , dx, dy]) => [
    (x + (dx - dy) / 2) / 100, (y + (dx + dy) / 2) / 100, Math.hypot(dx, dy) * 0.0072,
  ]);

  return parts.map((part) => {
    const light: number[] = [];
    const solid: number[] = [];
    const { polygon, top, at: ground } = part;
    const outer = polygon[0];
    const deck = bare ? top : top + ROOF_CAP_M;
    let widest = 0, angle = 0, area = 0;
    for (let i = 1; i < outer.length; i++) {
      const [ax, ay] = outer[i - 1], [bx, by] = outer[i];
      const span = Math.hypot(bx - ax, by - ay);
      area += (ax * by - bx * ay) / 2;
      if (span > widest) [widest, angle] = [span, Math.atan2(by - ay, bx - ax)];
    }
    const cos = Math.cos(angle), sin = Math.sin(angle);

    const mesh = flatten(polygon);
    for (const i of earcut(mesh.vertices, mesh.holes)) {
      const x = mesh.vertices[2 * i], y = mesh.vertices[2 * i + 1];
      light.push(x, y, deck, x * cos + y * sin, y * cos - x * sin, random(), ROOF_MEMBRANE, 1);
    }

    /** A box along `heading`, without the underside nobody sees. */
    const box = (
      x: number, y: number, heading: number, w: number, d: number,
      lo: number, hi: number, color: RGB, lid = color, material = ROOF_SOLID,
    ) => {
      const c = Math.cos(heading), s = Math.sin(heading);
      const [a, b, e, f] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): Point =>
        [x + (u * w * c - v * d * s) / 2, y + (u * w * s + v * d * c) / 2]);
      const face = (corners: number[][], rgb: RGB, shade: number, kind_: number) => {
        for (const i of [0, 1, 2, 2, 3, 0])
          solid.push(corners[i][0], corners[i][1], corners[i][2], rgb[0] * shade, rgb[1] * shade, rgb[2] * shade, kind_, 0);
      };
      face([[...a, hi], [...b, hi], [...e, hi], [...f, hi]], lid, 1, ROOF_SOLID);
      for (const [p, q, nx, ny] of [[a, b, s, -c], [b, e, c, s], [e, f, -s, c], [f, a, -c, -s]] as [Point, Point, number, number][]) {
        // The low sun stands in the southwest: see projectSun.
        const facing = nx * -0.786 + ny * 0.618;
        face([[...p, lo], [...q, lo], [...q, hi], [...p, hi]], color, 0.56 + 0.34 * Math.max(0, facing) + 0.06 * facing, material);
      }
    };
    const disc = (x: number, y: number, z: number, radius: number, color: RGB) => {
      for (let i = 0; i < 10; i++) {
        solid.push(x, y, z, ...color, ROOF_SOLID, 0);
        for (const k of [i, i + 1])
          solid.push(x + radius * Math.cos(k * 0.62832), y + radius * Math.sin(k * 0.62832), z, ...color, ROOF_SOLID, 0);
      }
    };

    /** A square block that narrows upward, about a point. */
    const taper = ([x, y]: Point, lo: number, hi: number, from: number, to: number, color: RGB) => {
      const corner = (k: number, reach: number, z: number) => {
        const [u, v] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4];
        return [x + reach * (u * cos - v * sin), y + reach * (u * sin + v * cos), z];
      };
      for (let k = 0; k < 4; k++) {
        const heading = angle + (k * Math.PI) / 2;
        const facing = Math.sin(heading) * -0.786 - Math.cos(heading) * 0.618;
        const shade = 0.56 + 0.34 * Math.max(0, facing) + 0.06 * facing;
        const [a, b, c, d] = [corner(k, from, lo), corner(k + 1, from, lo), corner(k + 1, to, hi), corner(k, to, hi)];
        for (const p of [a, b, c, c, d, a]) solid.push(p[0], p[1], p[2], ...(color.map((v) => v * shade) as RGB), ROOF_SOLID, 0);
      }
      const cap = [0, 1, 2, 3].map((k) => corner(k, to, hi));
      for (const k of [0, 1, 2, 2, 3, 0]) solid.push(cap[k][0], cap[k][1], cap[k][2], ...color, ROOF_SOLID, 0);
    };

    // The wall runs on past the roof and ends in a coping.
    const glass = curtains.has(kind);
    const [out, thick, rise] = glass ? [0.12, 0.3, 1.05] : [0.14, 0.46, 0.8];
    // A front built in the round brings its own, and so do the tiles of standardOil.ts.
    const dressed = (DRESSED.has(site.id) || site.id === TILED) && parts.every((part) => part.top <= top);
    // A canopy needs none.
    const hangs = part.base > 0 && top - part.base < 2;
    if (!bare && !hangs) polygon.forEach((ring, k) => {
      if (dressed && !k) return;
      let turn = 0;
      for (let i = 1; i < ring.length; i++) turn += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
      const side = Math.sign(turn) * (k ? -1 : 1);
      for (let i = 1; i < ring.length; i++) {
        const [ax, ay] = ring[i - 1], [bx, by] = ring[i];
        const span = Math.hypot(bx - ax, by - ay);
        if (span < 0.3) continue;
        const nx = ((by - ay) / span) * side, ny = (-(bx - ax) / span) * side;
        const heading = Math.atan2(by - ay, bx - ax);
        const at = (depth: number): Point => [(ax + bx) / 2 + nx * depth, (ay + by) / 2 + ny * depth];
        box(...at(out - thick / 2), heading, span + 2 * out, thick, top - 0.25, deck + rise, stone, coping);
        if (!glass)
          box(...at(out - thick / 2), heading, span + 2 * out + 0.12, thick + 0.12, deck + rise, deck + rise + 0.12, coping);
      }
    });

    if (site.id === GODDESSES) {
      const sides = outer.slice(1).map((b, i) => ({ a: outer[i], b, span: Math.hypot(b[0] - outer[i][0], b[1] - outer[i][1]) }))
        .sort((a, b) => b.span - a.span).slice(0, 4);
      const foot = bare ? top + 0.98 : deck + 0.92;
      const glazing: RGB = [0.2, 0.25, 0.3];
      for (const { a, b, span } of sides) {
        const u = [(b[0] - a[0]) / span, (b[1] - a[1]) / span], turn = Math.sign(area);
        const n = [u[1] * turn, -u[0] * turn];
        const spot = (along: number, out: number, z: number) =>
          [a[0] + u[0] * along + n[0] * out, a[1] + u[1] * along + n[1] * out, z];
        const quad = (corners: number[][], color: RGB) => {
          const [p, q, , t] = corners;
          const [e, h] = [[q[0] - p[0], q[1] - p[1], q[2] - p[2]], [t[0] - p[0], t[1] - p[1], t[2] - p[2]]];
          const w = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
          const facing = (Math.sign(w[0] * n[0] + w[1] * n[1]) || 1) * (w[0] * -0.786 + w[1] * 0.618) / (Math.hypot(...w) || 1);
          const shade = 0.6 + 0.36 * Math.max(0, facing) + 0.1 * facing;
          for (const i of [0, 1, 2, 2, 3, 0]) solid.push(...corners[i], ...(color.map((v) => v * shade) as RGB), ROOF_SOLID, 0);
        };
        // The mansard they stand before: glass between ribs, folded back.
        const bays = Math.round(span / 3), lean = [-1.5, -3.3], rise = [deck, deck + 2.5];
        // The survey rounds the corners off; the roof meets in a point.
        const corner = 0.85;
        for (let k = 0; k < bays; k++) {
          const at = (t: number, up: number) => {
            const inset = -lean[up] - corner;
            return spot(inset + (t / bays) * (span - 2 * inset), lean[up], rise[up]);
          };
          quad([at(k + 0.06, 0), at(k + 0.94, 0), at(k + 0.94, 1), at(k + 0.06, 1)], glazing.map((v) => v * (0.9 + 0.2 * ((k * 7) % 5) / 4)) as RGB);
          for (const [from, to] of [[k, k + 0.06], [k + 0.94, k + 1]])
            quad([at(from, 0), at(to, 0), at(to, 1), at(from, 1)], coping);
        }
        const ridge = spot(span / 2, -3.35, 0);
        box(ridge[0], ridge[1], Math.atan2(u[1], u[0]), span - 6.4 + 2 * corner, 0.3, deck, deck + 2.7, coping);

        for (let k = 1; k < 4; k++) {
          const along = (span * k) / 4, middle = spot(along, -0.42, 0);
          box(middle[0], middle[1], Math.atan2(u[1], u[0]), 1.7, 1.25, foot - 0.9, foot + 0.3, stone, coping);
          // Draped cloth from the hem to the hood: no face, no hands.
          const cloth: RGB = [0.86, 0.85, 0.81];
          const rings = [[0.3, 0.78, 0.6], [1.1, 0.52, 0.44], [2.05, 0.4, 0.34], [2.8, 0.58, 0.36], [3.1, 0.32, 0.29], [3.4, 0.31, 0.33], [3.82, 0.22, 0.25], [4, 0.02, 0.02]];
          const sway = (k - 2) * 0.12;
          const at = (ring: number, i: number) => {
            const [z, wide, deep] = rings[ring];
            const angle = (i / 14) * Math.PI * 2;
            const fold = ring < 4 ? 1 + 0.13 * Math.cos(angle * 5 + k * 1.7 + ring * 0.5) : 1;
            return spot(along + sway * Math.sin(z) + Math.cos(angle) * wide * fold, -0.42 + Math.sin(angle) * deep * fold, foot + z);
          };
          for (let ring = 0; ring < rings.length - 1; ring++)
            for (let i = 0; i < 14; i++) {
              const hollow = ring === 5 && (i === 3 || i === 2 || i === 4);
              const crease = ring < 4 ? 0.86 + 0.14 * Math.cos((i / 14) * Math.PI * 10 + k * 1.7 + ring * 0.5) : 1;
              const corners = [at(ring, i), at(ring, i + 1), at(ring + 1, i + 1), at(ring + 1, i)];
              // Each fold is lit by where it turns, the back a little less.
              const [mx, my] = [Math.cos(((i + 0.5) / 14) * Math.PI * 2), Math.sin(((i + 0.5) / 14) * Math.PI * 2)];
              const facing = (u[0] * mx + n[0] * my) * -0.786 + (u[1] * mx + n[1] * my) * 0.618;
              const shade = (0.66 + 0.34 * Math.max(0, facing) + 0.08 * facing) * crease;
              const color = (hollow ? dark : cloth).map((v) => v * shade) as RGB;
              for (const c of [0, 1, 2, 2, 3, 0]) solid.push(...corners[c], ...color, ROOF_SOLID, 0);
            }
        }
      }
    }

    const higher = parts.filter((other) => other !== part && other.top > top + 0.5 && other.base < top + 3);
    if (Math.abs(area) < 90) return { light, solid, at: ground };
    // A garden, not plant, lies on the low roof at 1455 Third (pierpoint.ts).
    if (site.id === "b-1455-3rd-st" && top < 10) return { light, solid, at: ground };
    if (site.id === EMPIRE && higher.length) {
      // The survey has only the height of the mast; the tiers are proportioned
      // after the building it quotes.
      const ring = higher[0].polygon[0].slice(1);
      const at = [0, 1].map((k) => ring.reduce((n, p) => n + p[k], 0) / ring.length) as Point;
      const slate: RGB = [0.3, 0.33, 0.36];
      taper(at, top, deck + 4.6, 14.2, 11.4, slate);
      taper(at, deck + 4.6, deck + 5.1, 11.7, 11.7, coping);
      let z = deck + 5.1;
      for (const [half, high] of [[7.2, 3.4], [5.3, 4.6], [3.7, 7.4], [2.5, 4.2]]) {
        taper(at, z, z + high, half, half, stone);
        // Ribs stand between dark slots of glass and break the tier's top edge.
        const ribs = Math.max(3, Math.round(half * 1.1));
        for (let side = 0; side < 4; side++) {
          const heading = angle + (side * Math.PI) / 2;
          const [c, s] = [Math.cos(heading), Math.sin(heading)];
          for (let k = 0; k <= ribs; k++) {
            const u = (2 * k / ribs - 1) * (half - 0.2);
            box(at[0] + u * c + (half + 0.12) * s, at[1] + u * s - (half + 0.12) * c, heading, 0.42, 0.42, z, z + high + 0.5, coping);
            if (k === ribs) continue;
            const w = u + (half - 0.2) / ribs;
            box(at[0] + w * c + half * s, at[1] + w * s - half * c, heading, (half / ribs) * 0.9, 0.12, z + 0.7, z + high - 0.7, pane);
          }
        }
        z += high;
      }
      const tip = higher[0].top;
      taper(at, z, z + 0.9, 2.1, 1.7, coping);
      taper(at, z + 0.9, tip - 1.4, 1.7, 1.55, steel);
      taper(at, tip - 1.4, tip + 0.3, 1.75, 1.6, coping);
      taper(at, tip + 0.3, tip + 1.5, 0.7, 0.05, steel);
      return { light, solid, at: ground };
    }
    const taken: Disc[] = part.top >= Math.max(...parts.map((p) => p.top)) ? [...logos] : [];
    const spots: Point[] = [];
    const along = outer.map(([x, y]) => x * cos + y * sin), over = outer.map(([x, y]) => y * cos - x * sin);
    if (!SURVEYED.has(site.id) && !(higher.length && PLANTED.has(site.id))) for (let u = Math.min(...along) + 1.5; u < Math.max(...along); u += 2.6)
      for (let v = Math.min(...over) + 1.5; v < Math.max(...over); v += 2.6)
        spots.push([u * cos - v * sin, u * sin + v * cos]);
    const middle = [0, 1].map((k) => outer.reduce((n, p) => n + p[k], 0) / outer.length) as Point;
    /** The free place nearest a point, or any. */
    const place = (radius: number, near?: Point): Point | undefined => {
      const from = Math.floor(random() * spots.length);
      let best: Point | undefined, least = Infinity;
      for (let i = 0; i < spots.length; i++) {
        const [x, y] = spots[(from + i) % spots.length];
        const far = near ? Math.hypot(x - near[0], y - near[1]) : 0;
        if (far >= least || taken.some(([a, b, r]) => Math.hypot(a - x, b - y) < r + radius)) continue;
        if (!clear(outer, x, y, radius + 0.7) || polygon.slice(1).some((hole) => !clear(hole, x, y, radius + 0.7, true)) ||
            higher.some((other) => !clear(other.polygon[0], x, y, radius + 0.4, true))) continue;
        best = [x, y];
        least = far;
        if (!near) break;
      }
      if (best) taken.push([...best, radius]);
      return best;
    };

    const old = kind === "loft" || kind === "stucco" || kind === "palazzo";
    const size = Math.sqrt(Math.abs(area));
    // A block-long roof is served from several places; most have one.
    for (let group = 0; group <= Math.min(3, Math.floor(size / 52)); group++) {
      // Lift motors and stairs, or the whole plant floor of a tower.
      const room = old ? [3.4, 5.2, 2.7] : size > 32 ? [13, 7.5, 4.4] : [7.5, 5, 3.4];
      const main = place(Math.hypot(room[0], room[1]) / 2, group ? spots[Math.floor(random() * spots.length)] : middle);
      if (main) {
        box(...main, angle, room[0], room[1], top, deck + room[2], old ? stone : steel, old ? coping : dark, old ? ROOF_SOLID : ROOF_LOUVRE);
        box(...main, angle, room[0] + 0.3, room[1] + 0.3, deck + room[2], deck + room[2] + 0.18, old ? coping : duct);
        if (!old) for (const u of [-0.28, 0.28]) {
          const x = main[0] + u * room[0] * cos, y = main[1] + u * room[0] * sin;
          disc(x, y, deck + room[2] + 0.2, room[1] * 0.3, dark);
          disc(x, y, deck + room[2] + 0.23, room[1] * 0.09, duct);
        }
      }
      // Skylights over the old floors, chillers over the new ones, in a row,
      // each next to the last.
      let beside: Point | undefined;
      for (let i = 0; i < Math.min(8, size / (old ? 5 : 7)); i++) {
        const at = place(old ? 2.3 : 2.5, beside ?? main);
        if (!at) break;
        beside = at;
        if (old) {
          box(...at, angle, 4, 2.2, top, deck + 0.24, duct, i % 3 ? pane : glow);
          for (const u of [-1, 0, 1])
            box(at[0] + u * cos, at[1] + u * sin, angle, 0.1, 2.2, deck + 0.24, deck + 0.3, duct);
        } else {
          box(...at, angle, 4.4, 2.2, top, deck + 1.7, duct, steel, ROOF_LOUVRE);
          for (const u of [-1.1, 1.1]) disc(at[0] + u * cos, at[1] + u * sin, deck + 1.74, 0.82, dark);
        }
      }
    }
    for (let i = 0; i < Math.min(24, size / 5); i++) {
      const at = place(0.5);
      if (!at) break;
      const high = 0.25 + random() * 0.35;
      box(...at, angle, 0.8, 0.8, top, deck + high, duct, steel);
    }
    return { light, solid, at: ground };
  });
}
