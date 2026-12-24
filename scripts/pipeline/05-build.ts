import { officeViews } from "./officeViews";
import { foundrySquare, howardPoint } from "../../src/lib/foundrySquare";
import { MONADNOCK, PHELAN, SECOND } from "../../src/lib/officeFronts";
import { basemap } from "./basemap";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { pointOnFeature } from "@turf/point-on-feature";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { buffer } from "@turf/buffer";
import { difference } from "@turf/difference";
import { intersect } from "@turf/intersect";
import { area } from "@turf/area";
import { bbox } from "@turf/bbox";
import { feature, featureCollection } from "@turf/helpers";
import type { MultiPolygon, Polygon, Position } from "geojson";
import { districts } from "./02-geocode";
import { compile } from "./04-validate";
import { placeTenancies } from "./floors";
import offmap from "../../data/sf/offmap.json";
import facts from "../../data/sf/building-facts.json";
import massing from "../../data/sf/massing.json";
import { SCULPTED_MONUMENT_BUILDING_IDS } from "../../src/lib/sculpted";
import { z } from "zod";
import snapshot from "../../public/data/sf/hiring.json";
import { Building, Hiring } from "../../src/lib/schema";
import { rankTenants } from "./lead";
import { TOWNSEND, townsendPoint } from "../../src/lib/townsend";

const compiled = compile();

// One building, one site. A suite number or a spelling ("535 Mission St
// 1544", "100 First St", "3180 18 St") used to give a tower a second,
// overlapping site, so its tenants split across two labels and two stacked
// extrusions. Sites whose interior point falls inside another are merged
// into the one with surveyed floors, then the one with more tenants.
const tenantCount = (id: string) =>
  compiled.tenancies.filter((t) => t.buildingId === id).length;
const canonical = new Map<string, string>();
const ordered = [...compiled.buildings].sort(
  (a, b) =>
    Number(a.estimatedFloors) - Number(b.estimatedFloors) ||
    tenantCount(b.id) - tenantCount(a.id) ||
    a.id.localeCompare(b.id),
);
for (const [i, keep] of ordered.entries()) {
  if (canonical.has(keep.id)) continue;
  for (const dup of ordered.slice(i + 1)) {
    if (canonical.has(dup.id)) continue;
    if (
      booleanPointInPolygon(pointOnFeature(dup.footprint), keep.footprint) ||
      booleanPointInPolygon(pointOnFeature(keep.footprint), dup.footprint)
    ) {
      canonical.set(dup.id, keep.id);
      console.log("merged", dup.id, "into", keep.id);
    }
  }
}
const buildings = compiled.buildings.filter((b) => !canonical.has(b.id));
const seenTenancy = new Set<string>();
const located = placeTenancies(
  compiled.tenancies.map((t) => ({
    ...t,
    sourceBuildingId: t.buildingId,
    buildingId: canonical.get(t.buildingId) ?? t.buildingId,
  })),
  buildings,
);
const unique = located
  // An org listed at both copies keeps one tenancy, its primary if either is.
  .sort((a, b) => Number(b.primary) - Number(a.primary))
  .filter((t) => {
    const key = t.orgId + "@" + t.buildingId;
    if (seenTenancy.has(key)) return false;
    seenTenancy.add(key);
    return true;
  });
// A company that left its office or is held back is not listed; search still
// finds it among the companies that are off the map.
const listed = new Set(unique.map((t) => t.orgId));
const tenancies = unique.filter((t) => listed.has(t.orgId));
const orgs = compiled.orgs.filter((o) => listed.has(o.id));
const unlisted = compiled.orgs.filter((o) => !listed.has(o.id)).map((o) => o.name);
console.log("listed", orgs.length, "orgs;", unlisted.length, "held back or gone");
for (const org of orgs) {
  if (!org.logo) continue;
  for (const size of ["", "@2x"]) {
    const path = "public/logos/" + org.id + size + ".webp";
    if (!existsSync(path)) throw Error("Run data:logos to generate " + path);
  }
}
const out = "public/data/sf/";
mkdirSync(out, { recursive: true });
function publish(name: string, payload: unknown, budget: number) {
  const body = JSON.stringify(payload);
  const bytes = gzipSync(body).byteLength;
  if (bytes > budget)
    throw Error(name + " exceeded gzip budget: " + bytes + " > " + budget);
  console.log(name, bytes, "bytes gzip");
  writeFileSync(out + name, body);
}
publish("basemap.json", basemap(), 4000);
const builtById = z.record(z.string(), Building.shape.built).parse(facts);
const massingById = z
  .record(z.string(), Building.shape.massing)
  .parse(massing.buildings);
// A name that is on the map again no longer belongs in the off-map list.
const onMap = new Set(orgs.map((o) => o.name.toLowerCase()));
const excluded = [
  ...new Set([...z.array(z.string().trim().min(1)).parse(offmap), ...unlisted]),
]
  .filter((name) => !onMap.has(name.toLowerCase()))
  .sort((a, b) => a.localeCompare(b));
const jobs = new Map(
  Hiring.array()
    .parse(snapshot)
    .map((row) => [row.orgId, row]),
);
const summaries = orgs.map((org) => {
  const job = jobs.get(org.id);
  if (!job || job.status === "unknown") return org;
  const hiring = { ...job };
  delete hiring.top;
  return { ...org, hire: job.status === "hiring", roles: job.sfRoles, hiring };
});
function buildingJobs(id: string) {
  const tenants = tenancies
    .filter((t) => t.buildingId === id && t.role !== "former")
    .map((t) => jobs.get(t.orgId));
  return {
    hire: tenants.some((t) => t?.status === "hiring"),
    roles: tenants.reduce((total, t) => total + (t?.sfRoles ?? 0), 0),
  };
}
publish(
  "orgs.json",
  { orgs: summaries, tenancies: rankTenants(tenancies, summaries) },
  460000,
);
// Two buildings, one patch of ground. DataSF's footprints sometimes
// overlap (a newer record drawn over its neighbour), and the map drew two
// extrusions through each other. The taller keeps its outline; the shorter
// gives up the shared ground plus a 0.3 m seam, so they stand side by side.
// A hand-modeled landmark always keeps its outline.
type Shape = Polygon | MultiPolygon;
const SEAM_KM = 0.0003;
function minus(shape: Shape, cutter: Shape, km: number): Shape | undefined {
  const cut = buffer(feature(cutter), km, { units: "kilometers" });
  if (!cut) return shape;
  const rest = difference(featureCollection([feature(shape), cut]));
  if (!rest) return undefined;
  // Drop slivers the cut leaves along shared walls.
  const parts = (
    rest.geometry.type === "Polygon"
      ? [rest.geometry.coordinates]
      : rest.geometry.coordinates
  ).filter((rings) => area(feature({ type: "Polygon", coordinates: rings })) >= 4);
  if (!parts.length) return undefined;
  return parts.length === 1
    ? { type: "Polygon", coordinates: parts[0] }
    : { type: "MultiPolygon", coordinates: parts };
}
const placed = buildings.filter(
  (b) =>
    (b.landmark && SCULPTED_MONUMENT_BUILDING_IDS.has(b.id)) ||
    // Foundry Square's four pavilions are drawn as one ensemble.
    foundrySquare.has(b.id) ||
    tenancies.some((t) => t.buildingId === b.id),
);
const shapes = new Map<string, Shape>(placed.map((b) => [b.id, b.footprint as Shape]));
const cutters = new Map<string, Shape[]>();
const boxes = new Map(placed.map((b) => [b.id, bbox(b.footprint)]));
for (const [i, a] of placed.entries())
  for (const b of placed.slice(i + 1)) {
    const [ax0, ay0, ax1, ay1] = boxes.get(a.id)!;
    const [bx0, by0, bx1, by1] = boxes.get(b.id)!;
    if (ax0 > bx1 || bx0 > ax1 || ay0 > by1 || by0 > ay1) continue;
    const shared = intersect(
      featureCollection([feature(shapes.get(a.id)!), feature(shapes.get(b.id)!)]),
    );
    if (!shared || area(shared) < 0.5) continue;
    const sculpted = (x: typeof a) => SCULPTED_MONUMENT_BUILDING_IDS.has(x.id);
    const [keep, lose] =
      sculpted(a) !== sculpted(b)
        ? sculpted(a) ? [a, b] : [b, a]
        : a.heightM !== b.heightM
          ? a.heightM > b.heightM ? [a, b] : [b, a]
          : area(feature(shapes.get(a.id)!)) >= area(feature(shapes.get(b.id)!))
            ? [a, b]
            : [b, a];
    const before = area(feature(shapes.get(lose.id)!));
    const rest = minus(shapes.get(lose.id)!, shapes.get(keep.id)!, SEAM_KM);
    if (!rest || area(feature(rest)) < Math.max(20, before * 0.15)) {
      // Nearly all of it stands inside its neighbour: leave it whole rather
      // than shave a company's building down to a sliver.
      console.log("overlap kept", lose.id, "inside", keep.id, Math.round(area(shared)), "m2");
      continue;
    }
    shapes.set(lose.id, rest);
    cutters.set(lose.id, [...(cutters.get(lose.id) ?? []), shapes.get(keep.id)!]);
    console.log("clipped", lose.id, "by", keep.id, Math.round(area(shared)), "m2");
  }
const clipAll = (shape: Shape, id: string, km: number) =>
  (cutters.get(id) ?? []).reduce<Shape | undefined>(
    (s, c) => (s ? minus(s, c, km) : s),
    shape,
  );
const clipMassing = (id: string) => {
  const parts = massingById[id];
  if (!parts || !cutters.has(id)) return parts;
  return parts.flatMap((part) => {
    const rest = clipAll({ type: "Polygon", coordinates: part.polygon }, id, SEAM_KM);
    if (!rest) return [];
    const polys: Position[][][] =
      rest.type === "Polygon" ? [rest.coordinates] : rest.coordinates;
    return polys.map((polygon) => ({
      ...part,
      polygon: polygon as [number, number][][],
    }));
  });
};

function partsFor(building: Building, footprint: Shape) {
  if (SCULPTED_MONUMENT_BUILDING_IDS.has(building.id)) return;
  if (building.id === PHELAN || building.id === MONADNOCK) {
    return clipMassing(building.id)?.map((part) => {
      // The two OSM outlines wind inward relative to the office sash.
      // Face the glass out to the street and into the light courts.
      const polygon = part.polygon.map((ring) => [...ring].reverse());
      if (building.id === PHELAN && part.top === 47) {
        // The tile simplifies the rounded junction of Market and
        // O'Farrell to a point. Refit a 2.6 m radius between the tangents.
        const outer = polygon[0];
        outer.splice(outer.length - 4, 3,
          [-122.4049641, 37.7866862],
          [-122.4049553, 37.7867039],
          [-122.4049661, 37.7867209],
          [-122.4049892, 37.7867259],
        );
      }
      return { ...part, polygon };
    });
  }
  if (building.id === SECOND && footprint.type === "Polygon") {
    // The arcade beneath the new brick wing opens into the public court.
    // Recess its glazing one column bay behind the upper floors.
    const ground = footprint.coordinates[0].map(([lng, lat], index) => {
      const behindArch = index >= 7 && index <= 10;
      const inset = behindArch ? 4.3 / Math.SQRT2 : 0;
      return [lng + inset / 88000, lat + inset / 111195] as [number, number];
    });
    const arcade = building.heightM / 3;
    return [
      { polygon: [ground], base: 0, top: arcade },
      { polygon: footprint.coordinates, base: arcade, top: building.heightM },
    ];
  }
  if (building.id === TOWNSEND && footprint.type === "Polygon") {
    const rise = building.heightM / building.floors;
    const outline = (west: number, east: number, north: number, south: number) => [[
      townsendPoint(west, north),
      townsendPoint(east, north),
      townsendPoint(east, south),
      townsendPoint(west, south),
      townsendPoint(west, north),
    ]];
    return [
      { polygon: footprint.coordinates, base: 0, top: rise * 5 },
      { polygon: outline(2, 44, -8.6, 46.6), base: rise * 5, top: rise * 6 },
      { polygon: outline(6, 40, -7, 30), base: rise * 6, top: building.heightM },
    ];
  }
  // The four Foundry Square buildings step back at the eighth floor. Retain
  // each surveyed footprint through level seven, including its corner plaza.
  const pavilion = foundrySquare.get(building.id);
  if (!pavilion || footprint.type !== "Polygon") return clipMassing(building.id);
  const { west, east, north, south } = pavilion;
  const ring = [
    howardPoint(west, north),
    howardPoint(east, north),
    howardPoint(east, south),
    howardPoint(west, south),
    howardPoint(west, north),
  ];
  const deck = building.heightM * 7 / building.floors;
  return [
    { polygon: footprint.coordinates, base: 0, top: deck },
    { polygon: [ring], base: deck, top: building.heightM },
  ];
}

const city = {
  type: "FeatureCollection",
  // A building nobody on the map occupies is drawn only if it is a
  // hand-modeled landmark (Coit Tower, Chase Center). Otherwise it is part
  // of the plain background city: an empty box styled like an office
  // (Moscone West, Pier 70) read as a company that wasn't there.
  features: placed.map((b) => {
    const footprint = shapes.get(b.id)!;
    return {
      type: "Feature",
      geometry: footprint,
      properties: {
        ...b,
        footprint: undefined, // the geometry above; dropped from JSON
        footprintInset: cutters.has(b.id)
          ? (clipAll(b.footprintInset as Shape, b.id, SEAM_KM + 0.0008) ?? b.footprintInset)
          : b.footprintInset,
        built: builtById[b.id],
        massing: partsFor(b, footprint),
        ...buildingJobs(b.id),
        center: pointOnFeature(footprint).geometry.coordinates,
      },
    };
  }),
};
officeViews(city.features);
publish("buildings.geojson", city, 520000);
publish("districts.geojson", districts, 30000);
publish("offmap.json", excluded, 30000);
