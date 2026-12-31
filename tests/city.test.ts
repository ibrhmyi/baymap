import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import Pbf from "pbf";
import { VectorTile } from "@mapbox/vector-tile";
import { MercatorCoordinate } from "maplibre-gl";
import { difference } from "@turf/difference";
import { featureCollection, polygon } from "@turf/helpers";
import { FACADE_ORIGIN } from "../src/lib/rooftops";
import { expect, test } from "vitest";
import { basemap } from "../scripts/pipeline/basemap";
import { officeViews } from "../scripts/pipeline/officeViews";
import { westSpanPiers } from "../scripts/pipeline/landmarkZones";
import { pierpointBridges } from "../src/lib/thirdStreet";
import { foundrySquare } from "../src/lib/foundrySquare";
import { catalog, route } from "../src/lib/static";
import { TOWNSEND, townsendPoint } from "../src/lib/townsend";
import { BATTERY_WORKS, PLOW_WORKS, MINNA, MONADNOCK, PHELAN, SECOND, windowBays } from "../src/lib/officeFronts";
import { facadeGrid } from "../src/lib/colors";
import { addOfficeDetail } from "../src/lib/officeDetail";
import { directory, tenancyAt } from "../src/lib/catalog";
import { indexCatalog } from "../src/lib/catalogSearch";
import { nearest } from "../src/lib/nearest";
import { rank } from "../src/lib/priority";
import { rooftopLayout } from "../scripts/roofPlacement";
import type { Footprints } from "../src/lib/catalog";
import type { Hiring } from "../src/lib/schema";

/** The background city's buildings in one z15 tile (scripts/pipeline/city.ts). */
function cityTile(x: number, y: number) {
  const path = `public/city/15/${x}/${y}.pbf`;
  if (!existsSync(path)) return [];
  const layer = new VectorTile(new Pbf(new Uint8Array(readFileSync(path)))).layers.city;
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => {
    const f = layer!.feature(i);
    return {
      h: Number(f.properties.h),
      b: Number(f.properties.b ?? 0),
      geometry: f.toGeoJSON(x, y, 15).geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon,
    };
  });
}
const tileOf = ([lng, lat]: [number, number], zoom = 15) => {
  const r = (lat * Math.PI) / 180;
  return [
    Math.floor(((lng + 180) / 360) * 2 ** zoom),
    Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** zoom),
  ];
};
const inside = (p: [number, number], ring: number[][]) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    if (
      ring[i][1] > p[1] !== ring[j][1] > p[1] &&
      p[0] <
        ((ring[j][0] - ring[i][0]) * (p[1] - ring[i][1])) /
          (ring[j][1] - ring[i][1]) +
          ring[i][0]
    )
      hit = !hit;
  return hit;
};
const polygons = (g: GeoJSON.Polygon | GeoJSON.MultiPolygon) =>
  g.type === "Polygon" ? [g.coordinates] : g.coordinates;
const at = (p: [number, number]) => {
  const [x, y] = tileOf(p);
  return cityTile(x, y).filter((b) =>
    polygons(b.geometry).some(([o, ...holes]) => inside(p, o) && !holes.some((h) => inside(p, h))),
  );
};

test("the packaged basemap has unique layers and complete aerial coverage", () => {
  const style = basemap();
  expect(JSON.parse(readFileSync("public/data/sf/basemap.json", "utf8"))).toEqual(style);
  const ids = style.layers.map((layer) => layer.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const source of Object.values(style.sources)) {
    if (source.type !== "raster") continue;
    const [west, south, east, north] = source.bounds!;
    const zoom = source.minzoom!;
    const [left, top] = tileOf([west, north], zoom);
    const [right, bottom] = tileOf([east, south], zoom);
    for (let x = left; x <= right; x++) {
      for (let y = top; y <= bottom; y++) {
        const tile = source.tiles![0].replace("{x}", String(x)).replace("{y}", String(y));
        expect(existsSync("public" + tile), tile).toBe(true);
      }
    }
  }
});

test("the city's buildings cover San Francisco in small tiles", () => {
  let tiles = 0;
  let largest = 0;
  for (const z of readdirSync("public/city"))
    for (const x of readdirSync(`public/city/${z}`))
      for (const y of readdirSync(`public/city/${z}/${x}`)) {
        tiles++;
        largest = Math.max(
          largest,
          gzipSync(readFileSync(`public/city/${z}/${x}/${y}`)).length,
        );
      }
  expect(readdirSync("public/city").sort()).toEqual(["11", "12", "13", "14", "15"]);
  expect(tiles).toBeGreaterThan(200); // open water has none
  // One view loads a handful of tiles; none may stall it.
  expect(largest).toBeLessThan(1_200_000);
  // A block of Sunset row houses: many buildings, each its own height.
  const sunset = cityTile(...(tileOf([-122.4880, 37.7580]) as [number, number]));
  expect(sunset.length).toBeGreaterThan(300);
  expect(new Set(sunset.map((b) => b.h)).size).toBeGreaterThan(50);
});

test("buildings stand at their measured heights", () => {
  // Spot heights from DataSF's 2010 LiDAR and, for towers on a podium,
  // OpenStreetMap's building parts.
  const top = (p: [number, number]) => Math.max(...at(p).map((b) => b.h));
  expect(top([-122.39625, 37.7905])).toBeGreaterThan(170); // Millennium Tower, 197 m
  expect(top([-122.40436, 37.78632])).toBeGreaterThan(115); // Four Seasons hotel, 121 m
  expect(top([-122.39139, 37.78938])).toBeGreaterThan(110); // The Infinity I, 117 m
  const house = top([-122.43, 37.792]); // Pacific Heights house
  expect(house).toBeGreaterThan(6);
  expect(house).toBeLessThan(20);
});

test("plain buildings ship no facade walls", () => {
  // Only companies' buildings get facades; the rest of the city is a quiet
  // grey extrusion. (The pipeline still rejects impossible tile heights.)
  const skyline = JSON.parse(
    readFileSync("public/data/sf/skyline.json", "utf8"),
  ) as { tiles: string[]; walls?: unknown; bay: number[] };
  expect(skyline.walls).toBeUndefined();
  expect(skyline.tiles.length).toBeGreaterThan(0);
  expect(skyline.bay.length).toBeGreaterThan(0);
});

test("Bay Bridge towers and anchorages stay clear of city walls", () => {
  const piers: [number, number][] = [
    ...westSpanPiers.map(([lng, lat]): [number, number] => [lng, lat]),
    [-122.358506, 37.815265],
  ];
  for (const point of piers) expect(at(point)).toEqual([]);
});

test("a tower across the street moves the office camera to the clear side", () => {
  // Isolate the test from the SF background tiles with a synthetic block.
  function lot(id: string, north: number, heightM: number, width: number) {
    const point = (x: number, y: number) => [x / 88000, 37.79 + (north + y) / 111195];
    const ring = [
      point(-width, -8), point(width, -8), point(width, 8),
      point(-width, 8), point(-width, -8),
    ];
    return {
      properties: { id, center: point(0, 0), heightM, floors: 5, viewAngles: [] as number[], wideAngles: [] as number[] },
      geometry: { type: "Polygon" as const, coordinates: [ring] },
    };
  }
  for (const side of [-1, 1]) {
    const office = lot("office", 0, 20, 32);
    officeViews([office, lot("tower", side * 32, 150, 80)]);
    const { viewAngles, wideAngles } = office.properties;
    for (const [bearing] of [viewAngles, wideAngles])
      expect(side * Math.cos(bearing * Math.PI / 180)).toBeGreaterThan(0.8);
  }
});

test("the Google close-up at 345 Spear targets the tower within the larger lot", () => {
  const site = catalog.buildings.get("b-345-spear-st")!;
  const tower = site.massing!.reduce((a, b) => a.top >= b.top ? a : b);
  const ring = tower.polygon[0] as [number, number][];
  expect(inside(site.center, ring)).toBe(false);
  expect(inside(site.detailCenter!, ring)).toBe(true);
});

test("235 Second keeps the double-height arcade open below the last four floors", () => {
  const site = catalog.buildings.get(SECOND)!;
  expect(site.estimatedFloors).toBe(false);
  const { storey, floors } = facadeGrid(site);
  expect(floors).toBe(6);
  const [lobby, offices] = site.massing!;
  expect(lobby.top).toBeCloseTo(2 * storey);
  expect(offices.base).toBe(lobby.top);
  expect(offices.top).toBe(site.heightM);
  const arcade: [number, number] = [-122.3971665, 37.7862058];
  expect(inside(arcade, lobby.polygon[0])).toBe(false);
  expect(inside(arcade, offices.polygon[0])).toBe(true);
  const court: [number, number] = [-122.397212, 37.786171];
  expect(inside(court, offices.polygon[0])).toBe(false);
  const local = ([x, y]: number[]): [number, number] => [
    (x - site.center[0]) * 88000, (site.center[1] - y) * 111195,
  ];
  const vertices: number[] = [];
  addOfficeDetail(vertices, site, local);
  expect(vertices.every(Number.isFinite)).toBe(true);
  const ring = offices.polygon[0].map(local);
  const fans = [];
  for (let i = 0; i < vertices.length; i += 8) {
    if (vertices[i + 2] > offices.top + 2.1)
      fans.push(inside([vertices[i], vertices[i + 1]], ring));
  }
  expect(fans.length).toBeGreaterThan(0);
  expect(fans.every(Boolean)).toBe(true);
});

test("the two-story Minna facade has three bays and Sourcegraph on the upper floor", () => {
  const site = catalog.buildings.get(MINNA)!;
  expect(site.estimatedFloors).toBe(false);
  expect(facadeGrid(site).floors).toBe(2);
  expect(tenancyAt(site, "sourcegraph")?.floors).toEqual([2]);
  expect(windowBays(14.31, MINNA)).toBe(3);
});

test("signs stay on the roof across courtyards and setbacks after centimetre rounding", () => {
  const origin = MercatorCoordinate.fromLngLat(FACADE_ORIGIN);
  const cm = origin.meterInMercatorCoordinateUnits() / 100;
  function point(x: number, y: number) {
    return new MercatorCoordinate(origin.x + x * cm, origin.y + y * cm).toLngLat().toArray();
  }
  const sites = [PHELAN, MONADNOCK, "b-140-new-montgomery-st", "b-560-davis-st"]
    .map(id => catalog.buildings.get(id)!);
  const { plan } = rooftopLayout(sites);
  for (const site of sites) {
    const top = site.massing?.reduce((a, b) => a.top >= b.top ? a : b);
    if (site.footprint.type !== "Polygon") throw new Error(site.id);
    const roof = polygon(top?.polygon ?? site.footprint.coordinates);
    const marks = plan.roofs[site.id].marks;
    expect(marks).toHaveLength(Math.min(site.tenants.length, 4));
    for (const [, x, y, , dx, dy, drop] of marks) {
      expect(drop).toBe(0);
      const sign = polygon([[
        point(x, y), point(x + dx, y + dy), point(x + dx - dy, y + dy + dx),
        point(x - dy, y + dx), point(x, y),
      ]]);
      expect(difference(featureCollection([sign, roof])), site.id).toBeNull();
    }
  }
});

test("the Market Street roofs leave their light courts open", () => {
  for (const id of [PHELAN, MONADNOCK]) {
    const site = catalog.buildings.get(id)!;
    expect(facadeGrid(site).floors).toBe(id === PHELAN ? 11 : 10);
    const [lng, lat] = site.center;
    const local = ([x, y]: number[]): [number, number] => [
      (x - lng) * 88000, (lat - y) * 111195,
    ];
    const roof = site.massing!.reduce((a, b) => a.top > b.top ? a : b);
    const [outer, court] = roof.polygon.map(ring => ring.map(local));
    const vertices: number[] = [];
    addOfficeDetail(vertices, site, local);
    expect(vertices.every(Number.isFinite)).toBe(true);
    let highest = 0;
    const outside = [];
    for (let i = 0; i < vertices.length; i += 8) {
      const elevation = vertices[i + 2] - roof.top;
      if (elevation <= 1) continue; // The cornice overhangs the sidewalk.
      highest = Math.max(highest, elevation);
      const point: [number, number] = [vertices[i], vertices[i + 1]];
      if (!inside(point, outer) || inside(point, court)) outside.push(point);
    }
    expect(highest).toBeGreaterThan(id === PHELAN ? 4 : 1);
    expect(outside).toEqual([]);
  }
});

test("Brannan facades use the surveyed floors and keep rooftop plant inside each footprint", () => {
  expect(windowBays(41.97, PLOW_WORKS)).toBe(8);
  for (const id of [PLOW_WORKS, BATTERY_WORKS]) {
    const site = catalog.buildings.get(id)!;
    expect(facadeGrid(site).floors).toBe(id === PLOW_WORKS ? 4 : 5);
    if (site.footprint.type !== "Polygon") throw new Error(id);
    const [lng, lat] = site.center;
    const local = ([x, y]: number[]): [number, number] => [
      (x - lng) * 88000, (lat - y) * 111195,
    ];
    const ring = site.footprint.coordinates[0].map(local);
    const vertices: number[] = [];
    addOfficeDetail(vertices, site, local);
    expect(vertices.every(Number.isFinite)).toBe(true);
    const plant = [];
    for (let i = 0; i < vertices.length; i += 8) {
      if (vertices[i + 2] > site.heightM + 2)
        plant.push(inside([vertices[i], vertices[i + 1]], ring));
    }
    expect(plant.length).toBeGreaterThan(0);
    expect(plant.every(Boolean)).toBe(true);
  }
});

test("510 Townsend steps back above the roof deck and sixth floor", async () => {
  const { difference } = await import("@turf/difference");
  const site = catalog.buildings.get(TOWNSEND)!;
  expect(site.floors).toBe(7);
  expect(site.heightM).toBeCloseTo(25.91);
  const parts = site.massing!;
  expect(parts).toHaveLength(3);
  for (const [index, part] of parts.entries()) {
    expect(part.top).toBeCloseTo((site.heightM * (index + 5)) / 7);
    expect(part.base).toBe(index ? parts[index - 1].top : 0);
    if (!index) continue;
    expect(difference({
      type: "FeatureCollection",
      features: [part, parts[index - 1]].map(({ polygon }) => ({
        type: "Feature" as const,
        properties: {},
        geometry: { type: "Polygon" as const, coordinates: polygon },
      })),
    })).toBeNull();
  }
  for (const point of [townsendPoint(-14, 16), townsendPoint(16, 26)]) {
    expect(inside(point, parts[0].polygon[0])).toBe(true);
    expect(at(point)).toEqual([]);
  }
});

test("search forgives swapped letters and words it does not know", () => {
  const search = indexCatalog(catalog);
  const first = (query: string) => search(query)[0]?.name;
  expect(first("strpie")).toBe("Stripe");
  expect(first("antrhopic")).toBe("Anthropic");
  expect(first("openai jobs")).toBe("OpenAI");
  expect(first("salesfroce tower")).toBe("Salesforce Tower");
  expect(search("zzqx")).toEqual([]);
  // Every listed name of some length, with its middle letters swapped.
  const names = catalog.orgs.map((o) => o.name.toLowerCase()).filter((name) => name.length > 6);
  const missed = names.filter((name) => {
    const i = Math.floor(name.length / 2);
    const typo = name.slice(0, i - 1) + name[i] + name[i - 1] + name.slice(i + 1);
    return !search(typo).some((hit) => hit.name.toLowerCase() === name);
  });
  expect(missed.length / names.length).toBeLessThan(0.02);
});

test("search suggests the best known who hire, one role from each", () => {
  const rows = JSON.parse(readFileSync("public/data/sf/hiring.json", "utf8")) as Hiring[];
  const hits = indexCatalog(catalog, new Map(rows.map((row) => [row.orgId, row])))("");
  const companies = hits.filter((hit) => hit.id.startsWith("org:")).map((hit) => hit.org!);
  expect(companies.length).toBe(5);
  for (const o of companies) expect(o.roles).toBeGreaterThan(0);
  const roles = hits.filter((hit) => hit.id.startsWith("role:")).map((hit) => hit.org!.id);
  expect(roles.length).toBeGreaterThan(1);
  expect(new Set(roles).size).toBe(roles.length);
});

test("Stripe remains searchable without occupying Google's roof or floors", () => {
  const hit = indexCatalog(catalog)("stripe")[0];
  expect(hit.selection).toEqual({ kind: "org", id: "stripe" });
  expect(hit.detail).toContain("Former office · 510 Townsend St");
  const profile = route("org", "stripe");
  expect(profile.site?.id).toBe(TOWNSEND);
  expect(tenancyAt(profile.site!, "stripe")).toMatchObject({
    role: "former", floors: [],
  });
  const site = catalog.buildings.get(TOWNSEND)!;
  expect(site.tenants.map((t) => t.orgId)).toEqual(["google"]);
  const occupants = directory(catalog, undefined, new Set([TOWNSEND]));
  expect(occupants.map((t) => t.orgId)).toEqual(["google"]);
  expect(site.tenants[0].rank).toBe(0);
  expect(rank(site, {}).roles).toBe(site.tenants[0].org.roles ?? 0);
  const { slots, plan } = rooftopLayout([site]);
  expect(slots.has("stripe")).toBe(false);
  expect(plan.roofs[TOWNSEND].marks).toHaveLength(1);
  expect(plan.roofs[TOWNSEND].marks[0][0]).toBe(slots.get("google"));
});

test("Foundry Square's four upper pavilions fit on their seventh-floor decks", async () => {
  const { difference } = await import("@turf/difference");
  const { features }: Footprints = JSON.parse(
    readFileSync("public/data/sf/buildings.geojson", "utf8"),
  );
  expect(foundrySquare.size).toBe(4);
  for (const id of foundrySquare.keys()) {
    const { properties } = features.find(f => f.properties.id === id)!;
    const [podium, pavilion] = properties.massing!;
    expect(properties.floors).toBe(10);
    expect(podium.top).toBeCloseTo(properties.heightM * 0.7);
    expect(pavilion.base).toBe(podium.top);
    expect(pavilion.top).toBe(properties.heightM);
    const overhang = difference({
      type: "FeatureCollection",
      features: [pavilion, podium].map(part => ({
        type: "Feature" as const,
        properties: {},
        geometry: { type: "Polygon" as const, coordinates: part.polygon },
      })),
    });
    expect(overhang, id).toBeNull();
  }
});

test("both ends of the Pierpoint bridges land inside occupied building sections", async () => {
  const { pointToPolygonDistance } = await import("@turf/point-to-polygon-distance");
  const { features }: Footprints = JSON.parse(
    readFileSync("public/data/sf/buildings.geojson", "utf8"),
  );
  for (const { from, to, height } of pierpointBridges) {
    for (const [id, point] of [["b-1455-3rd-st", from], ["b-1515-3rd-st", to]] as const) {
      const { geometry, properties } = features.find(f => f.properties.id === id)!;
      const part = properties.massing?.find(p => p.base < height && p.top > height + 4.1);
      const section = part ? { type: "Polygon" as const, coordinates: part.polygon } : geometry;
      if (properties.massing) expect(part).toBeDefined();
      expect(properties.heightM).toBeGreaterThan(height + 4.1);
      // A full half-width of clearance keeps both jambs inside the glazing.
      expect(pointToPolygonDistance(point, section, { units: "meters" })).toBeLessThan(-1.675);
    }
  }
});

test("mapped offices stand clear of the city's buildings", () => {
  const sites = JSON.parse(
    readFileSync("public/data/sf/buildings.geojson", "utf8"),
  ).features as { properties: { center: [number, number] } }[];
  const buried = sites.filter(({ properties: { center } }) => at(center).length > 0);
  // Centers of odd shapes can sit outside their own footprint.
  expect(buried.length).toBeLessThan(sites.length * 0.03);
});

test("each building is one site, never two overlapping copies", async () => {
  const { booleanPointInPolygon } = await import(
    "@turf/boolean-point-in-polygon"
  );
  const { features } = JSON.parse(
    readFileSync("public/data/sf/buildings.geojson", "utf8"),
  ) as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  const stacked: string[] = [];
  for (const a of features)
    for (const b of features)
      if (
        a !== b &&
        booleanPointInPolygon(a.properties!.center, b.geometry)
      )
        stacked.push(a.properties!.id + " in " + b.properties!.id);
  expect(stacked).toEqual([]);
});

test("no two buildings stand on the same ground", async () => {
  const { intersect } = await import("@turf/intersect");
  const { area } = await import("@turf/area");
  const { bbox } = await import("@turf/bbox");
  const { featureCollection } = await import("@turf/helpers");
  const { features } = JSON.parse(
    readFileSync("public/data/sf/buildings.geojson", "utf8"),
  ) as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  const boxes = features.map((f) => bbox(f));
  const overlapping: string[] = [];
  for (let i = 0; i < features.length; i++)
    for (let j = i + 1; j < features.length; j++) {
      const [a0, a1, a2, a3] = boxes[i];
      const [b0, b1, b2, b3] = boxes[j];
      if (a0 > b2 || b0 > a2 || a1 > b3 || b1 > a3) continue;
      const shared = intersect(featureCollection([features[i], features[j]]));
      if (shared && area(shared) >= 0.5)
        overlapping.push(
          `${features[i].properties!.id} x ${features[j].properties!.id}`,
        );
    }
  expect(overlapping).toEqual([]);
});

test("terrain tiles cover the map, water at sea level", async () => {
  const { existsSync } = await import("node:fs");
  const sharp = (await import("sharp")).default;
  const tile = (lng: number, lat: number, z: number) => {
    const r = (lat * Math.PI) / 180;
    return [
      Math.floor(((lng + 180) / 360) * 2 ** z),
      Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z),
    ];
  };
  for (let z = 10; z <= 15; z++) {
    const [x0, y0] = tile(-122.56, 37.84, z);
    const [x1, y1] = tile(-122.33, 37.68, z);
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        expect(existsSync(`public/terrain/${z}/${x}/${y}.webp`)).toBe(true);
  }
  // Nothing below sea level: the Bay is flat, not a bowl.
  const [x, y] = tile(-122.478, 37.815, 13); // the Golden Gate strait
  const { data } = await sharp(`public/terrain/13/${x}/${y}.webp`)
    .raw()
    .toBuffer({ resolveWithObject: true });
  let min = Infinity;
  for (let i = 0; i < data.length; i += 3)
    min = Math.min(min, data[i] * 256 + data[i + 1] + data[i + 2] / 256 - 32768);
  expect(min).toBe(0);
  // A road draped on a lidar return at a bridge pier protrudes through
  // the water. Check the actual sea-level value under each foundation.
  for (const [lng, lat] of westSpanPiers) {
    const [u, v] = tile(lng, lat, 23);
    const pixel = await sharp(`public/terrain/15/${u >> 8}/${v >> 8}.webp`)
      .extract({ left: u % 256, top: v % 256, width: 1, height: 1 })
      .raw()
      .toBuffer();
    expect(pixel.readUIntBE(0, 3)).toBe(0x800000);
  }
});

test("every company's job list matches its role count", () => {
  const raw = JSON.parse(readFileSync("public/data/sf/hiring.json", "utf8"));
  const hiring: { orgId: string; sfRoles?: number; hasJobFile?: boolean }[] =
    Array.isArray(raw) ? raw : (raw.hiring ?? Object.values(raw));
  const drift = hiring
    .filter((h) => h.hasJobFile)
    .flatMap((h) => {
      const file = JSON.parse(
        readFileSync(`public/data/sf/jobs/${h.orgId}.json`, "utf8"),
      );
      return file.roles.length === h.sfRoles
        ? []
        : [`${h.orgId}: ${h.sfRoles} roles, list of ${file.roles.length}`];
    });
  expect(drift).toEqual([]);
});

test("a company whose floor no source names says so, and lights no floor", async () => {
  const { floorLabel, UNCONFIRMED } = await import("../src/lib/view");
  const { floorLights } = await import("../src/lib/xray");
  const log: { orgId: string; buildingId: string; reason: string }[] =
    JSON.parse(readFileSync("data/sf/unfloored.json", "utf8"));
  const open = new Set(
    log.filter((u) => u.reason === "no floor in any source").map((u) => u.orgId + "@" + u.buildingId),
  );
  expect(UNCONFIRMED).toBe("Floor not confirmed");
  for (const site of catalog.buildings.values())
    for (const t of site.tenants) {
      for (const f of t.floors) expect(f).toBeLessThanOrEqual(site.floors);
      const key = t.orgId + "@" + site.id;
      // An empty label is what makes the profile say "Floor not confirmed".
      expect(floorLabel(t) === "", key).toBe(open.has(key));
      if (!open.has(key)) continue;
      expect(t.floorsSource, key).toBeUndefined();
      expect(floorLights(site, t.orgId).every((light) => light === 0), key).toBe(true);
    }
  // What is held back or gone is not on the map.
  for (const u of log.filter((u) => /^(left|held)/.test(u.reason)))
    expect(catalog.buildings.get(u.buildingId)?.tenants.some((t) => t.orgId === u.orgId) ?? false, u.orgId).toBe(false);
});

test("floor labels read as ranges, counts and whole buildings", async () => {
  const { floorLabel } = await import("../src/lib/view");
  const { wholeBuilding: _w, floorCount: _c, ...base } = [...catalog.buildings.values()][0].tenants[0];
  void _w; void _c;
  expect(floorLabel({ ...base, floors: [9, 10, 11, 12, 13], floorsSource: "research" })).toBe("Floors 9–13");
  expect(floorLabel({ ...base, floors: [3, 7], floorsSource: "research" })).toBe("Floors 3, 7");
  expect(floorLabel({ ...base, floors: [], wholeBuilding: true })).toBe("Entire building");
  const counted = { ...base, floors: [], floorCount: 9 };
  expect(floorLabel(counted)).toBe("9 floors");
  expect(floorLabel(counted, { floors: 41, estimatedFloors: false })).toBe("9 of 41 floors");
  expect(floorLabel(counted, { floors: 41, estimatedFloors: true })).toBe("9 floors");
  expect(floorLabel({ ...base, floors: [], floorCount: 3 })).toBe("3 floors");
});

test("a tower only lights floors that belong to the chosen company", async () => {
  const { floorLights } = await import("../src/lib/xray");
  const lit = (lights: Float32Array) =>
    Array.from({ length: 64 }, (_, i) => i + 1).filter((f) => lights[4 * f - 1] === 1);
  for (const site of catalog.buildings.values())
    for (const t of site.tenants) {
      const lights = floorLights(site, t.orgId);
      const floors = [...new Set(t.floors)].filter((f) => f <= 64).sort((a, b) => a - b);
      expect(lit(lights), t.orgId + " at " + site.id).toEqual(floors);
      // Without floors of its own, nothing else may pass for them.
      if (!floors.length) expect(lights.every((v) => !v)).toBe(true);
      // With them, every other floor is quiet: turned down, or a neighbour's.
      else expect([...lights].every((v, i) => i % 4 < 3 || v === 1 || v === -1 || (v > 0 && v < 0.5))).toBe(true);
    }
});

test("scattered floors read as a count and span", async () => {
  const { floorLabel } = await import("../src/lib/view");
  const { wholeBuilding: _w, floorCount: _c, ...base } = [...catalog.buildings.values()][0].tenants[0];
  void _w; void _c;
  expect(floorLabel({ ...base, floors: [3, 4, 5, 9, 10, 11, 20, 21, 22, 61], floorsSource: "registration" })).toBe("10 floors, 3–61");
});

test("a flight takes longer the further it goes, and lands softly", async () => {
  const { flight } = await import("../src/lib/camera");
  const from = { lng: -122.4, lat: 37.78 };
  const to = (meters: number) =>
    flight({ getCenter: () => from } as never, [from.lng + meters / 87900, from.lat]);
  const hops = [0, 150, 900, 3500, 7000, 20000].map(to);
  hops.slice(1).forEach((hop, i) => expect(hop.duration).toBeGreaterThanOrEqual(hops[i].duration));
  expect(hops[1].duration).toBeLessThan(1100);
  expect(hops.at(-1)!.duration).toBe(2400);
  const { easing } = hops[0];
  expect([easing(0), easing(1)]).toEqual([0, 1]);
  expect(easing(0.5)).toBeGreaterThan(0.5);
  for (let i = 0; i < 20; i++) expect(easing((i + 1) / 20)).toBeGreaterThan(easing(i / 20));
});

test("a tile reads its own corner of a wider elevation tile", async () => {
  const { demMatrix } = await import("../src/lib/terrain");
  // Column-major, as the shader takes it: tile units (0 to 8192) to shares of the elevation tile.
  const read = (m: Float64Array, x: number, y: number) => [m[0] * x + m[12], m[5] * y + m[13]];
  const tile = { z: 15, x: 5243, y: 12666 };
  const own = demMatrix(tile, tile);
  expect([read(own, 0, 0), read(own, 8192, 8192)]).toEqual([[0, 0], [1, 1]]);
  // Two zooms wider, it is one sixteenth of the tile: column 3, row 2.
  const wider = demMatrix(tile, { z: 13, x: 1310, y: 3166 });
  expect([read(wider, 0, 0), read(wider, 8192, 8192)]).toEqual([[0.75, 0.5], [1, 0.75]]);
  // MapLibre's camera asks at a zoom between two, and must not read past the edge.
  expect(demMatrix({ ...tile, z: 15.5 }, { z: 13, x: 1310, y: 3166 })).toEqual(wider);
});

test("every address reads back as what it selects", async () => {
  const { path, selectionAt } = await import("../src/lib/view");
  const read = (address: string) => selectionAt(catalog, new URL(address, "https://baymap.org"));
  expect(read("/")).toBeUndefined();
  expect([read("/no-such-company/"), read("/b/nowhere/"), read("/d/nowhere/"), read("/b/")]).toEqual([null, null, null, null]);
  for (const id of catalog.buildings.keys())
    expect(read(path({ kind: "building", id }))).toEqual({ kind: "building", id });
  for (const { properties: { id } } of catalog.districts.features)
    expect(read(path({ kind: "district", id }))).toEqual({ kind: "district", id });
  for (const [id, sites] of catalog.offices)
    for (const buildingId of [undefined, ...sites.map((s) => s.id)])
      expect(read(path({ kind: "org", id, buildingId }))).toEqual({ kind: "org", id, buildingId });
});

test("a lit floor's light stays on the walls, off the roof", async () => {
  const { addOfficeDetail } = await import("../src/lib/officeDetail");
  for (const id of ["b-760-market-st", "b-888-brannan-st", "b-303-2nd-st"]) {
    const site = catalog.buildings.get(id)!;
    const local = ([lng, lat]: number[]): [number, number] => [(lng - site.center[0]) * 88000, (lat - site.center[1]) * 111195];
    const vertices: number[] = [];
    addOfficeDetail(vertices, site, local, () => 12);
    // Wall solids carry the street their floors are counted from (blocks.ts).
    const walls = [];
    for (let i = 0; i < vertices.length; i += 8)
      if (vertices[i + 7] === 12) walls.push(vertices[i + 2] - 12);
      else if ([-2, -5].includes(vertices[i + 6])) expect(vertices[i + 7]).toBe(1e4);
    expect(walls.length, id).toBeGreaterThan(0);
    expect(Math.max(...walls), id).toBeLessThan((site.displayHeightM ?? site.heightM) + 2);
  }
});

test("a broken link offers the page it meant, and nothing far-fetched", () => {
  const search = indexCatalog(catalog);
  const names = (query: string) => nearest(query, search(query)).map((r) => r.name);
  expect(names("open ai")).toEqual(["OpenAI"]);
  expect(names("strpie")).toEqual(["Stripe"]);
  expect(names("anthropic pbc")).toEqual(["Anthropic"]);
  expect(names("golden gate bridge")).toEqual(["Golden Gate Bridge"]);
  expect(names("650 california")).toEqual(["650 California St"]);
  expect(names("415 mission st")).toEqual(["Salesforce Tower"]);
  for (const query of ["nothing here", "wp login.php", "favicon.ico", "jobs", "x"])
    expect(names(query), query).toEqual([]);
});
