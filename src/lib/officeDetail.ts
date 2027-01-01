import { foundrySquare, howardPoint } from "./foundrySquare";
import { TOWNSEND, townsendPoint } from "./townsend";
import { BATTERY_WORKS, PLOW_WORKS, MINNA, SECOND, MONADNOCK, PHELAN, windowBays } from "./officeFronts";
import { secondFacade, blendedBrick } from "./secondDetail";
import { marketFacade, bungalow, buffBrick, lantern } from "./marketDetail";
import { brannanFacade, brannanRoof } from "./brannanDetail";
import earcut, { flatten } from "earcut";
import type { Point, Site } from "./catalog";
import { facadeGrid } from "./colors";
import { carveParts } from "./carve";
import { curves, joins, remains } from "./curves";
import { clear } from "./roofs";
import { polygonCentroid } from "./terrain";
import { SCULPTED_MONUMENT_BUILDING_IDS, WRAPPED } from "./sculpted";
import { character, DRESSED, isDrawn } from "./character";
import { bowedFacade, hoodFacade, layeredFacade, realFacade, wallColors } from "./realWalls";
import { foldingPanels, thirdStreet } from "./thirdStreet";

export { officeGlass } from "./glass";

export type RGB = [number, number, number];
export type Vertex = [number, number, number];
export type Paint = (point: Vertex, color: RGB, shade?: number) => void;
export type Box = {
  (u: number, v: number, width: number, depth: number, base: number, top: number, color: RGB): void;
  point: (u: number, v: number, z: number) => Vertex;
};
/** Above any storey: a lit floor's light does not reach the roof or the plaza. */
const UNLIT = 1e4;
const clay: RGB = [0.82, 0.39, 0.25];
const zinc: RGB = [0.56, 0.62, 0.69];
const graphite: RGB = [0.16, 0.2, 0.26];
const bronze: RGB = [0.67, 0.5, 0.34];
const copper: RGB = [0.66, 0.52, 0.36];
const soffit: RGB = [1, 0.8, 0.5];

// The 1910 concrete building on Minna has three transomed doorways,
// three large aluminum windows and a stepped stucco parapet.
// https://sfplanninggis.org/docs/DPRForms/3722058.pdf
function minnaFront(box: Box, span: number, base: number, roof: number) {
  const stucco: RGB = [0.92, 0.88, 0.81];
  const aluminum: RGB = [0.29, 0.28, 0.27];
  const bay = span / 3;
  const center = span / 2;
  const sill = (roof + base) / 2 + 0.58;
  // Break the sidewalk into concrete panels with a raised curb and
  // short bollards on either side of the central doors.
  const paving: RGB = [0.34, 0.35, 0.38];
  const path = base + 0.26;
  box(center, 1.31, span + 1.2, 2.16, base - 0.5, path - 0.04, graphite);
  for (let slab = 0; slab < 9; slab++) {
    const step = (span + 1.2) / 9;
    box((slab + 0.5) * step - 0.6, 1.25, step - 0.024, 1.98, path - 0.04, path, paving);
  }
  box(center, 2.33, span + 1.2, 0.16, base, path + 0.012, zinc);
  for (const side of [-1, 1]) {
    const post = center + side * 1.3;
    box(post, 1.98, 0.14, 0.14, path, path + 0.91, graphite);
    box(post, 1.98, 0.15, 0.15, path + 0.71, path + 0.78, soffit);
    box(post, 1.98, 0.16, 0.16, path + 0.91, path + 0.96, zinc);
  }
  box(center, 0, span, 0.96, base + 4.25, sill, stucco);
  box(center, 0, span, 0.96, roof - 1.23, roof + 0.39, stucco);
  box(center, 0, span, 1.05, roof + 0.39, roof + 0.54, zinc);
  for (const side of [-1, 1]) {
    const end = center + side * (center - 0.46);
    box(end, 0, 0.92, 0.97, roof + 0.54, roof + 0.83, stucco);
    box(end, 0, 1.05, 1.08, roof + 0.83, roof + 0.91, zinc);
    const pipe = center + side * (center + 0.03);
    box(pipe, 0.57, 0.11, 0.14, path, roof + 0.16, zinc);
    for (let z = path + 0.82; z < roof; z += 2.3)
      box(pipe, 0.56, 0.16, 0.22, z, z + 0.055, aluminum);
  }
  for (let k = 0; k <= 3; k++) {
    const u = k * bay;
    box(u, 0.02, 0.91, 0.94, base, base + 4.25, stucco);
    box(u, 0.02, 0.94, 0.98, base, base + 1.08, graphite);
    box(u, 0.02, 0.91, 0.94, sill, roof - 1.23, stucco);
    if (k === 3) break;
    const mid = u + bay / 2;
    const width = bay - 0.91;
    box(mid, 0.31, width, 0.35, base + 2.72, base + 2.94, stucco);
    box(mid, 0.4, width, 0.33, sill - 0.09, sill + 0.05, zinc);
    for (const side of [-1, 1]) {
      const bar = mid + side * bay / 6;
      box(bar, 0.27, 0.08, 0.12, base, base + 4.25, aluminum);
      box(bar, 0.27, 0.09, 0.16, sill, roof - 1.23, aluminum);
      box(mid + side * 0.33, 0.33, 0.05, 0.11, base + 0.9, base + 1.62, bronze);
    }
    for (let row = 1; row <= 2; row++) {
      const bar = sill + row * (roof - 1.23 - sill) / 3;
      box(mid, 0.3, width, 0.11, bar, bar + 0.07, aluminum);
    }
    if (k === 0) {
      for (let column = 1; column < 15; column++) {
        const x = mid + width * (column / 15 - 0.5);
        box(x, 0.38, 0.028, 0.04, sill, roof - 2.37, zinc);
      }
      for (let z = sill + 0.34; z < roof - 2.37; z += 0.34)
        box(mid, 0.38, width, 0.056, z, z + 0.028, zinc);
      for (let row = 0; row < 8; row++) {
        const z = roof - 1.37 - 0.14 * row;
        box(mid, 0.36, width, 0.16, z, z + 0.085, graphite);
      }
    }
    box(mid, 0.61, 0.54, 0.36, base + 4.46, base + 4.55, graphite);
    box(mid, 0.69, 0.41, 0.16, base + 4.37, base + 4.46, lantern);
  }
}

/** Models that bring their own walls, and up to what height: oneMontgomery.ts, gapBase.ts. */
const MODELLED: Record<string, number> = { "b-1-montgomery-st": Infinity, "b-2-folsom-st": 9.2, "b-350-mission-st": 15.3, "b-680-folsom-st": 9.34 };

// The close-up mesh lives in the same metre grid as the surrounding blocks.
// Only the inspected address needs these solids. The footprint and
// setbacks come from the same geometry as the main map.
export function addOfficeDetail(
  vertices: number[],
  site: Site,
  local: (point: number[]) => Point,
  ground?: (lng: number, lat: number) => number,
  lit = true,
) {
  if (SCULPTED_MONUMENT_BUILDING_IDS.has(site.id)) return;
  const { height, floors, storey } = facadeGrid(site);
  const parts = carveParts(site.id,
    site.massing ??
    (site.footprint.type === "Polygon"
      ? [site.footprint.coordinates]
      : site.footprint.coordinates
    ).map((polygon) => ({ polygon, base: 0, top: height })));
  const foundry = foundrySquare.get(site.id);
  const townsend = site.id === TOWNSEND;
  const brannan = site.id === BATTERY_WORKS || site.id === PLOW_WORKS;
  const market = site.id === MONADNOCK || site.id === PHELAN;
  // Everything without drawings of its own is built from what is known of it.
  const own = isDrawn(site.id) ? undefined : character(site);
  const colors = own && wallColors(own);
  /** Its lowest storeys, where they are faced with another stone. */
  const plinth = own?.base && wallColors({ ...own, wall: own.base[0] });
  const bricks = own && ["loft", "palazzo", "serrated"].includes(own.kind)
    ? [colors, plinth].flatMap((paint) => paint && paint.stone[0] > paint.stone[2] * 1.4 ? [paint.stone] : []) : [];
  const modelled = WRAPPED.has(site.id) ? Infinity : MODELLED[site.id] ?? 0;
  const commons = thirdStreet.get(site.id);
  const frame: RGB = commons ? copper : zinc;
  const trim: RGB = commons ? bronze : [0.74, 0.8, 0.86];

  // The street the walls' floors are counted from, for the light on them.
  let grade = UNLIT;
  function vertex([x, y, z]: Vertex, color: RGB, shade = 1) {
    if (color === lantern) shade = 1;
    vertices.push(
      x,
      y,
      z,
      color[0] * shade,
      color[1] * shade,
      color[2] * shade,
      color === blendedBrick || color === clay || color === buffBrick || bricks.includes(color) ? -5 : color === lantern ? -7 : -2,
      lit ? grade : UNLIT,
    );
  }

  // Local dimensions run along and across an edge of the building.
  function axis(x: number, y: number, angle: number): Box {
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    const point = (u: number, v: number, z: number): Vertex => [
      x + u * cos - v * sin,
      y + u * sin + v * cos,
      z,
    ];
    function box(
      u: number,
      v: number,
      w: number,
      d: number,
      base: number,
      top: number,
      color: RGB,
    ) {
      const a = point(u - w / 2, v - d / 2, top),
        b = point(u + w / 2, v - d / 2, top);
      const c = point(u + w / 2, v + d / 2, top),
        e = point(u - w / 2, v + d / 2, top);
      for (const p of [a, b, c, c, e, a]) vertex(p, color);
      for (const [l, r] of [
        [a, b],
        [b, c],
        [c, e],
        [e, a],
      ]) {
        const slope =
          ((r[0] - l[0]) * 0.45 + (r[1] - l[1]) * 0.89) /
          Math.hypot(r[0] - l[0], r[1] - l[1]);
        const shade = 0.6 + slope * 0.22;
        const lb: Vertex = [l[0], l[1], base],
          rb: Vertex = [r[0], r[1], base];
        for (const p of [lb, rb, r, r, l, lb]) vertex(p, color, shade);
      }
    }
    return Object.assign(box, { point });
  }

  // Folded metal eaves shelter the upper floors at First & Howard.
  function canopy(outer: Point[], roof: number) {
    const [[x, y], [x1, y1], , [x2, y2]] = outer;
    const width = Math.hypot(x1 - x, y1 - y);
    const depth = Math.hypot(x2 - x, y2 - y);
    function point(u: number, v: number, lift: number): Vertex {
      return [
        x + (u * (x1 - x)) / width + (v * (x2 - x)) / depth,
        y + (u * (y1 - y)) / width + (v * (y2 - y)) / depth,
        roof + lift,
      ];
    }
    const seams = [
      -1.65,
      depth * 0.21,
      depth * 0.48,
      depth * 0.69,
      depth + 1.65,
    ];
    const rise = [0.27, 2.48, 0.32, 2.21, 0.29];
    const panels = Math.round(width / 3.25);
    for (let i = 1; i < seams.length; i++) {
      const shade = i % 2 ? 0.78 : 0.54;
      const left = (u: number) => point(u, seams[i - 1], rise[i - 1]);
      const right = (u: number) => point(u, seams[i], rise[i]);
      for (let j = 0; j < panels; j++) {
        const u = -1.6 + ((width + 3.2) * j) / panels;
        const end = -1.6 + ((width + 3.2) * (j + 1)) / panels;
        const a = left(u),
          b = left(end),
          c = right(end),
          d = right(u);
        for (const p of [a, b, c, c, d, a])
          vertex(p, trim, shade * (j % 2 ? 1 : 0.97));
        const l = left(u + 0.075),
          r = right(u + 0.075);
        for (const [x, y, z] of [a, l, r, r, d, a])
          vertex([x, y, z + 0.025], graphite);
      }
      for (const u of [-1.6, width + 1.6]) {
        const a = left(u),
          b = right(u);
        const c = point(u, seams[i], 0.04),
          d = point(u, seams[i - 1], 0.04);
        for (const p of [a, b, c, c, d, a]) vertex(p, graphite);
        const lip = u + Math.sign(u) * 0.035;
        const e = left(lip),
          f = right(lip);
        const g = point(lip, seams[i], rise[i] - 0.16);
        const h = point(lip, seams[i - 1], rise[i - 1] - 0.16);
        for (const p of [e, f, g, g, h, e]) vertex(p, trim);
      }
    }
  }

  function planter(
    box: ReturnType<typeof axis>,
    u: number,
    v: number,
    z: number,
  ) {
    box(u, v, 2.7, 2.7, z, z + 0.52, zinc);
    box(u, v, 2.44, 2.44, z + 0.52, z + 0.67, [0.15, 0.29, 0.13]);
  }

  function townsendPlaza(z: number) {
    const [x, y] = local(townsendPoint(0, 0));
    const box = axis(x, y, Math.PI / 4);
    // The pavement climbs almost a metre from the building centroid.
    // Follow the street grade instead of burying the paving under the road.
    const grade = (u: number, v: number) =>
      Math.max(z, ground?.(...townsendPoint(u, v)) ?? z);
    const court = grade(-15, 48);
    // The passage widens into a garden court behind the street wing.
    box(-17, 46.3, 27, 7.4, z, court + 0.24, trim);
    for (let u = -37; u < 47; u += 4) {
      const paving = grade(u, 53) + 0.24;
      box(u, 52.5, 4, 5, z, paving, trim);
      box(u, 52.5, 0.54, 5, paving, paving + 0.02, zinc);
    }
    for (const u of [-28, -20, -12, -5]) {
      planter(box, u, 44.5, court + 0.24);
      box(u, 46.3, 3.2, 0.62, court + 0.24, court + 0.71, bronze);
    }
    for (let u = 2; u < 44; u += 4.6) {
      box(u, 54, 0.72, 0.72, z + 0.12, z + 4, clay);
      box(u, 51, 0.52, 6.7, z + 4, z + 4.46, graphite);
      box(u, 51, 0.13, 3.3, z + 3.91, z + 4, soffit);
    }
    // The sidewalk follows the front edge.
    const paving: RGB = [0.41, 0.42, 0.43];
    for (let i = 0; i < 32; i++) {
      const v = -9.6 + (i + 0.5) * 1.75;
      const curb = grade(49, v) + 0.23;
      box(47.96, v, 4.6, 1.75, z, curb, paving);
      box(50.24, v, 0.18, 1.75, z, curb + 0.05, zinc);
      box(47.96, v + 0.84, 4.45, 0.05, curb, curb + 0.02, graphite);
    }
  }

  // 510 Townsend's fifth-floor deck lies behind the upper glass volume.
  // A lawn runs between stepped seating and an open steel pergola.
  function townsendDeck(z: number) {
    const box = axis(...local(townsendPoint(0, 0)), Math.PI / 4);
    box(-14, 16, 12, 34, z, z + 0.14, [0.25, 0.46, 0.2]);
    for (let step = 0; step < 4; step++) {
      const top = z + 0.41 + step * 0.36;
      box(-20.6 - step, 17, 1, 26, z, top, bronze);
      box(-20.13 - step, 17, 0.08, 25.9, top - 0.1, top - 0.04, soffit);
    }
    for (const u of [-7.4, -1.5]) {
      for (const v of [2, 10, 18, 26])
        box(u, v, 0.16, 0.16, z, z + 3.4, graphite);
      box(u, 14, 0.23, 24.4, z + 3.4, z + 3.64, graphite);
    }
    for (let i = 0; i <= 32; i++)
      box(-4.45, 2 + i * 0.75, 6.4, 0.24, z + 3.64, z + 3.89, zinc);
    // Cables and pendants span the lawn opposite the pergola.
    for (const v of [2, 10, 18, 26]) {
      box(-24, v, 0.11, 0.11, z, z + 3.55, graphite);
      box(-15.7, v, 16.6, 0.045, z + 3.5, z + 3.55, graphite);
      for (let i = 1; i < 10; i++) {
        const u = -24 + 1.66 * i;
        box(u, v, 0.24, 0.24, z + 3.08, z + 3.5, graphite);
        box(u, v, 0.25, 0.25, z + 2.93, z + 3.08, soffit);
      }
    }
    for (let v = 4; v < 26; v += 4) {
      box(-4.45, v, 3.4, 1.3, z, z + 0.88, bronze);
      for (const side of [-1, 1])
        box(-4.45, v + side, 3.35, 0.44, z, z + 0.49, trim);
    }
    for (const u of [-27, -20, -13, -6]) {
      planter(box, u, 37, z);
      planter(box, u, -4, z);
    }
    for (let v = 2; v < 33; v += 6) planter(box, -27, v, z);
  }

  // The mezzanine roof pitches down toward Townsend. Its standing seams
  // follow the fall, with a dark fascia and a thin zinc drip edge.
  function pitchedRoof(outer: Point[], roof: number) {
    const [a, b, c, d] = outer;
    const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const depth = Math.hypot(d[0] - a[0], d[1] - a[1]);
    const corner = (u: number, v: number, lift = 0): Vertex => [
      a[0] + (b[0] - a[0]) * u + (c[0] - b[0]) * v,
      a[1] + (b[1] - a[1]) * u + (c[1] - b[1]) * v,
      roof + 1.95 - u * 1.51 + lift,
    ];
    const left = -1.45 / width;
    const right = 1 - left;
    const back = -1.45 / depth;
    const front = 1 - back;
    // Filter the standing seams in the fragment shader. Narrow strips of
    // geometry shimmer and disappear when a panel is only a few pixels wide.
    const sheet = (u: number, v: number) =>
      vertices.push(...corner(u, v), u * width, v * depth, 0, -6, 0);
    sheet(left, back);
    sheet(right, back);
    sheet(right, front);
    sheet(right, front);
    sheet(left, front);
    sheet(left, back);
    // Raised louvered equipment enclosure at the high end of the slope.
    const box = axis(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
    box(6, 17, 10, 21, roof + 0.1, roof + 3.7, graphite);
    for (let i = 0; i < 9; i++) {
      const z = roof + 1.65 + i * 0.24;
      box(6, 17, 10.28, 21.28, z, z + 0.073, zinc);
    }
    box(6, 17, 10.6, 21.6, roof + 3.7, roof + 3.88, zinc);
    for (let i = -2; i <= 2; i++) {
      const v = 17 + i * 3.87;
      box(6, v, 8.6, 3.42, roof + 3.88, roof + 4, graphite);
      for (let j = -3; j <= 3; j++)
        box(6 + j * 1.15, v, 0.95, 3.18, roof + 4, roof + 4.05, [0.2, 0.29, 0.38]);
    }
    const rim = [corner(left, back), corner(right, back), corner(right, front), corner(left, front)];
    for (const [i, p] of rim.entries()) {
      const q = rim[(i + 1) % 4];
      const low: Vertex = [p[0], p[1], roof + 0.12];
      const bottom: Vertex = [q[0], q[1], roof + 0.12];
      for (const point of [p, q, bottom, bottom, low, p]) vertex(point, graphite);
    }
  }

  function plaza(base: number) {
    if (!foundry) return;
    const { lobby, plazaDepth, west } = foundry;
    const box = axis(...local(howardPoint(...lobby)), Math.PI / 4);
    const sign = -Math.sign(lobby[1]);
    const width = west < 0 ? 11.7 : 19;
    // Paving, warm lobby glazing and the projecting steel and glass awning.
    box(
      0,
      (sign * plazaDepth) / 2,
      width,
      plazaDepth,
      base - 0.45,
      base + 0.16,
      [0.37, 0.4, 0.46],
    );
    for (let panel = -3; panel <= 3; panel++) {
      const u = panel * 1.15;
      box(u, sign * 0.82, 1.05, 0.15, base + 0.17, base + 4, [0.97, 0.7, 0.41]);
      box(
        u,
        sign * 0.94,
        0.94,
        0.14,
        base + 0.27,
        base + 3.35,
        [0.56, 0.46, 0.34],
      );
    }
    box(0, sign * 2.4, 10.7, 5.2, base + 4, base + 4.24, graphite);
    box(0, sign * 2.5, 10.2, 4.9, base + 4.24, base + 4.33, [0.37, 0.55, 0.65]);
    box(0, sign * 5, 10.5, 0.1, base + 3.83, base + 4, soffit);
    for (const side of [-1, 1]) {
      box(side * 4.7, sign * 4, 0.2, 0.2, base + 0.16, base + 4, trim);
      for (let v = 7.6; v < plazaDepth - 1.6; v += 5.6) {
        const x = side * (width / 2 - 1.7);
        planter(box, x, sign * v, base + 0.16);
        box(
          x - side * 1.53,
          sign * v,
          0.43,
          2.7,
          base + 0.17,
          base + 0.59,
          bronze,
        );
        box(
          x - side * 1.53,
          sign * v,
          0.29,
          2.65,
          base + 0.59,
          base + 0.68,
          soffit,
        );
      }
    }
  }

  // The public court is uphill from the building centroid.
  const pavement = site.id === SECOND ? ground?.(-122.39724, 37.78614) : undefined;
  const tallest = parts.reduce((a, b) => (a.top >= b.top ? a : b));
  for (const part of parts) {
    const altitude = ground?.(...polygonCentroid(part.whole ?? part.polygon)) ?? 0;
    const base = altitude + part.base;
    grade = altitude;
    const roof = altitude + Math.max(part.top, part.base + 3);
    const rings = part.polygon.map((ring) => ring.map(local));
    const outer = rings[0];
    let widest = 0,
      angle = 0;
    let entrance: ReturnType<typeof axis> | undefined;
    const runs = part.whole ? remains(part.whole[0].map(local), outer)
      : own && joins(own.kind) ? curves(outer) : undefined;
    for (let i = 1; i < outer.length; i++) {
      const [x, y] = outer[i - 1];
      const dx = outer[i][0] - x,
        dy = outer[i][1] - y;
      const span = Math.hypot(dx, dy);
      const run = runs?.[i - 1];
      if (span < 0.4 && !(run && run.total > 2.4 && span)) continue;
      if (part.whole && !run) continue;
      const heading = Math.atan2(dy, dx);
      if (span > widest) {
        widest = span;
        angle = heading;
        entrance = axis(x, y, heading);
      }
      const box = axis(x, y, heading);
      if (site.id === SECOND) {
        secondFacade(box, vertex, i, span, base, roof, part === tallest, storey, pavement ?? altitude);
        continue;
      }
      if (site.id === MINNA) {
        if (span > 13 && dx > 0 && dy < 0) minnaFront(box, span, base, roof);
        else box(span / 2, 0, span, 0.61, base, roof + 0.42, trim);
        continue;
      }
      if (market) {
        if (part === tallest) {
          const phelan = site.id === PHELAN;
          const mainFront = phelan ? span > 95 : span > 40 && dx < 0 && dy > 0;
          const corner = phelan && span < 2.4 && dy < 0;
          marketFacade(site.id, box, vertex, span, base, roof, floors, mainFront, corner);
          if (phelan && mainFront) {
            // Bisect the 36 degree junction of Market and O'Farrell.
            const [tipX, tipY] = box.point(span + 1, -2, 0);
            grade = UNLIT;
            bungalow(axis(tipX, tipY, heading - 0.4 * Math.PI), roof, vertex, axis);
            grade = altitude;
          }
        } else if (span > 4) {
          box(span / 2, 0, span, 0.86, roof - 0.25, roof + 0.7, trim);
          for (let floor = 1; floor * storey < roof - base; floor++) {
            const sill = base + floor * storey;
            box(span / 2, 0, span, 0.76, sill - 0.4, sill + 0.48, zinc);
          }
        }
        continue;
      }
      if (brannan) {
        const front = site.id === BATTERY_WORKS
          ? span > 80 && dy < 0
          : span > 40 && span < 44 && dy > 0;
        brannanFacade(site.id, box, span, base, roof, floors, front);
        if (front) {
          grade = UNLIT;
          brannanRoof(site.id, box, roof, vertex);
          grade = altitude;
        }
        continue;
      }
      if (townsend) {
        const iron: RGB = [0.13, 0.16, 0.2];
        const podium = part.base === 0;
        // Deep brick reveals on the five-storey base. The corner facing
        // the freeway is a continuous strip of steel-framed glazing.
        const front = podium && span > 54 && span < 57;
        const width = front ? span - 11 : span;
        const bays = Math.max(1, Math.round(width / 4.8));
        const color = podium ? clay : iron;
        box(span / 2, 0, span, 0.65, roof, roof + 0.34, iron);
        if (span < 3) continue;
        for (let k = 0; k <= bays; k++)
          box((k * width) / bays, 0, podium ? 0.91 : 0.17, 1.34, base, roof, color);
        const panes = Math.round(span / 1.2);
        for (let k = 0; k <= panes; k++)
          box((k * span) / panes, 0, 0.085, 0.3, base, roof, iron);
        for (let z = base + storey; z <= roof + 0.01; z += storey) {
          if (!front || z > base + storey)
            box(width / 2, 0, width, 1.24, z - 0.77, z, color);
          box(span / 2, 0, span, 0.34, z - 1.53, z - 1.44, iron);
        }
        if (front) {
          // Steel and glass entry canopy, door reveals and warm downlights.
          const canopy = width * 0.5;
          box(canopy, 1.6, 14.7, 3.2, base + 3.8, base + 4.03, iron);
          box(canopy, 3.2, 14.6, 0.11, base + 3.72, base + 3.83, soffit);
          for (let k = -3; k <= 3; k++) {
            box(canopy + k * 2.35, 1.61, 0.14, 3.34, base + 3.56, base + 3.81, zinc);
            box(canopy + k * 2.35, 2.91, 0.24, 0.35, base + 3.51, base + 3.56, soffit);
          }
          for (const sign of [-1, 1]) {
            box(canopy + sign * 1.52, 0.63, 0.14, 0.58, base, base + 3.8, bronze);
            box(canopy + sign * 0.18, 0.36, 0.08, 0.09, base + 0.77, base + 1.94, zinc);
          }
          // The seven-storey glass stair bay interrupts the brick at I-280.
          const core = span - 5.5;
          const cap = base + height;
          const steel: RGB = [0.58, 0.65, 0.72];
          const light: RGB = [0.47, 0.86, 1];
          box(core, -3.4, 10.94, 7.1, roof, cap, [0.19, 0.29, 0.42]);
          for (let k = -4; k <= 4; k++)
            box(core + k * 1.21, 0.33, 0.1, 0.39, base, cap, iron);
          for (let k = 0; k < 2; k++) {
            const sill = roof + k * storey;
            box(core, 0.31, 11, 0.46, sill, sill + 0.3, iron);
            box(core, 0.21, 10.9, 0.08, sill + 3.02, sill + 3.34, light);
            for (let j = 0; j < 5; j++)
              box(core - 4.4 + j * 2.2, 0.2, 1.86, 0.08, sill + 0.53, sill + 2.76, [0.26, 0.43, 0.61]);
          }
          box(span - 0.3, -3.46, 0.66, 7.74, base, cap + 0.73, steel);
          box(core, -3.4, 11.19, 7.77, cap, cap + 0.64, steel);
          box(core, 0.49, 11.2, 0.13, cap - 0.17, cap + 0.14, light);
        }
        if (!podium && part !== tallest)
          box(span / 2, 0, span + 2.7, 2.8, roof + 0.34, roof + 0.54, graphite);
        continue;
      }
      if (foundry) {
        if (span < 3) continue;
        const bays = Math.round(span / 4.2);
        const upper = part === tallest;
        for (let k = 0; k <= bays; k++) {
          const u = ((k + 0.03) * span) / (bays + 0.06);
          box(u, 0, 0.17, 0.86, base, roof, zinc);
          if (!upper) box(u, 0, 0.39, 1.36, base, base + 2 * storey, trim);
        }
        for (let floor = 1; floor <= floors; floor++) {
          const z = altitude + floor * storey;
          if (z <= base + 0.5 || z > roof + 0.01) continue;
          box(span / 2, 0, span, 1.36, z - 0.27, z - 0.09, trim);
          if (!upper)
            box(
              span / 2,
              0,
              span,
              1.15,
              z - 1.16,
              z - 0.96,
              [0.24, 0.46, 0.47],
            );
        }
        if (!upper) {
          box(span / 2, 0, span, 0.28, roof, roof + 0.24, zinc);
          box(span / 2, 0, span, 0.12, roof + 1, roof + 1.085, trim);
          for (let k = 0; k <= bays; k++)
            box((k * span) / bays, 0, 0.07, 0.14, roof + 0.24, roof + 1, zinc);
        }
        continue;
      }
      if (DRESSED.has(site.id)) continue;
      if (own?.kind === "hoods") {
        hoodFacade(colors!, box, vertex, span, windowBays(span, site.id), roof, altitude, storey, floors);
        continue;
      }
      if (own?.kind === "bowed") {
        bowedFacade(colors!, box, vertex, span, roof, altitude, storey, floors);
        continue;
      }
      if (own) {
        const wall = (paint: typeof colors, lo: number, hi: number) =>
          realFacade(own, paint!, box, span, lo, hi, altitude, storey, floors, part === tallest && hi === roof, run, part.open);
        const split = altitude + (own.base?.[1] ?? 0) * storey;
        const foot = Math.max(base, altitude + modelled);
        if (plinth && split > foot && split < roof) {
          wall(plinth, foot, split);
          wall(colors, split, roof);
        } else if (foot < roof) wall(plinth && split >= roof ? plinth : colors, foot, roof);
        if (own.kind === "tilted" || own.kind === "shingle" || own.kind === "finned")
          layeredFacade(own, colors!, box, vertex, span, base, roof, altitude, storey, floors);
        continue;
      }
      box(span / 2, 0, span, 0.48, roof - 0.46, roof + 0.73, frame);
      box(span / 2, 0, span + 0.02, 0.61, roof + 0.73, roof + 0.87, trim);
      if (span < 4) continue;
      const bays = Math.max(1, Math.round(span / 4.2));
      if (commons) {
        const panes = 3 * bays;
        for (let k = 0; k <= panes; k++)
          box((span * k) / panes, 0, 0.075, 0.23, base, roof - 0.46, copper);
        box(span / 2, 0, span, 0.76, base + storey - 0.33, base + storey, bronze);
        if (roof - base < 2 * storey) continue;
        foldingPanels(commons.north, heading, span, bays, floors, (floor, start, width, depth) => {
          const lo = altitude + floor * storey;
          const hi = lo + storey;
          const mid = start + width;
          box(mid, depth, 0.095, 0.105, lo, hi, copper);
          for (const sign of [-1, 1]) {
            const u = mid + sign * width / 2;
            const v = depth / 2;
            const edge = axis(
              x + u * Math.cos(heading) - v * Math.sin(heading),
              y + u * Math.sin(heading) + v * Math.cos(heading),
              heading - sign * Math.atan2(depth, width),
            );
            const length = Math.hypot(width, depth);
            edge(0, 0, length, 0.1, lo, lo + 0.085, bronze);
            edge(0, 0, length, 0.1, hi - 0.085, hi, copper);
          }
        });
        // The stairs of the Commons, close behind the Third Street glass and
        // so behind its mullions too. fronts.ts draws its own on the block beside it.
        // The two outlines wind opposite ways, so the street is on either side.
        const street = commons.north ? -0.105 : 0.105;
        if (lit && (box.point(0, street, 0)[0] - x) / 0.105 < -0.6)
          for (let floor = 1; floor < floors - 1; floor++)
            for (let run = 0; (run + 1) * 12.6 < span; run++) {
              if ((floor * 5 + run * 3) % 7 === 0) continue;
              const low = altitude + floor * storey;
              const [from, to] = [run * 12.6 + 1.8, run * 12.6 + 10.8];
              const [a, b] = (floor + run) % 2 ? [low, low + storey] : [low + storey, low];
              const band = (lift: number, thick: number, color: RGB, shade: number) => {
                const [p, q, r, t] = [
                  box.point(from, street, a + lift), box.point(to, street, b + lift),
                  box.point(to, street, b + lift + thick), box.point(from, street, a + lift + thick),
                ];
                for (const corner of [p, q, r, r, t, p]) vertex(corner, color, shade);
              };
              band(-0.45, 0.42, copper, 1.05);
              band(0.92, 0.07, copper, 0.8);
            }
        continue;
      }
    }
    grade = UNLIT;
    if (townsend && part.base === 0) {
      townsendPlaza(base);
      townsendDeck(roof + 0.07);
    }
    if (townsend && part === tallest) pitchedRoof(outer, roof);
    if (foundry) {
      if (part === tallest) canopy(outer, roof);
      // The low wing's roof stays a plain paved deck: no source shows what
      // stands on it, and invented planters read as a game set.
      else plaza(base);
    }
    if (
      entrance &&
      !modelled &&
      !DRESSED.has(site.id) &&
      site.id !== MINNA &&
      site.id !== SECOND &&
      !market &&
      !brannan &&
      !townsend &&
      !foundry &&
      !commons &&
      part.base === 0 &&
      widest > 14 &&
      roof - base > 6
    ) {
      // A thin steel canopy on tie rods, lit from below, over the doors.
      const width = Math.min(widest * 0.24, 8.4);
      const at = widest / 2;
      entrance(at, 1.35, width, 2.9, base + 3.42, base + 3.56, graphite);
      entrance(at, 2.82, width + 0.06, 0.09, base + 3.34, base + 3.62, bronze);
      entrance(at, 1.35, width - 0.5, 2.4, base + 3.38, base + 3.42, lantern);
      for (const side of [-1, 1])
        entrance(at + side * (width / 2 - 0.3), 1.35, 0.07, 2.9, base + 3.56, base + 3.63, zinc);
    }
    if (part.open || (site.id === SECOND && part !== tallest)) continue;
    // Align paver joints with the building rather than the map axes.
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    const deck = flatten(rings);
    for (const i of earcut(deck.vertices, deck.holes)) {
      const x = deck.vertices[2 * i],
        y = deck.vertices[2 * i + 1];
      const u = x * cos + y * sin;
      const v = y * cos - x * sin;
      vertices.push(x, y, roof + 0.06, u, v, 0, -3, 0);
    }
    // An office without drawings keeps the roof it has on the map (roofs.ts).
    if (part !== tallest || own) continue;
    if (foundry || townsend || brannan || site.id === PHELAN || site.id === SECOND) continue;
    // Place grouped cooling units and louvres along the principal roof axis.
    const cx = outer.reduce((s, p) => s + p[0], 0) / outer.length;
    const cy = outer.reduce((s, p) => s + p[1], 0) / outer.length;
    const box = axis(cx, cy, angle);
    const radius = Math.min(
      70,
      Math.max(...outer.map(([x, y]) => Math.hypot(x - cx, y - cy))),
    );
    let count = 0;
    for (let u = -radius + 4; u < radius && count < 10; u += 8) {
      for (let v = -radius + 4; v < radius && count < 10; v += 7) {
        const x = cx + u * cos - v * sin,
          y = cy + u * sin + v * cos;
        if (
          !clear(outer, x, y, 4) ||
          rings.slice(1).some((hole) => !clear(hole, x, y, 4, true))
        )
          continue;
        box(u + 0.3, v + 0.45, 5.7, 3.6, roof + 0.07, roof + 0.11, graphite);
        box(u, v, 5.3, 3, roof + 0.11, roof + 1.45, zinc);
        box(u, v, 4.9, 2.63, roof + 1.45, roof + 1.53, graphite);
        for (let j = -4; j <= 4; j++)
          box(u + j * 0.54, v, 0.13, 2.55, roof + 1.53, roof + 1.62, zinc);
        count++;
      }
    }
  }
}
