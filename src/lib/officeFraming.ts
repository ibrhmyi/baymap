import type { MultiPolygon, Polygon } from "geojson";

export function footprintRadius([lng, lat]: number[], footprint: Polygon | MultiPolygon) {
  const points =
    footprint.type === "Polygon"
      ? footprint.coordinates[0]
      : footprint.coordinates.flatMap((p) => p[0]);
  return Math.max(
    ...points.map(([x, y]) =>
      Math.hypot((x - lng) * 88000, (y - lat) * 111195),
    ),
  );
}

// Keep the build-time sightline checks and the interactive viewer on the
// same lens. Fit the silhouette between the controls and the caption.
export function widePitch(building: number, halfWidth: number) {
  return building > halfWidth * 1.8 ? 62 : 48;
}

export function wideLens(
  building: number,
  halfWidth: number,
  pitch: number,
  width: number,
  height: number,
  cameraToCenterDistance: number,
) {
  const radians = (pitch * Math.PI) / 180;
  const rise = building * Math.sin(radians);
  const depth = halfWidth * Math.cos(radians);
  const bottom = height <= 425 ? 110 : width > 700 ? 166 : 220;
  const available = Math.max(120, height - bottom - 78);
  const scale = Math.min(
    (width * 0.39) / Math.max(1, halfWidth),
    (available * 0.9) /
      (rise +
        2 * depth +
        (building * Math.cos(radians) * available) / cameraToCenterDistance),
  );
  return { scale, rise, bottom, radians };
}
