// DataSF Streets – Active and Retired (PDDL), https://data.sf.gov/d/3psu-pn9h.
// Street geometry is measured. Crossing placement is illustrative.
import { readFileSync } from "node:fs";
import { pavement } from "./curbs";
import { MercatorCoordinate } from "maplibre-gl";

type Street = {
  cnn: string;
  layer: string;
  classcode: string;
  line: GeoJSON.LineString;
};

async function streets(): Promise<Street[]> {
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], "utf8"));
  const url = new URL("https://data.sf.gov/resource/3psu-pn9h.json");
  url.searchParams.set("$select", "cnn,layer,classcode,line");
  url.searchParams.set("$where", "active=true");
  url.searchParams.set("$order", "cnn");
  url.searchParams.set("$limit", "30000");
  const response = await fetch(url);
  if (!response.ok) throw Error(response.statusText);
  return response.json();
}

async function build() {
  const rows = await streets();
  if (!rows.length || rows.length >= 30000) throw Error("Incomplete streets");
  const origin = MercatorCoordinate.fromLngLat([-122.4, 37.79]);
  const unit = origin.meterInMercatorCoordinateUnits();
  const roads = rows.filter(
    (s) => s.layer === "STREETS" && /^[2345]$/.test(s.classcode),
  );
  const curbs = await pavement(roads);
  const junctions = new Map<string, number>();
  for (const {
    line: { coordinates },
  } of roads) {
    for (const endpoint of [coordinates[0], coordinates.at(-1)!]) {
      const key = endpoint.join();
      junctions.set(key, (junctions.get(key) ?? 0) + 1);
    }
  }
  for (const street of roads) {
    const points = street.line.coordinates.map(([lng, lat]) => {
      const m = MercatorCoordinate.fromLngLat([lng, lat]);
      return [(m.x - origin.x) / unit, (m.y - origin.y) / unit];
    });
    const distances = points.map(([x, y], i) =>
      i ? Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0,
    );
    const length = distances.reduce((a, b) => a + b, 0);
    if (length < 30) continue;
    function sample(distance: number) {
      let index = 1;
      let start = 0;
      while (start + distances[index] <= distance) start += distances[index++];
      const [x, y] = points[index - 1];
      const dx = (points[index][0] - x) / distances[index];
      const dy = (points[index][1] - y) / distances[index];
      return {
        x: x + dx * (distance - start),
        y: y + dy * (distance - start),
        dx,
        dy,
      };
    }
    // Asymmetric crossings terminate at the curb on each side.
    for (const end of [false, true]) {
      const node = street.line.coordinates.at(end ? -1 : 0)!;
      if (length < 38 || (junctions.get(node.join()) ?? 0) < 3) continue;
      const marking = curbs.marking(node);
      if (marking === undefined) continue;
      for (const setback of [10, 12, 14, 16, 18]) {
        if (curbs.crossing(sample(end ? length - setback : setback), marking)) break;
      }
    }
  }
  curbs.save();
}

void build();
