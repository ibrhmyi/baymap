import type { MultiPolygon, Polygon, Position } from "geojson";

/**
 * Whether a point lies in a footprint, counting how often a line east of it
 * crosses the walls. Holes count too, so a courtyard is outside. Turf's test
 * is exact on the boundary itself, which no click or pin needs, and weighs
 * more than a kilobyte.
 */
export function inside([x, y]: Position, shape: Polygon | MultiPolygon) {
  const polygons = shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates;
  return polygons.some((rings) => {
    let odd = false;
    for (const ring of rings)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [ax, ay] = ring[i];
        const [bx, by] = ring[j];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
      }
    return odd;
  });
}
