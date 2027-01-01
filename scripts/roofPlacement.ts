import { MercatorCoordinate } from "maplibre-gl";
import type { Quad } from "../src/lib/roofLogos";
import { polygonCentroid } from "../src/lib/terrain";
import type { Site } from "../src/lib/catalog";
import {
  monumentHeight,
  SHARED_MAX,
  tenantsByImportance,
} from "../src/lib/colors";
import { SCULPTED_MONUMENT_BUILDING_IDS } from "../src/lib/sculpted";
import { canyonDeck } from "../src/lib/canyon";
import { carnelianDeck, GeoBuilder, missionDeck } from "../src/lib/landmarks3d";

import { FACADE_ORIGIN, type Mark, type RoofPlan } from "../src/lib/rooftops";

const DECKS: Record<string, typeof missionDeck | undefined> = {
  "b-535-mission-st": missionDeck,
  "b-555-california-st": carnelianDeck,
  "b-1011-3rd-st": canyonDeck,
};

// Metres east and south that signs move to clear a gable or tower on the roof.
const SHIFTS: Record<string, [number, number] | undefined> = {
  "b-pier-1": [9.6, -7.2],
};

export function rooftopLayout(sites: Site[]) {
  const roofs = sites
    .filter(
      (site) =>
        site.tenants.length &&
        // Some of the modelled towers end in a flat roof.
        (DECKS[site.id] || !SCULPTED_MONUMENT_BUILDING_IDS.has(site.id)),
    )
    .map((site) => ({
      site,
      tenants: tenantsByImportance(site)
        .slice(0, SHARED_MAX)
        .map((t) => t.org),
    }));
  const ids = [
    ...new Set(roofs.flatMap(({ tenants }) => tenants.map((org) => org.id))),
  ].sort();
  const slots = new Map(ids.map((id, index) => [id, index]));
  const plan: RoofPlan = {
    grid: Math.ceil(Math.sqrt(ids.length)),
    roofs: {},
  };
  const origin = MercatorCoordinate.fromLngLat(FACADE_ORIGIN);
  const unit = origin.meterInMercatorCoordinateUnits();
  for (const { site, tenants } of roofs) {
    // On a stepped building the logos sit on the tallest part's roof.
    let tallest = site.massing?.reduce((a, b) => (b.top > a.top ? b : a));
    const deck = DECKS[site.id];
    if (deck) {
      const builder = new GeoBuilder(MercatorCoordinate);
      const { f, ring, height } = deck(builder);
      const outline = ring.map(([x, y]) => builder.lngLatAt(f, x, y));
      tallest = { polygon: [[...outline, outline[0]]], base: 0, top: height };
    }
    const h = tallest
      ? Math.max(6, tallest.top)
      : Math.max(6, site.displayHeightM ?? monumentHeight(site));
    const quads = computeLogoPlacement(
      tallest
        ? {
            ...site,
            footprint: { type: "Polygon", coordinates: tallest.polygon },
          }
        : site,
      h,
      origin,
      unit,
      tenants.length,
    );
    if (!quads.length) continue;
    const at = polygonCentroid(
      tallest
        ? tallest.polygon
        : site.footprint.type === "Polygon"
          ? site.footprint.coordinates
          : site.footprint.coordinates[0],
    );
    const cm = (n: number) => Math.round((n * 100) / unit);
    const [east, south] = SHIFTS[site.id] ?? [0, 0];
    const marks = quads.map(([a, b, , d], i): Mark => [
      slots.get(tenants[i].id)!,
      cm(a[0]) + east * 100,
      cm(a[1]) + south * 100,
      cm(a[2]),
      cm(b[0] - a[0]),
      cm(b[1] - a[1]),
      cm(d[2] - a[2]),
    ]);
    plan.roofs[site.id] = { at, marks };
  }
  return { slots, plan };
}

type Pt2 = { x: number; y: number };

function pointInRing(px: number, py: number, ring: Pt2[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i].x,
      yi = ring[i].y;
    const xj = ring[j].x,
      yj = ring[j].y;
    const intersect =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-18) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function pointToSegDist(px: number, py: number, a: Pt2, b: Pt2): number {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-20) return Math.hypot(px - a.x, py - a.y);
  const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

function minEdgeDist(px: number, py: number, ring: Pt2[]): number {
  let minD = Infinity;
  for (let i = 1; i < ring.length; i++) {
    const d = pointToSegDist(px, py, ring[i - 1], ring[i]);
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Roof arrangements for `n` logos: cell centres and the half-extent of the
 * whole group, both in units of one cell's half-size. The first cell is the
 * most important company's.
 */
const LAYOUTS: Record<
  number,
  { cells: [number, number][]; ext: [number, number] }[]
> = {
  1: [{ cells: [[0, 0]], ext: [1, 1] }],
  2: [
    {
      cells: [
        [-1, 0],
        [1, 0],
      ],
      ext: [2, 1],
    },
    {
      cells: [
        [0, -1],
        [0, 1],
      ],
      ext: [1, 2],
    },
  ],
  3: [
    {
      cells: [
        [-2, 0],
        [0, 0],
        [2, 0],
      ],
      ext: [3, 1],
    },
    {
      cells: [
        [0, -2],
        [0, 0],
        [0, 2],
      ],
      ext: [1, 3],
    },
    {
      cells: [
        [0, -1],
        [-1, 1],
        [1, 1],
      ],
      ext: [2, 2],
    },
  ],
  4: [
    {
      cells: [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ],
      ext: [2, 2],
    },
    {
      cells: [
        [-3, 0],
        [-1, 0],
        [1, 0],
        [3, 0],
      ],
      ext: [4, 1],
    },
    {
      cells: [
        [0, -3],
        [0, -1],
        [0, 1],
        [0, 3],
      ],
      ext: [1, 4],
    },
  ],
};

// Fit street-aligned squares on the largest clear terrace, dropping
// lower-ranked marks if necessary. Narrow roofs use a single wall sign.
function computeLogoPlacement(
  site: Site,
  heightM: number,
  origin: MercatorCoordinate,
  unit: number,
  count = 1,
): Quad[] {
  const polygon =
    site.footprint.type === "Polygon"
      ? site.footprint.coordinates
      : site.footprint.coordinates[0];
  const rings = polygon.map((ring) =>
    ring.map(([lng, lat]) => {
      const m = MercatorCoordinate.fromLngLat([lng, lat]);
      return { x: m.x - origin.x, y: m.y - origin.y };
    }),
  );
  const [pts, ...courts] = rings;

  // Dominant wall orientation modulo 90° weighted by length^2
  let sumCos4 = 0;
  let sumSin4 = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    const dy = pts[i].y - pts[i - 1].y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-10) continue;
    const theta = Math.atan2(dy, dx);
    const w = len * len;
    sumCos4 += w * Math.cos(4 * theta);
    sumSin4 += w * Math.sin(4 * theta);
  }
  const baseAngle =
    Math.hypot(sumCos4, sumSin4) > 0 ? Math.atan2(sumSin4, sumCos4) / 4 : 0;

  const a1 = baseAngle;
  const a2 = baseAngle + Math.PI / 2;
  const uAngle = Math.abs(Math.cos(a1)) >= Math.abs(Math.cos(a2)) ? a1 : a2;
  let ux = Math.cos(uAngle);
  let uy = Math.sin(uAngle);
  if (ux < 0) {
    ux = -ux;
    uy = -uy;
  }
  let vx = -uy;
  let vy = ux;
  if (vy < 0) {
    vx = -vx;
    vy = -vy;
  }

  let minU = Infinity,
    maxU = -Infinity,
    minV = Infinity,
    maxV = -Infinity;
  for (const p of pts) {
    const u = p.x * ux + p.y * uy;
    const v = p.x * vx + p.y * vy;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }

  // Narrow wings around a light court need a finer grid to find their centre.
  const cMer = MercatorCoordinate.fromLngLat(site.center);
  const candidates: Pt2[] = [{ x: cMer.x - origin.x, y: cMer.y - origin.y }];
  const steps = courts.length ? 27 : 9;
  for (let iu = 1; iu < steps; iu++) {
    const u = minU + ((maxU - minU) * iu) / steps;
    for (let iv = 1; iv < steps; iv++) {
      const v = minV + ((maxV - minV) * iv) / steps;
      candidates.push({ x: u * ux + v * vx, y: u * uy + v * vy });
    }
  }

  let bestX = candidates[0].x;
  let bestY = candidates[0].y;
  let bestDist = 0;

  for (const c of candidates) {
    if (!pointInRing(c.x, c.y, pts)) continue;
    if (courts.some((ring) => pointInRing(c.x, c.y, ring))) continue;
    const d = Math.min(...rings.map((ring) => minEdgeDist(c.x, c.y, ring)));
    if (d > bestDist) {
      bestDist = d;
      bestX = c.x;
      bestY = c.y;
    }
  }

  // All four corners can be on the roof while a recess or a complete
  // courtyard lies under the sign. Starting at an interior point, grow
  // the rectangle only until it touches the first edge of any ring.
  const outlines = rings.map((ring) => ring.map(({ x, y }) => ({
    u: (x - bestX) * ux + (y - bestY) * uy,
    v: (x - bestX) * vx + (y - bestY) * vy,
  })));
  function fits(halfU: number, halfV: number, u = 0, v = 0) {
    // The atlas stores the origin and edge vectors in whole centimetres.
    const w = halfU + 0.025 * unit;
    const h = halfV + 0.025 * unit;
    for (const ring of outlines) {
      for (let i = 1; i < ring.length; i++) {
        const a = ring[i - 1], b = ring[i];
        if (Math.min(a.u, b.u) > u + w || Math.max(a.u, b.u) < u - w ||
            Math.min(a.v, b.v) > v + h || Math.max(a.v, b.v) < v - h) continue;
        // The remaining separating axis is perpendicular to this edge.
        const distance = Math.abs((a.u - u) * (b.v - v) - (a.v - v) * (b.u - u));
        if (distance <= w * Math.abs(a.v - b.v) + h * Math.abs(a.u - b.u)) return false;
      }
    }
    return bestDist > 0;
  }
  const zTop = (heightM + 1.24) * unit;
  for (let n = Math.min(count, 4); n > 1; n--) {
    let best: { r: number; cells: [number, number][]; center: Pt2 } | undefined;
    for (const { cells, ext } of LAYOUTS[n]) {
      let r = 14 * unit;
      while (r > 3.2 * unit && !fits(ext[0] * r, ext[1] * r)) r *= 0.9;
      if (r > 3.2 * unit && (!best || r > best.r))
        best = { r, cells, center: { x: bestX, y: bestY } };
    }
    // The widest part can be too short for a row of signs. Try shifting
    // the group along the wings before dropping a lower-ranked tenant.
    if (!best) {
      for (const center of candidates) {
        if (!pointInRing(center.x, center.y, pts) ||
            courts.some((ring) => pointInRing(center.x, center.y, ring))) continue;
        const u = (center.x - bestX) * ux + (center.y - bestY) * uy;
        const v = (center.x - bestX) * vx + (center.y - bestY) * vy;
        for (const { cells, ext } of LAYOUTS[n]) {
          let r = 3.21 * unit;
          while (r < 14 * unit && fits((ext[0] - 0.16) * r, (ext[1] - 0.16) * r, u, v)) {
            if (!best || r > best.r) best = { r, cells, center };
            r *= 1.1;
          }
        }
      }
    }
    if (!best) continue;
    const h = best.r * 0.84; // a gap between neighbours
    return best.cells.map(([cu, cv]) => {
      const cx = best.center.x + ux * cu * best.r + vx * cv * best.r;
      const cy = best.center.y + uy * cu * best.r + vy * cv * best.r;
      return [
        [cx - ux * h - vx * h, cy - uy * h - vy * h, zTop],
        [cx + ux * h - vx * h, cy + uy * h - vy * h, zTop],
        [cx + ux * h + vx * h, cy + uy * h + vy * h, zTop],
        [cx - ux * h + vx * h, cy - uy * h + vy * h, zTop],
      ] as Quad;
    });
  }

  // Fit square strictly inside the polygon (with safety margin so it NEVER overhangs!)
  let halfSize = Math.min(bestDist * 0.72, 18 * unit);
  while (halfSize >= 4 * unit && !fits(halfSize, halfSize)) {
    halfSize *= 0.85;
  }

  // Flush on top of roof-cap (just +0.12m above roof-cap height = heightM + 1.1)
  if (halfSize >= 4.0 * unit) {
    const zRoof = (heightM + 1.24) * unit;
    return [
      [
        [
          bestX - ux * halfSize - vx * halfSize,
          bestY - uy * halfSize - vy * halfSize,
          zRoof,
        ],
        [
          bestX + ux * halfSize - vx * halfSize,
          bestY + uy * halfSize - vy * halfSize,
          zRoof,
        ],
        [
          bestX + ux * halfSize + vx * halfSize,
          bestY + uy * halfSize + vy * halfSize,
          zRoof,
        ],
        [
          bestX - ux * halfSize + vx * halfSize,
          bestY - uy * halfSize + vy * halfSize,
          zRoof,
        ],
      ],
    ];
  }

  // Fallback: ONLY when roof has no space, place ONE clean logo strictly within the widest facade wall
  let bestEdge:
    | {
        ax: number;
        ay: number;
        bx: number;
        by: number;
        nx: number;
        ny: number;
        len: number;
      }
    | undefined;
  let bestLen = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i];
    const dx = b.x - a.x,
      dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len <= bestLen) continue;
    let nx = dy / len,
      ny = -dx / len;
    const midX = (a.x + b.x) / 2,
      midY = (a.y + b.y) / 2;
    if (nx * (midX - bestX) + ny * (midY - bestY) < 0) {
      nx = -nx;
      ny = -ny;
    }
    bestLen = len;
    bestEdge = { ax: a.x, ay: a.y, bx: b.x, by: b.y, nx, ny, len };
  }

  if (bestEdge && bestEdge.len > 6 * unit && heightM >= 16) {
    const e = bestEdge;
    const midX = (e.ax + e.bx) / 2 + e.nx * 0.35 * unit;
    const midY = (e.ay + e.by) / 2 + e.ny * 0.35 * unit;
    let tx = (e.bx - e.ax) / e.len;
    let ty = (e.by - e.ay) / e.len;
    if (tx * e.ny - ty * e.nx < 0) {
      tx = -tx;
      ty = -ty;
    }
    // Strictly inside wall bounds & well below roof parapet!
    const signHalf = Math.min(8.5 * unit, e.len * 0.34, heightM * 0.24 * unit);
    const zTop = (heightM - 3.0) * unit;
    const zBot = zTop - signHalf * 2;
    if (zBot > 2 * unit) {
      return [
        [
          [midX - tx * signHalf, midY - ty * signHalf, zTop],
          [midX + tx * signHalf, midY + ty * signHalf, zTop],
          [midX + tx * signHalf, midY + ty * signHalf, zBot],
          [midX - tx * signHalf, midY - ty * signHalf, zBot],
        ],
      ];
    }
  }
  return [];
}
