import { buffer } from "@turf/buffer";
import { z } from "zod";
import { geocode } from "./02-geocode";
import { geometry, type Building, Source } from "../../src/lib/schema";
import cached from "../../data/sf/footprints.json";
import restoredBuildings from "../../data/sf/restored-buildings.json";
import overrides from "../../data/sf/buildings.overrides.json";

/** Shape of data/sf/restored-buildings.json (may be an empty list) */
type RestoredBuilding = {
  id: string;
  address: string;
  name: string;
  district: string;
  lng: number;
  lat: number;
  widthM: number;
  depthM: number;
  heightM: number;
  floors: number;
  commercial: boolean;
  sourceLabel: string;
  sourceUrl: string;
};

export function source(label: string, url: string, checkedAt = "2026-12-18"): Source {
  return { label, url, checkedAt };
}
const dataSF = (dataset: string, key: string, id: string, label: string) =>
  source(
    "DataSF · " + label,
    "https://data.sf.gov/resource/" +
      dataset +
      ".json?" +
      key +
      "=" +
      encodeURIComponent(id),
  );
const tower = (id: string) =>
  dataSF("5kya-mfst", "objectid", id, "Tall Building Inventory");

function roundCoords(obj: unknown): Building["footprint"] {
  return geometry.parse(
    JSON.parse(
      JSON.stringify(obj, (_, v) =>
        typeof v === "number" ? Number(v.toFixed(7)) : v,
      ),
    ),
  );
}

/** Twice the ring's area, in square degrees (1e-10 is about half a square metre). */
function ringArea(ring: number[][]) {
  const [x0, y0] = ring[0];
  let sum = 0;
  for (let i = 1; i < ring.length; i++)
    sum += (ring[i - 1][0] - x0) * (ring[i][1] - y0) - (ring[i - 1][1] - y0) * (ring[i][0] - x0);
  return Math.abs(sum);
}

function offset(g: Building["footprint"], meters: number) {
  const grown = buffer(g, meters, { units: "meters", steps: 2 })?.geometry;
  // Growing a footprint can all but close a courtyard; the speck left over is dropped.
  const open = (ring: number[][], i: number) => i === 0 || ringArea(ring) > 1e-10;
  if (grown?.type === "Polygon") grown.coordinates = grown.coordinates.filter(open);
  if (grown?.type === "MultiPolygon") grown.coordinates = grown.coordinates.map((part) => part.filter(open));
  return roundCoords(grown);
}

/**
 * Measure approximate minimum footprint dimension in meters; if < 18m,
 * smoothly buffer the plinth so small footprints (like Cursor at 295 Bay St)
 * remain unmistakably legible and fit crisp 3D rooftop logo emblems.
 */
function ensureMinPlinth(g: Building["footprint"], minMeters = 18): Building["footprint"] {
  const ring = g.type === "Polygon" ? g.coordinates[0] : g.coordinates[0][0];
  let minLng = Infinity,
    maxLng = -Infinity,
    minLat = Infinity,
    maxLat = -Infinity;
  for (const [lng, lat] of ring) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  const widthM = (maxLng - minLng) * 88000;
  const heightM = (maxLat - minLat) * 111195;
  const minDim = Math.min(widthM, heightM);
  if (minDim < minMeters) {
    const pad = Math.min(8, (minMeters - minDim) / 2 + 1);
    return offset(g, pad);
  }
  return offset(g, 1);
}

function rectPolygon(
  lng: number,
  lat: number,
  widthM: number,
  depthM: number,
  angleDeg = 35,
): Building["footprint"] {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const mPerDegLng = 111195 * Math.cos((lat * Math.PI) / 180);
  const mPerDegLat = 111195;
  const hw = widthM / 2;
  const hd = depthM / 2;
  const corners: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
    [-hw, -hd],
  ].map(([x, y]) => {
    const rx = x * cos - y * sin;
    const ry = x * sin + y * cos;
    return [
      Number((lng + rx / mPerDegLng).toFixed(7)),
      Number((lat + ry / mPerDegLat).toFixed(7)),
    ];
  });
  return { type: "Polygon", coordinates: [corners] };
}

const corrections = z
  .record(
    z.object({
      heightM: z.number().positive(),
      floors: z.number().positive().int().nullable(),
      objectId: z.string().optional(),
      sourceId: z.string().optional(),
      source: Source.optional(),
    }),
  )
  .parse(overrides);

const DISTRICT_STREET_ANGLE: Record<string, number> = {
  soma: 44.9,
  "east-cut": 44.7,
  "south-park": 44.9,
  "mid-market": 44.8,
  "mission-bay": 44.7,
  fidi: 9.2,
  "jackson-square": 9.1,
  "union-square": 9.2,
  "north-beach-telegraph-hill": 9.4,
  "hayes-valley": 9.0,
  "presidio-marina": 9.0,
  "elsewhere-in-sf": 9.2,
  mission: 4.3,
  dogpatch: 4.4,
  "potrero-design-district": 4.3,
};

export function footprints(): Building[] {
  const baseBuildings: Building[] = geocode(cached).map((b) => {
    const osm = b.sourceType === "osm",
      id = b.sourceId;
    const footprintSource = osm
      ? source("OpenStreetMap", "https://www.openstreetmap.org/way/" + id)
      : b.sourceType === "tower"
        ? tower(id)
        : dataSF("ynuv-fyni", "sf16_bldgid", id, "Building Footprints");
    const fix = corrections[b.address];
    if ((b.heightM > 60 || b.landmark) && !fix)
      throw Error("Missing override " + b.address);
    if (fix?.sourceId && fix.sourceId !== id)
      throw Error("Stale override " + b.address);
    const heightM = fix?.heightM ?? b.heightM,
      floors = fix?.floors ?? b.floors;
    const landUseSource = b.commercial
      ? (b.officeUse ??
        (b.commercialWay
          ? footprintSource
          : dataSF("c5ge-t6pj", "mapblklot", b.eas?.parcel || "", "Land Use")))
      : undefined;
    const fp = b.landmark ? offset(b.geometry, 1) : ensureMinPlinth(b.geometry, 18);
    return {
      id: "b-" + b.address.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      region: "sf",
      addresses: [b.address, ...(b.aliases ?? [])],
      district: b.district,
      name: b.landmark ?? undefined,
      landmark: b.landmark
        ? {
            kind: heightM > 60 ? "tower" : "historic",
            blurb: b.landmark + " · " + b.address,
          }
        : undefined,
      footprint: fp,
      footprintInset: offset(b.geometry, -0.8),
      heightM,
      floors: floors ?? Math.max(1, Math.round(heightM / 4)),
      estimatedFloors: !floors,
      source: footprintSource,
      heightSource:
        fix?.source ?? (fix?.objectId ? tower(fix.objectId) : footprintSource),
      commercial: b.commercial,
      landUseSource,
      sources: {
        footprint: osm ? "osm" : "datasf",
        height:
          fix?.objectId || fix?.source ? "curated" : osm ? "osm" : "lidar",
        ...(osm ? { osmId: id } : { datasfId: id }),
      },
    } satisfies Building;
  });

  const seenIds = new Set(baseBuildings.map((b) => b.id));
  const extraBuildings: Building[] = [];
  for (const rb of restoredBuildings as RestoredBuilding[]) {
    if (seenIds.has(rb.id)) continue;
    seenIds.add(rb.id);
    const w = Math.max(19, rb.widthM);
    const d = Math.max(19, rb.depthM);
    const streetAngle = DISTRICT_STREET_ANGLE[rb.district] ?? 9.2;
    const fp = rectPolygon(rb.lng, rb.lat, w, d, streetAngle);
    const inset = rectPolygon(rb.lng, rb.lat, w - 2, d - 2, streetAngle);
    const src = source(rb.sourceLabel, rb.sourceUrl);
    extraBuildings.push({
      id: rb.id,
      region: "sf",
      addresses: [rb.address],
      district: rb.district,
      name: rb.name,
      footprint: fp,
      footprintInset: inset,
      heightM: rb.heightM,
      floors: rb.floors,
      estimatedFloors: true,
      commercial: rb.commercial,
      source: src,
      heightSource: src,
      landUseSource: src,
      sources: {
        footprint: "datasf",
        height: "curated",
      },
    });
  }

  return [...baseBuildings, ...extraBuildings];
}
