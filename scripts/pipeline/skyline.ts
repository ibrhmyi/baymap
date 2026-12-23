import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import earcut, { flatten } from "earcut";
import { MercatorCoordinate } from "maplibre-gl";
import { LANDMARK_ORIGIN } from "../../src/lib/bay";

// The tile list lets the browser skip requests for empty offshore cells.
// The z15 pass only validates heights: plain buildings are quiet grey
// extrusions, so no facade walls ship for them any more.
const tiles: string[] = [];
for (const file of readdirSync("public/city", {
  recursive: true,
  encoding: "utf8",
}).sort()) {
  if (!file.endsWith(".pbf")) continue;
  const id = file.slice(0, -4);
  tiles.push(id);
  const [z] = id.split("/").map(Number);
  if (z !== 15) continue;
  // Pbf reads doubles from offset zero of the underlying ArrayBuffer. Small
  // Node Buffers can share a pool, so give each tile its own backing store.
  const bytes = new Uint8Array(readFileSync("public/city/" + file));
  const layer = new VectorTile(new Pbf(bytes)).layers.city;
  for (let i = 0; i < layer.length; i++) {
    const { properties } = layer.feature(i);
    const top = Number(properties.h);
    const base = Number(properties.b ?? 0);
    if (!Number.isFinite(top) || !Number.isFinite(base) || top > 330)
      throw Error(`Invalid SF building height in ${file} at feature ${i}`);
  }
}

// The DEM flattens the shore, including Treasure Island and the piers.
// Restrict the sea surface to OSM ocean polygons (OpenFreeMap / OpenMapTiles).
// Bake triangles in metres around the same origin as the bridge towers.
async function ocean() {
  const manifest = await fetch("https://tiles.openfreemap.org/planet");
  if (!manifest.ok) throw Error(manifest.statusText);
  const {
    tiles: [template],
  } = (await manifest.json()) as { tiles: string[] };
  const origin = MercatorCoordinate.fromLngLat(LANDMARK_ORIGIN);
  const unit = origin.meterInMercatorCoordinateUnits();
  const triangles: number[] = [];
  for (let x = 326; x <= 328; x++) {
    for (let y = 790; y <= 792; y++) {
      const url = template.replace("{z}/{x}/{y}", `11/${x}/${y}`);
      const response = await fetch(url);
      if (!response.ok) throw Error(`${url}: ${response.status}`);
      const tile = new VectorTile(
        new Pbf(new Uint8Array(await response.arrayBuffer())),
      );
      const layer = tile.layers.water;
      if (!layer) continue;
      for (let i = 0; i < layer.length; i++) {
        const feature = layer.feature(i);
        if (feature.properties.class !== "ocean") continue;
        const geometry = feature.toGeoJSON(x, y, 11).geometry;
        if (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon")
          continue;
        const polygons =
          geometry.type === "Polygon"
            ? [geometry.coordinates]
            : geometry.coordinates;
        for (const rings of polygons) {
          const { vertices, holes } = flatten(
            rings.map((ring) =>
              ring.map(([lng, lat]) => {
                const p = MercatorCoordinate.fromLngLat([lng, lat]);
                return [
                  Math.round((p.x - origin.x) / unit),
                  Math.round((origin.y - p.y) / unit),
                ];
              }),
            ),
          );
          for (const index of earcut(vertices, holes)) {
            triangles.push(vertices[index * 2], vertices[index * 2 + 1]);
          }
        }
      }
    }
  }
  if (!triangles.length) throw Error("Missing Bay shoreline");
  return triangles;
}

void ocean().then((bay) => {
  writeFileSync(
    "public/data/sf/skyline.json",
    JSON.stringify({ tiles, bay }),
  );
});
