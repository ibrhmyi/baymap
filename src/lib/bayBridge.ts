import type { Point } from "./catalog";
import {
  BAY, BAY_STEEL, SAS, bayRoads,
  type GeoBuilder, type LANDMARK_BUILDERS, type LocalFrame, type RGB, type Vec3,
} from "./landmarks3d";
import { MAT_DECK, MAT_EMISSIVE, MAT_FOLIAGE, MAT_STEEL, MAT_STONE } from "./materials";

/**
 * The Bay Bridge up close.
 *
 * West Span (1936): two suspension bridges end to end, meeting at a concrete
 * anchorage in the bay. Tower positions and height (160 m) are OpenStreetMap's,
 * the cables hang 66 feet apart in the plane of the two deck trusses. The Bay
 * Lights hang on the northern cables along the whole 1.8 miles, as relit in
 * March 2026.
 *
 * East Span (2013): one cable, anchored in the east end of the decks, looped
 * over a single tower and round the west end. The nineteen cross beams and the
 * bicycle path are where OpenStreetMap maps them. The tower is four steel
 * shafts joined by shear links at twenty levels and braces at eight.
 *
 * Guesses: how many panels of bracing each 1936 tower has, the section of the
 * shafts and how they taper, and the shape of the lamps.
 */
export const bayBridge: typeof LANDMARK_BUILDERS = [["Bay Bridge", build]];

type Roads = ReturnType<typeof bayRoads>;
type Axis = Roads["west"];

const concrete: RGB = [0.54, 0.57, 0.62];
const seam: RGB = [0.44, 0.47, 0.53];
const truss: RGB = [0.52, 0.56, 0.62];
const white: RGB = [0.92, 0.94, 0.97];
const lamp: RGB = [1, 0.76, 0.46];
const daylight: RGB = [1, 0.95, 0.86];
const beacon: RGB = [1, 0.2, 0.12];
const signs = [-1, 1];
const CABLE = 10.06; // half of 66 feet

function build(g: GeoBuilder) {
  const roads = bayRoads(g);
  westSpan(g, roads.west);
  eastSpan(g, roads);
}

function westSpan(g: GeoBuilder, ax: Axis) {
  const { f, length } = ax;
  const { main, side, deck, top } = BAY;
  const towers = [0, main, length - main, length];
  const [near, far] = [main + side, length - main - side]; // faces of the anchorage

  for (const x of towers) tower(g, f, x);
  for (const [a, b] of [
    [-side - 12, 0], [0, main], [main, near], [far, length - main], [length - main, length], [length, length + side + 30],
  ]) trusses(g, f, a + (towers.includes(a) ? 5 : 0), b - (towers.includes(b) ? 5 : 0));
  // The two roads run on through the towers and across the anchorage.
  const start = -side - 12, end = length + side + 30, mid = (start + end) / 2;
  g.box(f, mid, 0, end - start, 18.8, deck - 1.2, deck, BAY_STEEL, MAT_STEEL, BAY_STEEL, MAT_DECK);
  g.box(f, mid, 0, end - start - 0.8, 18.4, deck - 9.2, deck - 8, truss, MAT_STEEL, BAY_STEEL, MAT_DECK);
  for (const s of signs) {
    g.box(f, mid, s * 9.2, end - start - 1.6, 0.35, deck, deck + 0.95, BAY_STEEL, MAT_STEEL);
    // The lower road is lit from the steel above it and shows through the truss.
    g.box(f, mid, s * 7.2, end - start - 2, 0.3, deck - 1.6, deck - 1.4, lamp, MAT_EMISSIVE);
  }
  for (let x = Math.ceil((start - 26) / 52) * 52 + 26; x < end; x += 52)
    for (const s of signs) mast(g, f, [x, s * 9.2, deck + 0.9], -s, 9);

  // Moran's anchorage in the middle of the west crossing, and one at each shore.
  const w4 = (near + far) / 2, half = (far - near) / 2;
  g.box(f, w4, 0, half * 2 + 6, 40, -2, 6, concrete, MAT_STONE, seam);
  g.box(f, w4, 0, half * 2, 30, 6, deck - 9.6, concrete, MAT_STONE, seam);
  for (const s of signs) {
    for (let i = -2; i <= 2; i++) g.box(f, w4 + i * half * 0.42, s * 15.3, half * 0.2, 1.4, 6.2, deck - 12, concrete, MAT_STONE);
    g.box(f, w4, s * 13.2, half * 1.7, 4.4, deck - 10, deck + 4, concrete, MAT_STONE, seam);
    g.box(f, w4, s * 13.2, half * 0.8, 3.4, deck + 4, deck + 7, concrete, MAT_STONE, seam);
  }
  for (const x of [-side, length + side]) {
    g.box(f, x, 0, 30, 26, 0, deck - 9.6, concrete, MAT_STONE, seam);
    for (const s of signs) g.box(f, x, s * 13, 26, 4, deck - 14, deck + 9, concrete, MAT_STONE, seam);
  }

  // Yerba Buena's two portals sit against the steep sides of the ridge.
  // Extend the concrete lining into the hill so the entrances stay seated
  // as the elevation tiles change resolution.
  for (const x of [2654, 2827]) {
    for (const s of signs) g.box(f, x, -3 + s * 13, 30, 2, 49, 66.5, concrete, MAT_STONE);
    g.box(f, x, -3, 31, 29, 66, 68.4, seam, MAT_STONE);
  }

  for (const s of signs) {
    const c = s * CABLE, out = s * 12.6;
    drape(g, ax, [-side, out, deck + 9], [0, c, top + 1], 14, 20, s > 0);
    drape(g, ax, [0, c, top + 1], [main, c, top + 1], 91, 38, s > 0);
    drape(g, ax, [main, c, top + 1], [near + 6, out, deck + 5], 14, 20, s > 0);
    drape(g, ax, [far - 6, out, deck + 5], [length - main, c, top + 1], 14, 20, s > 0);
    drape(g, ax, [length - main, c, top + 1], [length, c, top + 1], 91, 38, s > 0);
    drape(g, ax, [length, c, top + 1], [length + side, out, deck + 9], 14, 20, s > 0);
  }
}

/** A main cable between two points and the ropes down to the truss. */
function drape(g: GeoBuilder, ax: Axis, a: Vec3, b: Vec3, sag: number, steps: number, lights: boolean) {
  let last: [number, number, number] | undefined;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, y, flat] = a.map((v, k) => v + (b[k] - v) * t);
    const z = flat - 4 * t * (1 - t) * sag;
    const p = ax.at(x, y, z);
    if (last) {
      g.strutLngLat(last, p, 0.58, BAY_STEEL, MAT_STEEL);
      // A line holds the cable together where it is thinner than a pixel.
      g.lineLngLat(last, p, BAY_STEEL, 0.8);
    }
    last = p;
    const foot = BAY.deck + 0.4;
    if (i === 0 || i === steps || z < foot + 1) continue;
    if (!lights) {
      g.lineLngLat(p, ax.at(x, y, foot), BAY_STEEL, 0.5);
      continue;
    }
    // Villareal's patterns drift along the span like weather. Hold one of them.
    const n = Math.max(2, Math.round((z - foot) / 9));
    for (let k = 0; k < n; k++) {
      const [lo, hi] = [foot + ((z - foot) * k) / n, foot + ((z - foot) * (k + 1)) / n];
      const h = (lo + hi) / 2;
      const wave = Math.sin(x * 0.017 + h * 0.05) + Math.sin(x * 0.041 - h * 0.083 + 1.7) + Math.sin(x * 0.006 + h * 0.021 + 4);
      const level = Math.min(1, Math.max(0.16, 0.56 + wave * 0.27));
      g.lineLngLat(ax.at(x, y, lo), ax.at(x, y, hi), [0.95, 0.97, 1], level);
    }
  }
}

function tower(g: GeoBuilder, f: LocalFrame, x: number) {
  const { top } = BAY;
  const foot = 9;
  g.box(f, x, 0, 27, 46, -2, 4, concrete, MAT_STONE, seam);
  g.box(f, x, 0, 20, 38, 4, foot, concrete, MAT_STONE, seam);
  /** The legs lean in from 30 m across at the pier to the cables' 20 m. */
  const lean = (z: number) => 12.9 - (2.84 * (z - foot)) / (top - foot);
  const [w, d] = [6.4, 4.4];
  for (const s of signs) {
    const y = s * lean(foot), dy = s * (lean(top) - lean(foot));
    g.frustum(f, x, y, w + 2.4, d + 0.3, foot, w, d, top, BAY_STEEL, MAT_STEEL, 0, BAY_STEEL, 0, dy);
    // Raised plates down the middle of each face make the leg a cross in plan.
    g.frustum(f, x, y, w + 4, 2.2, foot, w + 1.3, 1.9, top - 3.6, BAY_STEEL, MAT_STEEL, 0, BAY_STEEL, 0, dy);
    g.frustum(f, x, y + s * 0.7, 3.2, d, foot, 2.6, d, top - 4, BAY_STEEL, MAT_STEEL, 0, BAY_STEEL, 0, dy);
    // Saddle housing and the aircraft light.
    g.box(f, x, s * CABLE, w + 1.4, d + 0.9, top, top + 0.8, truss, MAT_STEEL);
    g.box(f, x, s * CABLE, 4.6, 2.6, top + 0.8, top + 2.6, BAY_STEEL, MAT_STEEL);
    g.box(f, x, s * CABLE, 0.7, 0.7, top + 2.6, top + 3.5, beacon, MAT_EMISSIVE);
  }
  const inner = (z: number) => lean(z) - 2.1;
  const strut = (z: number, h: number, w = 4.4) => g.box(f, x, 0, w, inner(z) * 2 + 0.6, z, z + h, truss, MAT_STEEL);
  const cross = (lo: number, hi: number) => {
    for (const face of [-1.7, 1.7]) {
      const at = (s: number, z: number): [number, number, number] => [...g.lngLatAt(f, x + face, s * inner(z)), z];
      for (const s of signs) g.strutLngLat(at(s, lo), at(-s, hi), 0.85, BAY_STEEL, MAT_STEEL);
    }
    g.box(f, x, 0, 4.2, 3.2, (lo + hi) / 2 - 1.7, (lo + hi) / 2 + 1.7, BAY_STEEL, MAT_STEEL);
  };
  strut(foot + 1, 3);
  cross(foot + 5, 48.5);
  strut(49, 2.6);
  strut(80, 4.6, 5.2);
  // The portal over the road is haunched into the legs.
  for (const s of signs)
    g.strutLngLat([...g.lngLatAt(f, x, s * (inner(72) + 0.2)), 72], [...g.lngLatAt(f, x, s * 4.6), 81], 1.1, truss, MAT_STEEL);
  cross(85.4, 118);
  strut(118.4, 3.2);
  cross(122.4, 152.4);
  strut(152.8, 4.8, 5.2);
}

/** A Warren truss with posts down each side, 30 feet deep and 30 to a panel. */
function trusses(g: GeoBuilder, f: LocalFrame, start: number, end: number) {
  const [lo, hi] = [BAY.deck - 9.4, BAY.deck + 0.2];
  const count = Math.max(2, 2 * Math.round((end - start) / 18.3));
  const step = (end - start) / count;
  for (const s of signs) {
    const y = s * CABLE;
    g.box(f, (start + end) / 2, y, end - start, 0.8, hi - 1.3, hi, truss, MAT_STEEL);
    g.box(f, (start + end) / 2, y, end - start, 0.8, lo, lo + 1.2, truss, MAT_STEEL);
    for (let i = 0; i <= count; i++) {
      const x = start + i * step;
      g.box(f, x, y, 0.6, 0.9, lo + 1.2, hi - 1.3, truss, MAT_STEEL);
      if (i === count) continue;
      const [a, b] = i % 2 ? [hi - 2.35, lo + 1.25] : [lo + 1.25, hi - 2.35];
      g.ramp(f, x + 0.1, x + step - 0.1, y, 0.55, [a, a + 1], [b, b + 1], truss, MAT_STEEL);
    }
  }
}

/** A lamp post: the arm reaches over the road in the direction of `s`. */
function mast(g: GeoBuilder, f: LocalFrame, [x, y, z]: Vec3, s: number, h: number, color = BAY_STEEL) {
  g.frustum(f, x, y, 0.34, 0.34, z, 0.18, 0.18, z + h, color, MAT_STEEL);
  g.box(f, x, y + s * 1.1, 0.16, 2.2, z + h, z + h + 0.14, color, MAT_STEEL);
  g.box(f, x, y + s * 1.9, 0.42, 1, z + h - 0.24, z + h - 0.08, daylight, MAT_EMISSIVE);
}

function eastSpan(g: GeoBuilder, { east: ax, lanes }: Roads) {
  const { f } = ax;
  const { deck } = SAS;
  whiteTower(g, f);

  // Cross beams tie the two decks together; the tower stands clear of them.
  for (const [x, w] of [
    [30, 16.6], [74.9, 10.3], [104.9, 10.4], [134.9, 10.3], [164.9, 10.3], [194.8, 10.2],
    [224.6, 10.7], [254.9, 10.3], [284.9, 10.4], [314.8, 10.2], [344.7, 10.3], [374.7, 10.4],
    [404.5, 10.3], [434.4, 10.2], [464.5, 10.3], [494.4, 10.2], [524.4, 10.2], [554.4, 10.4],
    [594.4, 10.2], [628.7, 10.3],
  ]) g.box(f, x, 0, w, 17.6, deck - 5.1, deck - 1.4, [0.6, 0.62, 0.65], MAT_STEEL, [0.27, 0.29, 0.32]);

  // Wind fairings carry each deck out to the ropes.
  for (const s of signs) {
    const section: Point[] = [[31.9, deck - 0.4], [36, deck - 0.9], [33, deck - 3.4], [31.4, deck - 4.5]];
    for (let x = SAS.west; x < SAS.east; x += 48) {
      const end = Math.min(SAS.east, x + 48);
      for (let i = 1; i < section.length; i++) {
        const [[a, za], [b, zb]] = [section[i - 1], section[i]];
        g.panel(f, [x, s * a, za], [end, s * a, za], [end, s * b, zb], [x, s * b, zb], white, MAT_STEEL);
      }
    }
    // Piers: W2 on the island's rock, E2 in the bay.
    for (const [x, w, d, low] of [[SAS.west, 7, 10, -2], [SAS.east + 6, 7.5, 13, -2]]) {
      g.frustum(f, x, s * 21.5, w, d, low, w, d + 5, deck - 4.7, concrete, MAT_STONE);
      if (x > 100) g.box(f, x, s * 21.5, 19, 25, -2, 3.4, concrete, MAT_STONE, seam);
    }
    cable(g, ax, s);
    lanes[s > 0 ? 0 : 1].reduce((d, b, i, all) => {
      // Posts stand where the road shader pools their light, every 52 metres.
      const a = all[Math.max(0, i - 1)];
      const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const turn = g.frame(...g.lngLatAt(f, 0, 0), ax.geoDeg + (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI);
      for (let at = Math.ceil((d - 26) / 52) * 52 + 26; at < d + run; at += 52) {
        const [x, y, z] = a.map((v, k) => v + ((b[k] - v) * (at - d)) / run);
        const post = { ...turn, ...place(g, f, x, y) };
        for (const e of signs) mast(g, post, [0, e * 11.6, z + 0.9], -e, 10, white);
      }
      return d + run;
    }, 0);
  }
  // The cable turns under the west end from one deck to the other.
  g.strutLngLat(ax.at(SAS.west - 7, -34, deck - 3), ax.at(SAS.west - 7, 34, deck - 3), 0.6, white, MAT_STEEL);

  bikePath(g, f, lanes[1]);
  vistaPoint(g, f);
}

const place = (g: GeoBuilder, f: LocalFrame, x: number, y: number) => {
  const [lng, lat] = g.lngLatAt(f, x, y);
  return { lng, lat };
};

/** Half of the single cable, from the tower's head out to one edge of the road. */
function cable(g: GeoBuilder, ax: Axis, s: number) {
  const { tower: xt, west, east, deck, top } = SAS;
  const edge = 35.2;
  for (const [end, steps, straight] of [[east, 38, 0.2], [west, 18, 0.55]]) {
    let last = ax.at(xt, s * 1.5, top);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      const x = xt + (end - xt) * t;
      // The ropes pull the cable out to the edges long before it comes down.
      const y = s * (edge - (edge - 1.5) * u ** 1.7);
      const z = deck + 1.4 + (top - deck - 1.4) * (straight * u + (1 - straight) * u * u);
      const p = ax.at(x, y, z);
      g.strutLngLat(last, p, 0.56, white, MAT_STEEL);
      g.lineLngLat(last, p, white, 0.8);
      if (z > deck + 3 && i < steps) g.lineLngLat(p, ax.at(x, s * edge, deck - 0.6), white, 0.62);
      last = p;
    }
    if (end === west) g.strutLngLat(last, ax.at(west - 7, s * 34, deck - 3), 0.56, white, MAT_STEEL);
  }
}

function whiteTower(g: GeoBuilder, f: LocalFrame) {
  const x0 = SAS.tower, foot = 3.4, head = 152;
  g.box(f, x0, 0, 30, 24, -2, 1.6, concrete, MAT_STONE, seam);
  g.box(f, x0, 0, 21, 18, 1.6, foot, concrete, MAT_STONE, seam);
  const size = (z: number) => {
    const t = (z - foot) / (head - foot);
    return { x: 5.6 - 1.7 * t, y: 6.9 - 2.3 * t, gap: 1.25 - 0.4 * t };
  };
  /** One shaft: a pentagon, square to the middle and cut away outside. */
  const shaft = (z: number, sx: number, sy: number): Vec3[] => {
    const { x, y, gap } = size(z);
    return [
      [gap, gap], [x, gap], [x, gap + (y - gap) * 0.55], [gap + (x - gap) * 0.45, y], [gap, y],
    ].map(([u, v]): Vec3 => [x0 + sx * u, sy * v, z]);
  };
  const levels = 14;
  for (let k = 0; k < levels; k++) {
    const [lo, hi] = [k, k + 1].map((i) => foot + ((head - foot) * i) / levels);
    // Lamps on the water and on the deck wash the shafts and fade upwards.
    const mid = (lo + hi) / 2;
    const wash = 0.82 + 0.4 * Math.exp(-mid / 16) + 0.42 * Math.exp(-Math.max(0, mid - 52) / 34) * (mid > 46 ? 1 : 0);
    const paint = white.map((c, i) => c * wash * [1.02, 1, 0.95][i]) as RGB;
    for (const sx of signs) for (const sy of signs) {
      const [a, b] = [shaft(lo, sx, sy), shaft(hi, sx, sy)];
      for (let i = 0; i < 5; i++) {
        const j = (i + 1) % 5;
        // Keep the faces turned outwards on all four shafts.
        if (sx * sy > 0) g.panel(f, a[i], a[j], b[j], b[i], paint, MAT_STEEL);
        else g.panel(f, a[j], a[i], b[i], b[j], paint, MAT_STEEL);
      }
    }
  }
  // Twenty levels of shear links, and eight braces that close the cross.
  for (let i = 0; i < 28; i++) {
    const z = 10 + i * 5.05, brace = i % 7 === 0 || i % 7 === 4;
    const { x, y, gap } = size(z);
    const link: RGB = brace ? white : [0.7, 0.74, 0.8];
    const h = brace ? 1.7 : 1.1;
    for (const s of signs) {
      g.box(f, x0, s * (gap + (y - gap) * (brace ? 0.5 : 0.46)), gap * 2 + 0.7, (y - gap) * (brace ? 0.8 : 0.4), z, z + h, link, MAT_STEEL);
      g.box(f, x0 + s * (gap + (x - gap) * (brace ? 0.5 : 0.46)), 0, (x - gap) * (brace ? 0.6 : 0.4), gap * 2 + 0.7, z + 0.2, z + h + 0.2, link, MAT_STEEL);
    }
  }
  // The head: a grillage over the four shafts, and the saddle under its cap.
  g.box(f, x0, 0, 8.6, 10, head, head + 1.5, white, MAT_STEEL);
  g.frustum(f, x0, 0, 7.6, 8.4, head + 1.5, 6.6, 6, 160, white, MAT_STEEL);
  g.box(f, x0, 0, 0.6, 0.6, 160, 161, beacon, MAT_EMISSIVE);
}

/** The Alexander Zuckermann path, hung off the south edge of the eastbound deck. */
function bikePath(g: GeoBuilder, f: LocalFrame, road: Vec3[]) {
  const path: Point[] = [
    [-396.6, -114.5], [-341.4, -97], [-264.4, -71.9], [-216, -59.1], [-149.7, -47.7], [-87.4, -40.7],
    [-44.3, -37.5], [1, -36.8], [27.6, -39.8], [77.7, -38.9], [330, -38.9], [555.8, -38.9], [604.5, -41.8], [635.5, -38], [681.6, -40.1],
    [740.1, -46.8], [796.2, -56.2], [851.9, -68.8], [907.2, -84.6], [961.2, -103.2], [1013.6, -124.5],
    [1038.3, -135.8], [1723.3, -461.1], [2388, -777.1], [2492.1, -828.3], [2596.6, -882.1], [2696.4, -936.6], [2821, -1007.6],
  ];
  const height = (x: number) => {
    const i = Math.max(1, road.findIndex((p) => p[0] >= x));
    const [a, b] = [road[i - 1], road[i]];
    return a[2] + ((b[2] - a[2]) * (x - a[0])) / (b[0] - a[0]) + 0.35;
  };
  const edges = path.map(([x, y], i) => {
    const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, ny] = [-(b[1] - a[1]) / n, (b[0] - a[0]) / n];
    return (off: number, dz: number): Vec3 => [x + nx * off, y + ny * off, height(x) + dz];
  });
  const tan: RGB = [0.58, 0.56, 0.52];
  for (let i = 1; i < edges.length; i++) {
    const [a, b] = [edges[i - 1], edges[i]];
    const strip = (o1: number, z1: number, o2: number, z2: number, color: RGB, mat = MAT_STEEL) =>
      g.panel(f, a(o1, z1), b(o1, z1), b(o2, z2), a(o2, z2), color, mat);
    strip(-2.3, 0, 2.3, 0, tan, MAT_STONE);
    strip(-2.3, 0, -1.6, -1.1, white);
    strip(-1.6, -1.1, 2.3, -1.1, white);
    for (const o of [-2.3, 2.3]) {
      strip(o, 1.25, o, 1.4, white);
      strip(o, 0.6, o, 0.7, white);
    }
    // Lights in the outer rail keep the path lit without blinding the drivers.
    strip(-2.1, 1.12, -2.1, 1.2, daylight, MAT_EMISSIVE);
  }
}

/** Pier E2 of the bridge of 1936, kept as a lookout, and the walk out to it. */
function vistaPoint(g: GeoBuilder, f: LocalFrame) {
  const deck: Point[] = [[138, -74.6], [140.4, -64.6], [142.3, -63.6], [151.6, -66.1], [152.5, -67.7], [144.5, -100.5], [143, -101.7], [133.7, -99.1], [132.5, -97.2], [136.6, -80.5]];
  const walk: Point[] = [[105.2, -66.9], [137.3, -74.5], [136.2, -79.9], [103.9, -72.3]];
  g.prism(f, deck, -3, 5.6, concrete, MAT_STONE, [0.6, 0.59, 0.56], MAT_STONE);
  g.prism(f, walk, 4.6, 5.3, concrete, MAT_STONE, [0.6, 0.59, 0.56], MAT_STONE);
  for (const ring of [deck, walk]) {
    ring.forEach(([x, y], i) => {
      const [u, v] = ring[(i + 1) % ring.length];
      if ((ring === walk && i % 2) || (ring === deck && i === 9)) return;
      const z = ring === deck ? 5.6 : 5.3;
      for (const [lo, hi] of [[0.55, 0.62], [1.02, 1.12]])
        g.panel(f, [x, y, z + lo], [u, v, z + lo], [u, v, z + hi], [x, y, z + hi], truss, MAT_STEEL);
      const n = Math.max(1, Math.round(Math.hypot(u - x, v - y) / 2.4));
      for (let k = 0; k < n; k++)
        g.box(f, x + ((u - x) * k) / n, y + ((v - y) * k) / n, 0.09, 0.09, z, z + 1.1, truss, MAT_STEEL);
    });
  }
  for (const [x, y] of [[144, -72], [143, -84], [140, -95]]) {
    g.box(f, x, y, 3.2, 0.7, 5.7, 6.1, [0.46, 0.33, 0.22]);
    g.box(f, x, y - 3, 2.2, 1.2, 5.7, 6.25, concrete, MAT_STONE, [0.24, 0.36, 0.2], MAT_FOLIAGE);
  }
}
