// DataSF Curbs and Islands, Sidewalk Widths (2014), Continental Crosswalks
// and Traffic Signals. The point datasets identify intersections, not
// individual corners. The setbacks and precise markings are illustrative.
// https://data.sf.gov/d/g9zy-srvv and https://data.sf.gov/d/ybh5-27n2
// https://data.sf.gov/d/emxt-b6yg and https://data.sf.gov/d/4g86-grxu
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { MercatorCoordinate } from "maplibre-gl";
import { FACADE_ORIGIN } from "../../src/lib/rooftops";
import type { Point } from "../../src/lib/catalog";

type Curb = { layer: string; the_geom: GeoJSON.LineString };
type Survey = { cnn: string; sidewalk_f?: string; side?: string };
type Intersection = {
  shape?: GeoJSON.Point;
  continental?: string;
  type?: string;
  ped_signal?: string;
};
type Sample = { x: number; y: number; dx: number; dy: number };
type Line = { a: Point; b: Point; width: number };

async function rows<T>(
  file: string | undefined,
  id: string,
  select: string,
  limit: number,
): Promise<T[]> {
  const result = file
    ? JSON.parse(readFileSync(file, "utf8"))
    : await download(id, select, limit);
  if (!Array.isArray(result) || !result.length || result.length >= limit)
    throw Error("Incomplete street survey " + id);
  return result;
}
async function download(id: string, select: string, limit: number) {
  const url = new URL("https://data.sf.gov/resource/" + id + ".json");
  url.searchParams.set("$select", select);
  url.searchParams.set("$order", "objectid");
  url.searchParams.set("$limit", String(limit));
  const result = await fetch(url);
  if (!result.ok) throw new Error(result.statusText);
  return result.json();
}

const origin = MercatorCoordinate.fromLngLat(FACADE_ORIGIN);
const unit = origin.meterInMercatorCoordinateUnits();
function local([lng, lat]: number[]): Point {
  const p = MercatorCoordinate.fromLngLat([lng, lat]);
  return [(p.x - origin.x) / unit, (p.y - origin.y) / unit];
}

// Index segments by 48 m cells. A query examines just the current block.
class Segments {
  private cells = new Map<number, Line[]>();

  add(line: Line) {
    const {
      a: [ax, ay],
      b: [bx, by],
    } = line;
    for (
      let x = Math.floor((Math.min(ax, bx) - 24) / 48);
      x <= Math.floor((Math.max(ax, bx) + 24) / 48);
      x++
    ) {
      for (
        let y = Math.floor((Math.min(ay, by) - 24) / 48);
        y <= Math.floor((Math.max(ay, by) + 24) / 48);
        y++
      ) {
        const key = x * 4096 + y;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key)!.push(line);
      }
    }
  }

  near(x: number, y: number) {
    return this.cells.get(Math.floor(x / 48) * 4096 + Math.floor(y / 48)) ?? [];
  }
}

function distance([x, y]: Point, [ax, ay]: Point, [bx, by]: Point) {
  const dx = bx - ax,
    dy = by - ay;
  const t = Math.max(
    0,
    Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)),
  );
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}

// Retain the curved corners but discard survey samples along straight curbs.
function simplify(points: Point[]) {
  const line: Point[] = [points[0]];
  function span(start: number, end: number) {
    let max = 0.16;
    let split = start;
    for (let i = start + 1; i < end; i++) {
      const d = distance(points[i], points[start], points[end]);
      if (d > max) {
        max = d;
        split = i;
      }
    }
    if (split === start) line.push(points[end]);
    else {
      span(start, split);
      span(split, end);
    }
  }
  span(0, points.length - 1);
  return line;
}

export async function pavement(
  roads: { cnn: string; line: GeoJSON.LineString }[],
) {
  const [curbs, widths, markings, signals] = await Promise.all([
    rows<Curb>(process.argv[3], "emxt-b6yg", "objectid,layer,the_geom", 10000),
    rows<Survey>(process.argv[4], "4g86-grxu", "cnn,sidewalk_f,side", 50000),
    rows<Intersection>(
      process.argv[5],
      "g9zy-srvv",
      "cnn,shape,continental",
      30000,
    ),
    rows<Intersection>(
      process.argv[6],
      "ybh5-27n2",
      "cnn,shape,type,ped_signal",
      30000,
    ),
  ]);
  // The two inventories differ from the centerlines by about a metre.
  const crossings = new Segments();
  for (const row of [...markings, ...signals]) {
    if (!row.shape) continue;
    const continental = row.continental === "YES";
    if (!continental && !(row.type === "SIGNAL" && row.ped_signal === "ALL"))
      continue;
    const position = local(row.shape.coordinates);
    crossings.add({ a: position, b: position, width: continental ? 0 : 0.01 });
  }
  const surveyed = new Map(
    widths
      .filter((row) => row.side === "Both" && Number(row.sidewalk_f) > 0)
      .map((row) => [row.cnn, Math.min(6.7, Number(row.sidewalk_f) * 0.3048)]),
  );
  const streets = new Segments();
  const edges = new Segments();
  const painted = new Segments();
  for (const street of roads) {
    const width = surveyed.get(street.cnn) ?? 2.85;
    const points = street.line.coordinates.map(local);
    for (let i = 1; i < points.length; i++)
      streets.add({ a: points[i - 1], b: points[i], width });
  }

  const cells = new Map<string, number[]>();
  function strip(a: Point, b: Point, width: number) {
    // Tiles load by midpoint with a 250 m margin. Split the occasional
    // longer uninterrupted run so both ends load with the adjacent block.
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 500) {
      const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      strip(a, mid, width);
      strip(mid, b, width);
      return;
    }
    const x = Math.floor((a[0] + b[0]) / 4000);
    const y = Math.floor((a[1] + b[1]) / 4000);
    const key = x + "_" + y;
    if (!cells.has(key)) cells.set(key, []);
    cells
      .get(key)!
      .push(
        Math.round((a[0] - x * 2000) * 10),
        Math.round((a[1] - y * 2000) * 10),
        Math.round((b[0] - x * 2000) * 10),
        Math.round((b[1] - y * 2000) * 10),
        Math.round(width * 100),
      );
  }

  for (const { the_geom, layer } of curbs) {
    if (layer !== "CURBS" && layer !== "ISLANDS") continue;
    const points = simplify(the_geom.coordinates.map(local));
    const end = points.at(-1)!;
    const closed =
      Math.hypot(points[0][0] - end[0], points[0][1] - end[1]) < 0.1;
    const segments: Line[] = [];
    let vote = 0;
    let area = 0;
    for (let i = 1; i < points.length; i++)
      area += points[i - 1][0] * points[i][1] - points[i][0] * points[i - 1][1];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i];
      const dx = b[0] - a[0],
        dy = b[1] - a[1];
      const length = Math.hypot(dx, dy);
      if (length < 0.2) continue;
      const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      let nearest = 24;
      let width = 2.85;
      let side = 0;
      for (const street of streets.near(...mid)) {
        const offset = distance(mid, street.a, street.b);
        if (offset >= nearest) continue;
        nearest = offset;
        width = street.width;
        const sx = street.b[0] - street.a[0],
          sy = street.b[1] - street.a[1];
        const alignment =
          (sx * dx + sy * dy) / (Math.hypot(sx, sy) * length || 1);
        // Only parallel street segments can identify the block side.
        side =
          Math.abs(alignment) > 0.9
            ? Math.sign(
                alignment *
                  (sx * (mid[1] - street.a[1]) - sy * (mid[0] - street.a[0])),
              )
            : 0;
      }
      if (nearest >= 24) continue;
      vote += length * side;
      segments.push({ a, b, width: layer === "ISLANDS" ? 0.55 : width });
    }
    // Keep the same inside edge around corners, including open chains.
    const side = Math.sign(closed ? area : vote);
    if (!side) continue;
    for (const segment of segments) {
      if (layer === "CURBS") edges.add(segment);
      strip(segment.a, segment.b, segment.width * side);
    }
  }

  function intersection({ x, y, dx, dy }: Sample, { a, b }: Line) {
    const u = dx * (a[0] - x) + dy * (a[1] - y);
    const v = dx * (b[0] - x) + dy * (b[1] - y);
    if (u * v > 0 || u === v) return;
    const t = u / (u - v);
    return (
      dx * (a[1] - y + t * (b[1] - a[1])) - dy * (a[0] - x + t * (b[0] - a[0]))
    );
  }

  function offsets(sample: Sample) {
    let left = -24,
      right = 24;
    for (const line of edges.near(sample.x, sample.y)) {
      const offset = intersection(sample, line);
      if (offset === undefined) continue;
      if (offset > 0) right = Math.min(right, offset);
      else left = Math.max(left, offset);
    }
    return { left, right };
  }
  return {
    marking(node: number[]) {
      const [x, y] = local(node);
      let style: number | undefined;
      for (const record of crossings.near(x, y)) {
        if (Math.hypot(record.a[0] - x, record.a[1] - y) > 4) continue;
        if (record.width === 0) return 0;
        style = record.width;
      }
      return style;
    },
    // Trace the entire crossing, including unequal sides on one-way streets.
    crossing(sample: Sample, style: number) {
      const { x, y, dx, dy } = sample;
      const { left, right } = offsets(sample);
      if (left === -24 || right === 24 || right - left < 4 || right - left > 40)
        return false;
      const start: Point = [x - dy * left, y + dx * left];
      const end: Point = [x - dy * right, y + dx * right];
      // Skip a corner if the paint would extend past either curb cut.
      for (const edge of [-1.65, 1.65]) {
        const side = offsets({ x: x + dx * edge, y: y + dy * edge, dx, dy });
        if (
          Math.abs(left - side.left) > 1.15 ||
          Math.abs(right - side.right) > 1.15
        )
          return false;
      }
      // Intersections with split centerlines can describe the same leg
      // twice. Suppress any second band crossing the first on a skew.
      for (const previous of painted.near(x, y)) {
        const { a, b } = previous;
        const at = intersection(sample, previous);
        if (at !== undefined && at >= left && at <= right) return false;
        if (
          Math.min(
            distance(start, a, b),
            distance(end, a, b),
            distance(a, start, end),
            distance(b, start, end),
          ) < 3.4
        )
          return false;
      }
      painted.add({ a: start, b: end, width: style });
      strip(start, end, style);
      return true;
    },
    save() {
      const root = "public/data/sf/pavement";
      mkdirSync(root, { recursive: true });
      for (const [key, values] of cells) {
        if (values.some((value) => Math.abs(value) > 32767))
          throw Error("Out of range curb " + key);
        writeFileSync(root + "/" + key + ".bin", new Int16Array(values));
      }
      writeFileSync(
        root + "/index.json",
        JSON.stringify([...cells.keys()].sort()),
      );
      console.log(cells.size, "pavement tiles");
    },
  };
}
