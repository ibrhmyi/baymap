import { buildingAnchor } from "./buildingAnchor";
import { footprintRadius } from "./officeFraming";
import type { Map as CityMap } from "maplibre-gl";
import type { Point, Site, District } from "./catalog";
import { OFFICE_TOWERS } from "./sculpted";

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

/**
 * Pace a flight by how far it goes. At one fixed time a hop across town
 * smeared past at ten screens a second. The time grows with distance, and a
 * longer one rises higher, so the ground never passes at much over three.
 * It leaves gently and takes longer to land than to leave.
 */
export function flight(map: CityMap, [lng, lat]: Point) {
  const from = map.getCenter();
  const meters = Math.hypot((lng - from.lng) * 87900, (lat - from.lat) * 111195);
  return {
    animate: animateFlight(map),
    duration: Math.min(2400, 900 + 500 * Math.log2(1 + meters / 900)),
    curve: Math.min(1.4, 1.05 + meters / 10000),
    easing(t: number) {
      const u = 1 - (1 - t) ** 1.3;
      return u * u * (3 - 2 * u);
    },
  };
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
export function radius(site: Site) {
  return footprintRadius(site.center, site.footprint);
}
export function clearBearing(h: Site, preferred: number, sites: Site[]) {
  const latitudeScale = Math.cos((h.center[1] * Math.PI) / 180);
  const slope = Math.tan((32 * Math.PI) / 180);
  const size = radius(h);
  const neighbors = sites
    .filter((site) => site !== h)
    .map((site) => ({
      east: (site.center[0] - h.center[0]) * 111195 * latitudeScale,
      north: (site.center[1] - h.center[1]) * 111195,
      height: site.displayHeightM ?? site.heightM,
      width: radius(site) + size,
    }))
    .filter(({ east, north }) => Math.hypot(east, north) < 430);
  let best = preferred,
    bestCost = Infinity;
  for (let delta = -90; delta <= 90; delta += 5) {
    const angle = ((preferred + delta) * Math.PI) / 180;
    const sin = Math.sin(angle),
      cos = Math.cos(angle);
    let cost = Math.abs(delta) * 0.25;
    for (const { east, north, height, width } of neighbors) {
      const depth = -east * sin - north * cos;
      if (depth <= 0) continue;
      const across = Math.abs(east * cos - north * sin);
      const overlap = Math.max(0, 1 - across / width);
      cost += overlap * Math.max(0, height - depth * slope);
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = preferred + delta;
    }
  }
  return best;
}
export function focus(
  map: CityMap,
  sites: Site[],
  selected: Site[],
  district?: District,
  animate = animateFlight(map),
) {
  const small = map.transform.width < 768;
  const stack = document.querySelector("[data-stack]")?.getBoundingClientRect();
  const padding = small
    ? {
        top: Math.min(122, map.transform.height * 0.25),
        bottom: map.transform.height * 0.54 + 8,
        left: 16,
        right: 16,
      }
    : {
        top: 96,
        bottom: 52,
        left: stack?.width ? stack.right + 16 : 24,
        right: 24,
      };
  if (selected.length > 1) {
    const points = selected.flatMap((b) =>
      b.footprint.type === "Polygon"
        ? b.footprint.coordinates[0]
        : b.footprint.coordinates.flatMap((p) => p[0]),
    );
    const x = points.map((p) => p[0]),
      y = points.map((p) => p[1]);
    // Use fresh padding even when coming from a tower with a high centre
    // offset. Leave room above the roofs for the campus pin.
    const west = Math.min(...x), east = Math.max(...x);
    const south = Math.min(...y), north = Math.max(...y);
    const { width, height, pixelsPerMeter } = map.transform;
    const span = (east - west) * 88000;
    const depth = (north - south) * 111195;
    const tallest = Math.max(...selected.map((b) => b.displayHeightM ?? b.heightM));
    const pitch = 50;
    const angle = pitch * Math.PI / 180;
    const fit = Math.min(
      (width - padding.left - padding.right) * 0.74 / span,
      (height - padding.top - padding.bottom - 40) * 0.75 /
        (depth * Math.cos(angle) + tallest * Math.sin(angle)),
    );
    const zoom = Math.max(map.getMinZoom(), Math.min(
      18.25,
      map.getZoom() + Math.log2(Math.max(0.05, fit) / pixelsPerMeter),
    ));
    const pixels = pixelsPerMeter * 2 ** (zoom - map.getZoom());
    padding.top += Math.round(tallest * Math.sin(angle) * pixels + 32);
    map.easeTo({
      center: [(west + east) / 2, (south + north) / 2],
      zoom,
      bearing: 0,
      pitch,
      padding,
      animate,
      duration: 950,
    });
    return;
  }
  const site = selected[0];
  if (!site && !district) return;
  function buildingView(site: Site) {
    const anchor = buildingAnchor(site);
    const h = anchor.orbitHeight;
    const { width, height, pixelsPerMeter, cameraToCenterDistance } =
      map.transform;
    const tower = OFFICE_TOWERS.get(site.id);
    const pitch = tower ? 58 : site.widePitch ?? 58;
    const angle = (pitch * Math.PI) / 180;
    const room = Math.max(80, height - padding.top - padding.bottom);
    // Invert the perspective projection in projectHeight, then place the
    // ground below centre so both the roof label and street stay in view.
    const target = Math.max(40, (room - 48) * 0.72);
    const depth = Math.cos(angle) / cameraToCenterDistance;
    const fit = Math.min(
      (width - padding.left - padding.right) / (2.9 * radius(site)),
      room / (1.7 * radius(site)),
      target / (h * (Math.sin(angle) + target * depth)),
    );
    const zoom = Math.min(
      18.25,
      map.getZoom() + Math.log2(Math.max(0.05, fit) / pixelsPerMeter),
    );
    const pixels = h * pixelsPerMeter * 2 ** (zoom - map.getZoom());
    const projected = (pixels * Math.sin(angle)) / (1 - pixels * depth);
    padding.top += Math.round(Math.min(room * 0.8, projected + 32));
    return {
      center: anchor.orbitCenter,
      zoom,
      pitch,
      bearing:
        tower?.bearing ?? site.wideAngles?.[0] ??
        clearBearing(site, map.getBearing(), sites),
    };
  }
  const view = district
    ? {
        center: district.center,
        zoom: district.zoom,
        bearing: district.bearing,
        pitch: 53,
      }
    : buildingView(site);
  if (!animate) map.jumpTo({ ...view, padding });
  else if (map.getCenter().distanceTo(map.unproject(map.project(view.center))) < 800)
    map.easeTo({ ...view, padding, duration: 740 });
  else map.flyTo({ ...view, padding, ...flight(map, view.center) });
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
// Match the pitched perspective of the ground projection, including camera padding.
export function roof(map: CityMap, site: Site): Point {
  const { pinCenter, pinHeight } = buildingAnchor(site);
  return projectHeight(map, pinCenter, pinHeight);
}
