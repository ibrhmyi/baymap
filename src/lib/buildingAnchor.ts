import type { MultiPolygon, Polygon } from "geojson";
import type { Point, Site } from "./catalog";
import { monumentHeight, ROOF_CAP_M } from "./colors";
import { inside } from "./inside";

export type BuildingAnchor = {
  /** Horizontal center the camera orbits around (building's visual mass center). */
  orbitCenter: Point;
  /** Visual height used for framing and vertical orbit midpoint (metres). */
  orbitHeight: number;
  /** Horizontal anchor where the company/building pin stands on the roof. */
  pinCenter: Point;
  /** Elevation above ground (metres) where the pin base rests cleanly on the roof. */
  pinHeight: number;
};

// [lng, lat, orbitHeight, pinHeight?]; verified against GeoBuilder frames.
const SCULPTED_SPECS: Record<string, [number, number, number, number?]> = {
  "b-181-fremont-st": [-122.395351, 37.789766, 227, 221],
  "b-415-mission-st": [-122.39691, 37.78978, 326, 325],
  "b-600-montgomery-st": [-122.40278, 37.79518, 260],
  "b-555-california-st": [-122.403779, 37.792112, 237.7],
  "b-535-mission-st": [-122.398118, 37.788876, 115.2],
  "b-1-ferry-building": [-122.39342, 37.79555, 75, 76],
  "b-151-3rd-st": [-122.40062, 37.78592, 59.5],
  "b-1-warriors-way": [-122.38742, 37.76789, 44],
  "b-1-telegraph-hill-blvd": [-122.40583, 37.80238, 65.4],
  "b-50-hagiwara-tea-garden-dr": [-122.46872, 37.7715, 45],
  "b-55-music-concourse-dr": [-122.46609, 37.76983, 20],
  "b-200-larkin-st": [-122.41598, 37.78025, 29],
  "b-345-california-st": [-122.400437, 37.79259, 196, 191],
};

/** Exact signed area and centroid of a GeoJSON ring (origin-shifted for float precision). */
function ringMetrics(ring: number[][]): { area: number; center: Point } {
  const n = ring.length;
  if (n < 3) return { area: 0, center: [ring[0]?.[0] ?? 0, ring[0]?.[1] ?? 0] };
  const [ox, oy] = ring[0];
  let twice = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n - 1; i++) {
    const x0 = ring[i][0] - ox;
    const y0 = ring[i][1] - oy;
    const x1 = ring[i + 1][0] - ox;
    const y1 = ring[i + 1][1] - oy;
    const cross = x0 * y1 - x1 * y0;
    twice += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  const absArea = Math.abs(twice) / 2;
  if (absArea < 1e-15) {
    const xs = ring.map((p) => p[0]);
    const ys = ring.map((p) => p[1]);
    return {
      area: 0,
      center: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2],
    };
  }
  return {
    area: absArea,
    center: [ox + cx / (3 * twice), oy + cy / (3 * twice)],
  };
}

function pointToRingDistM(pt: Point, ring: number[][], mLng: number, mLat: number) {
  let best = Infinity;
  const [px, py] = pt;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1];
    const [bx, by] = ring[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    const ex = (ax + dx * t - px) * mLng;
    const ey = (ay + dy * t - py) * mLat;
    const d = Math.hypot(ex, ey);
    if (d < best) best = d;
  }
  return best;
}

/**
 * Finds a point strictly inside a polygon (respecting holes) that stays close
 * to `target` while maintaining solid clearance from roof edges, so pins on
 * U-shaped, flatiron, or courtyard buildings stand solidly on the roof without
 * drifting to a far corner.
 */
function deepInteriorPoint(geom: Polygon | MultiPolygon, target: Point): Point {
  const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
  const mLat = 110540;
  const mLng = 111320 * Math.cos((target[1] * Math.PI) / 180);
  const candidates: { pt: Point; clearM: number; distM: number }[] = [];
  let maxClear = 0;
  for (const rings of polys) {
    const outer = rings[0];
    const xs = outer.map((p) => p[0]);
    const ys = outer.map((p) => p[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const steps = 14;
    for (let ix = 0; ix < steps; ix++) {
      const x = minX + ((ix + 0.5) / steps) * (maxX - minX);
      for (let iy = 0; iy < steps; iy++) {
        const y = minY + ((iy + 0.5) / steps) * (maxY - minY);
        const cand: Point = [x, y];
        if (!inside(cand, geom)) continue;
        let clearM = Infinity;
        for (const ring of rings) clearM = Math.min(clearM, pointToRingDistM(cand, ring, mLng, mLat));
        if (clearM > maxClear) maxClear = clearM;
        const distM = Math.hypot((x - target[0]) * mLng, (y - target[1]) * mLat);
        candidates.push({ pt: cand, clearM, distM });
      }
    }
  }
  if (!candidates.length) return target;
  const minClear = Math.min(4.5, maxClear * 0.55);
  let best = candidates[0];
  let bestDist = Infinity;
  for (const c of candidates) {
    if (c.clearM < minClear) continue;
    if (c.distM < bestDist) {
      bestDist = c.distM;
      best = c;
    }
  }
  return best.pt;
}

const cache = new WeakMap<Site, BuildingAnchor>();

/**
 * Computes the true 3D orbit center and rooftop pin anchor for any building.
 * Cached per Site instance so per-frame label and camera updates stay O(1).
 */
export function buildingAnchor(site: Site): BuildingAnchor {
  const cached = cache.get(site);
  if (cached) return cached;

  const spec = SCULPTED_SPECS[site.id];
  if (spec) {
    const center: Point = [spec[0], spec[1]];
    const anchor: BuildingAnchor = {
      orbitCenter: center,
      orbitHeight: spec[2],
      pinCenter: center,
      pinHeight: spec[3] ?? spec[2],
    };
    cache.set(site, anchor);
    return anchor;
  }

  const baseH = Math.max(6, site.displayHeightM ?? monumentHeight(site));
  let anchor: BuildingAnchor;

  if (site.massing && site.massing.length > 0) {
    const parts = site.massing.map((part) => {
      const poly: Polygon = { type: "Polygon", coordinates: part.polygon };
      const top = Math.max(part.top, part.base + 3, 6);
      const { area, center } = ringMetrics(part.polygon[0]);
      const pin = inside(center, poly) ? center : deepInteriorPoint(poly, center);
      return { poly, base: part.base, top, area: Math.max(area, 1e-12), center, pin };
    });

    const maxTop = Math.max(...parts.map((p) => p.top));
    const tallest = parts.filter((p) => p.top >= maxTop - 2);
    const tallestArea = tallest.reduce((sum, p) => sum + p.area, 0);
    let pinCenter: Point = [
      tallest.reduce((sum, p) => sum + p.center[0] * p.area, 0) / tallestArea,
      tallest.reduce((sum, p) => sum + p.center[1] * p.area, 0) / tallestArea,
    ];
    if (!tallest.some((p) => inside(pinCenter, p.poly))) {
      const largestTallest = tallest.reduce((a, b) => (b.area > a.area ? b : a));
      pinCenter = largestTallest.pin;
    }

    // Weight orbit pivot toward the tallest bulk so a tower+podium building
    // rotates around the tower rather than an off-center low podium or plaza.
    let weightSum = 0;
    let ox = 0;
    let oy = 0;
    for (const p of parts) {
      const height = Math.max(3, p.top - p.base);
      const w = p.area * Math.pow(height, 1.5);
      weightSum += w;
      ox += p.center[0] * w;
      oy += p.center[1] * w;
    }
    const orbitCenter: Point = weightSum > 0 ? [ox / weightSum, oy / weightSum] : pinCenter;

    // 505 Montgomery has a stepped Empire State crown rising 1.5 m above its top part.
    const extra = site.id === "b-505-montgomery-st" ? 1.8 : ROOF_CAP_M;
    anchor = {
      orbitCenter,
      orbitHeight: maxTop,
      pinCenter,
      pinHeight: maxTop + extra,
    };
  } else {
    const polys =
      site.footprint.type === "Polygon"
        ? [site.footprint.coordinates]
        : site.footprint.coordinates;
    const metrics = polys.map((rings) => ringMetrics(rings[0]));
    const totalArea = metrics.reduce((s, m) => s + m.area, 0);
    const areaCenter: Point =
      totalArea > 0
        ? [
            metrics.reduce((s, m) => s + m.center[0] * m.area, 0) / totalArea,
            metrics.reduce((s, m) => s + m.center[1] * m.area, 0) / totalArea,
          ]
        : site.center;

    const pinCenter = inside(areaCenter, site.footprint)
      ? areaCenter
      : deepInteriorPoint(site.footprint, areaCenter);
    const orbitCenter = areaCenter;

    // 580 California has Philip Johnson's mansard + hooded figures rising ~4.2 m.
    const extra = site.id === "b-580-california-st" ? 4.2 : ROOF_CAP_M;
    anchor = {
      orbitCenter,
      orbitHeight: baseH,
      pinCenter,
      pinHeight: baseH + extra,
    };
  }

  cache.set(site, anchor);
  return anchor;
}
