import type { Map as CityMap } from "maplibre-gl";
import type { Point } from "./catalog";

const slowMaps = new WeakSet<CityMap>();

// Sample the wait for the next frame after a map draw, never time spent
// idle between draws. On a struggling renderer even a one-second flight
// can queue seconds of obsolete neighborhoods ahead of the destination.
export function monitorFlights(map: CityMap) {
  let late = 0;
  let fast = 0;
  let pending = 0;
  function sample() {
    if (pending || document.hidden) return;
    const start = performance.now();
    pending = requestAnimationFrame(() => {
      pending = 0;
      if (document.hidden) return;
      const delay = performance.now() - start;
      late = delay > 130 ? late + 1 : 0;
      fast = delay < 50 ? fast + 1 : 0;
      if (late >= 2) slowMaps.add(map);
      if (fast >= 8) slowMaps.delete(map);
    });
  }
  map.on("render", sample);
  map.once("remove", () => {
    map.off("render", sample);
    cancelAnimationFrame(pending);
  });
}

export function animateFlight(map: CityMap) {
  return !slowMaps.has(map);
}

export function home(small: boolean) {
  return {
    // Frames the Financial District through Mission Bay, so OpenAI, Uber,
    // Airbnb and the ballpark are in the opening view with downtown.
    center: (small ? [-122.3985, 37.7868] : [-122.3997, 37.7826]) as Point,
    zoom: small ? 14.06 : 14.27,
    pitch: small ? 49 : 52,
    bearing: small ? 10 : 20,
  };
}

type ScreenPoint = { x: number; y: number };
export type Projector = ((p: Point, liftM?: number) => ScreenPoint) & {
  exact3d?: boolean;
};
type Ground = {
  getElevationForLngLatZoom(lngLat: unknown, zoom: number): number;
  tileManager: { minzoom: number; maxzoom: number };
};
type Transform3D = {
  locationToScreenPoint(
    ll: unknown,
    terrain?: {
      getElevationForLngLat(ll: unknown): number;
      getElevationForLngLatZoom(ll: unknown, z: number): number;
    },
  ): ScreenPoint;
};

/**
 * map.project, for projecting many points in one go (including at a height
 * above ground). Uses MapLibre's exact 3D pixel matrix so pins and signs stay
 * locked to their roofs at every pitch, hill elevation, and elevated orbit.
 * Take a new one after the camera moves.
 */
export function projector(map: CityMap): Projector {
  const terrain = (map as unknown as { terrain?: Ground | null }).terrain;
  const transform = map.transform as unknown as Partial<Transform3D>;
  if (!transform.locationToScreenPoint) {
    return (p) => map.project(p);
  }
  const zoom = terrain
    ? Math.max(
        terrain.tileManager.minzoom,
        Math.min(terrain.tileManager.maxzoom, Math.floor(map.getZoom())),
      )
    : 0;
  const LL = map.getCenter().constructor as new (
    lng: number,
    lat: number,
  ) => unknown;
  const groundAt = (ll: unknown) =>
    terrain ? terrain.getElevationForLngLatZoom(ll, zoom) : 0;
  const groundTerrain = terrain
    ? {
        getElevationForLngLat: groundAt,
        getElevationForLngLatZoom: (ll: unknown, z: number) =>
          terrain.getElevationForLngLatZoom(ll, z),
      }
    : undefined;
  const project: Projector = ([lng, lat], liftM = 0) => {
    const ll = new LL(lng, lat);
    if (!liftM) return transform.locationToScreenPoint!(ll, groundTerrain);
    return transform.locationToScreenPoint!(ll, {
      getElevationForLngLat: (p: unknown) => groundAt(p) + liftM,
      getElevationForLngLatZoom: (p: unknown, z: number) =>
        (terrain ? terrain.getElevationForLngLatZoom(p, z) : 0) + liftM,
    });
  };
  project.exact3d = true;
  return project;
}

export function projectHeight(
  map: CityMap,
  center: Point,
  heightM: number,
  project?: Projector,
): Point {
  const toScreen = project ?? projector(map);
  const lift = heightM > 0 ? heightM : 0;
  if (toScreen.exact3d) {
    const pt = toScreen(center, lift);
    return [pt.x, pt.y];
  }
  const {
    centerPoint,
    cameraToCenterDistance,
    pitchInRadians: p,
    pixelsPerMeter,
  } = map.transform;
  const point = toScreen(center);
  const x = point.x - centerPoint.x,
    y = point.y - centerPoint.y;
  const z =
    Math.max(6, heightM) *
    pixelsPerMeter *
    (1 + (y * Math.tan(p)) / cameraToCenterDistance);
  const scale = 1 - (z * Math.cos(p)) / cameraToCenterDistance;
  return [
    centerPoint.x + x / scale,
    centerPoint.y + (y - z * Math.sin(p)) / scale,
  ];
}
