import type { Feature } from "geojson";
import type { GeoJSONSource, Map as CityMap } from "maplibre-gl";
import { carveBody } from "./carve";

/** A fifth of a metre, in degrees of latitude. */
const IN = 1.8e-6;
/** A degree of longitude here, in degrees of latitude. */
const EAST = 0.79;

/**
 * The same rings a little further in: the outside smaller, the courts wider.
 * MapLibre stands a body on the ground under the average of its corners, and
 * so do our walls and roofs. So no corner is dropped: on a slope a body that
 * lost the many points of a rounded corner rose through its own roof.
 */
export const tuck = (rings: number[][][]) =>
  rings.map((survey, court) => {
    // Edges of a few centimetres point anywhere, so points that close move as one.
    const apart = (a: number[], b: number[]) => Math.hypot((a[0] - b[0]) * EAST, a[1] - b[1]) > IN;
    const ring: number[][] = [];
    // The point of `ring` that each surveyed one is, or lies next to.
    const next = survey.map((point) => (!ring.length || apart(point, ring[ring.length - 1]) ? ring.push(point) : ring.length) - 1);
    while (ring.length > 3 && !apart(ring[ring.length - 1], ring[0])) ring.pop();
    ring.push(ring[0]);
    const n = ring.length - 1;
    const normal = (i: number) => {
      const k = (i + n) % n, [a, b] = [ring[k], ring[k + 1]];
      const x = (b[0] - a[0]) * EAST, y = b[1] - a[1], length = Math.hypot(x, y) || 1;
      return [-y / length, x / length];
    };
    let area = 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = [ring[i], ring[i + 1]];
      area += (a[0] - ring[0][0]) * (b[1] - ring[0][1]) - (b[0] - ring[0][0]) * (a[1] - ring[0][1]);
    }
    const by = area > 0 === !court ? IN : -IN;
    const moved = ring.map(([x, y], i) => {
      const [a, b] = [normal(i - 1), normal(i)];
      const k = by / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]);
      return [x + ((a[0] + b[0]) * k) / EAST, y + (a[1] + b[1]) * k];
    });
    return next.map((i) => moved[i < n ? i : 0]);
  });

/** The floors of a building share one outline, so it is copied, not changed. */
export function back<T extends Feature>(feature: T): T {
  const { geometry, properties } = feature;
  if (properties?.role === "plan") return feature;
  if (geometry.type === "Polygon")
    return { ...feature, geometry: { ...geometry, coordinates: tuck(geometry.coordinates) } };
  if (geometry.type === "MultiPolygon")
    return { ...feature, geometry: { ...geometry, coordinates: geometry.coordinates.map(tuck) } };
  return feature;
}

/**
 * MapLibre snaps the coloured bodies of the city view to a grid of a quarter
 * metre. Once the real walls stand in front of them, corners came through as
 * dark strips. So the bodies step back inside their walls.
 */
export async function tuckBodies(map: CityMap) {
  const source = map.getSource<GeoJSONSource>("buildings");
  const data = await source?.getData();
  if (data?.type !== "FeatureCollection" || map.getSource("buildings") !== source) return;
  source!.setData({ ...data, features: data.features.flatMap(carveBody).map(back) });
}
