import { readFileSync } from "node:fs";
import { z } from "zod";
import { geometry, slug, Source, street } from "../../src/lib/schema";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { pointToPolygonDistance } from "@turf/point-to-polygon-distance";
import { pointOnFeature } from "@turf/point-on-feature";
const district = z.object({
  type: z.literal("Feature"),
  properties: z.object({
    id: slug,
    name: z.string(),
    center: z.tuple([z.number(), z.number()]),
    zoom: z.number(),
    bearing: z.number(),
  }),
  geometry: z.object({
    type: z.enum(["Polygon", "MultiPolygon"]),
    coordinates: z.array(z.unknown()).min(1),
  }),
});
export const districts = z
  .object({
    type: z.literal("FeatureCollection"),
    features: z.array(district).length(15),
    source: Source,
  })
  .parse(JSON.parse(readFileSync("data/sf/districts.geojson", "utf8")));
const cache = z.object({
  address: z.string(),
  aliases: z.array(z.string()).optional(),
  landUse: z
    .object({
      residentialUnits: z.number().nonnegative().int(),
      commercialArea: z.number().nonnegative(),
    })
    .optional(),
  commercialWay: z.literal(true).optional(),
  matchedBy: z.literal("parcel").optional(),
  // Pier buildings have no city address or usable land use record; a page shows their offices.
  officeUse: Source.optional(),
  landmark: z.string().nullable(),
  geometry,
  sourceType: z.enum(["osm", "lidar", "tower"]),
  sourceId: z.string(),
  heightM: z.number().positive(),
  floors: z.number().int().positive().nullable(),
  eas: z
    .object({
      lng: z.number(),
      lat: z.number(),
      parcel: z.string().nullable(),
      id: z.string(),
    })
    .nullable(),
});
// Reduced EAS and footprint cache, keyed by normalized street rather than a possibly reused suite number.
export function geocode(input: unknown) {
  const data = cache.array().parse(input);
  return data.map((b) => {
    const center = pointOnFeature(b.geometry).geometry.coordinates as [
      number,
      number,
    ];
    const district = districts.features.find((f) =>
      booleanPointInPolygon(
        center,
        f.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon,
      ),
    );
    if (!district) throw Error("No district for " + b.address);
    if (!b.eas && b.sourceType !== "osm")
      throw Error("Missing EAS record " + b.address);
    if (b.sourceType === "lidar" && b.eas && !b.matchedBy) {
      const point = [b.eas.lng, b.eas.lat];
      const distance = pointToPolygonDistance(point, b.geometry, {
        units: "meters",
      });
      if (!booleanPointInPolygon(point, b.geometry) && distance > 20)
        throw Error("Check EAS match " + b.address);
    }
    const commercial = b.landUse
      ? b.landUse.residentialUnits === 0 ||
        b.landUse.commercialArea >= b.landUse.residentialUnits * 1000
      : b.sourceType === "osm" && (b.commercialWay === true || !!b.officeUse);
    return { ...b, commercial, center, district: district.properties.id };
  });
}
export function indexAddresses<T extends { addresses: string[] }>(
  buildings: T[],
) {
  const index = new Map<string, T>();
  for (const b of buildings)
    for (const a of b.addresses) {
      if (index.has(street(a))) throw Error("Ambiguous address " + a);
      index.set(street(a), b);
    }
  return index;
}
