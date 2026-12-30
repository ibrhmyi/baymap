import type { Map as CityMap, LngLat } from "maplibre-gl";

/**
 * San Francisco's ground. The map drapes streets, water and the city mass
 * over elevation tiles (scripts/pipeline/terrain.ts) and lifts every
 * extruded building by the ground under its centroid. The hand-built WebGL
 * layers (facades, rooftop logos, landmark models) are lifted here the
 * same way, so they stay on their buildings on Nob Hill or Telegraph Hill.
 */
export const TERRAIN_SOURCE = "terrain";

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const PI_4 = Math.PI / 4;

/** Inline Web Mercator [0..1] coordinates without allocating a MercatorCoordinate object. */
export function mercXY(lng: number, lat: number): [number, number] {
  return [
    (180 + lng) / 360,
    (180 - RAD2DEG * Math.log(Math.tan(PI_4 + lat * DEG2RAD * 0.5))) / 360,
  ];
}

type Elevation = {
  getElevationForLngLatZoom(lnglat: LngLat, zoom: number): number;
};

/**
 * Ground height in metres (with exaggeration) at a point, read from the
 * same elevation tiles MapLibre lifts its extrusions with; undefined
 * while the map has no terrain.
 */
export function groundOf(map: CityMap) {
  const terrain = (map as unknown as { terrain?: Elevation | null }).terrain;
  if (!terrain) return undefined;
  const LL = map.getCenter().constructor as new (
    lng: number,
    lat: number,
  ) => LngLat;
  const zoom = Math.max(10, Math.min(15, Math.floor(map.getZoom())));
  const scratch = new LL(0, 0);
  return (lng: number, lat: number) => {
    scratch.lng = lng;
    scratch.lat = lat;
    return terrain.getElevationForLngLatZoom(scratch, zoom);
  };
}

/**
 * Calls back (debounced) whenever ground heights may have changed: the
 * terrain turned on, more elevation tiles arrived, or the zoom moved to a
 * finer or coarser set of them. Returns the unsubscribe function.
 */
export function onGroundChange(map: CityMap, callback: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastZoom = -1;
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(callback, 120);
  };
  const onData = (e: { sourceId?: string; sourceDataType?: string }) => {
    if (e.sourceId === TERRAIN_SOURCE && e.sourceDataType !== "metadata") soon();
  };
  const onZoom = () => {
    const z = Math.floor(map.getZoom());
    if (z !== lastZoom) {
      lastZoom = z;
      soon();
    }
  };
  map.on("terrain", soon);
  map.on("sourcedata", onData);
  map.on("zoomend", onZoom);
  soon();
  return () => {
    clearTimeout(timer);
    map.off("terrain", soon);
    map.off("sourcedata", onData);
    map.off("zoomend", onZoom);
  };
}

/**
 * Keeps the camera aimed at the ground, not at the height it started from.
 *
 * On a flight MapLibre 5.24 works out the ground's height for each frame, then
 * overwrites it with the flight's own copy of the camera, which never got it.
 * Coit Tower was framed from 85 m too low, Twin Peaks from 245 m. Hand the
 * height back through the hook that copy passes through.
 *
 * Elevation tiles can also arrive after the camera has: on the opening view,
 * or at the end of a short flight. Until the map has drawn once in full, lift
 * the view with them at once; later on, ease it. Close-ups hold a height of
 * their own (orbit.ts) and are left alone.
 */
export function standOnGround(map: CityMap) {
  let drawn = false;
  map.transformCameraUpdate = () =>
    map.isMoving() ? { elevation: map.getCenterElevation() } : {};
  const settle = () => {
    const { terrain } = map as unknown as { terrain?: Elevation | null };
    if (!terrain || map.isMoving() || !map.getCenterClampedToGround()) return;
    // The zoom MapLibre reads its own target at, or the two never agree.
    const ground = terrain.getElevationForLngLatZoom(
      map.getCenter(),
      map.transform.tileZoom,
    );
    if (Math.abs(ground - map.getCenterElevation()) < 0.5) return;
    if (drawn) map.easeTo({ duration: 400 });
    else map.setCenterElevation(ground);
  };
  const stop = onGroundChange(map, settle);
  map.on("moveend", settle);
  map.on("idle", () => {
    settle();
    if (drawn) return;
    drawn = true;
    stop();
    map.off("moveend", settle);
  });
}

type TileID = { key: string; canonical: { x: number; y: number; z: number } };

/**
 * Where one tile lies in the elevation tile `dem`, the same or a wider one:
 * the column-major matrix MapLibre's shaders look heights up with.
 */
export function demMatrix(tile: TileID["canonical"], dem: TileID["canonical"]) {
  // The camera asks at its own zoom, 19.5, with the x and y of a tile at 19.
  const across = 2 ** (Math.floor(tile.z) - dem.z);
  const scale = 1 / (8192 * across);
  const at = (i: number) => (i % across) / across;
  return new Float64Array([scale, 0, 0, 0, 0, scale, 0, 0, 0, 0, 0, 0, at(tile.x), at(tile.y), 0, 1]);
}

/**
 * Stands new buildings on their own ground. Until a tile's elevation loads,
 * MapLibre 5.24 borrows a wider tile's, but past the source's last zoom it
 * reads that one as if it were the tile itself. Buildings took their height
 * from hills across town: after a flight whole blocks hung in the air, or sank
 * and left their glass hollow. It caches each lookup, so put the right one
 * there first.
 */
export function borrowGround(map: CityMap) {
  const terrain = map.terrain as unknown as {
    getTerrainData(id: TileID): unknown;
    getElevationForLngLatZoom(lnglat: LngLat, zoom: number): number;
    pointCoordinate?(p: { x: number; y: number }): unknown;
    tileManager: { getSourceTile(id: TileID, parents: true): { tileID: TileID } | undefined };
    _demMatrixCache: Record<string, { matrix: Float64Array; coord: TileID }>;
  };
  const read = terrain.getTerrainData.bind(terrain);
  terrain.getTerrainData = (id) => {
    const dem = terrain.tileManager.getSourceTile(id, true);
    if (dem)
      terrain._demMatrixCache[dem.toString() + dem.tileID.key + id.key] ??= {
        matrix: demMatrix(id.canonical, dem.tileID.canonical),
        coord: id,
      };
    return read(id);
  };
  // MapLibre's pointCoordinate() renders a coords FBO and calls synchronous
  // gl.readPixels() on every queryRenderedFeatures / unproject call, stalling
  // the GPU hundreds of times during hover and label placement. Intersect the
  // camera ray against cached DEM elevation tiles on the CPU instead.
  const tr = map.transform as unknown as {
    _pixelMatrixInverse?: Float64Array;
    worldSize: number;
    elevation: number;
    tileZoom: number;
    screenPointToMercatorCoordinateAtZ(p: { x: number; y: number }, z?: number): {
      constructor: new (x: number, y: number, z: number) => unknown;
    };
  };
  const orig = terrain.pointCoordinate?.bind(terrain);
  if (!orig || !tr?.screenPointToMercatorCoordinateAtZ) return;
  const LL = map.getCenter().constructor as new (lng: number, lat: number) => LngLat;
  const MC = tr.screenPointToMercatorCoordinateAtZ({ x: 0, y: 0 }, 0).constructor;
  const scratch = new LL(0, 0);
  const elevAt = (mx: number, my: number, zoom: number) => {
    scratch.lng = mx * 360 - 180;
    scratch.lat = RAD2DEG * 2 * Math.atan(Math.exp((180 - my * 360) * DEG2RAD)) - 90;
    return terrain.getElevationForLngLatZoom(scratch, zoom);
  };
  terrain.pointCoordinate = (p) => {
    const m = tr._pixelMatrixInverse;
    if (!m) return orig(p);
    const ax = m[0] * p.x + m[4] * p.y + m[12];
    const ay = m[1] * p.x + m[5] * p.y + m[13];
    const az = m[2] * p.x + m[6] * p.y + m[14];
    const aw = m[3] * p.x + m[7] * p.y + m[15];
    const nw = aw - m[11];
    const fw = aw + m[11];
    if (!nw || !fw) return null;
    const inv = 1 / tr.worldSize;
    const elev = tr.elevation;
    const x0 = ((ax - m[8]) / nw) * inv;
    const y0 = ((ay - m[9]) / nw) * inv;
    const z0 = (az - m[10]) / nw + elev;
    const x1 = ((ax + m[8]) / fw) * inv;
    const y1 = ((ay + m[9]) / fw) * inv;
    const z1 = (az + m[10]) / fw + elev;
    const dz = z1 - z0;
    if ((z0 > 320 && z1 > 320) || (z0 < -5 && z1 < -5)) return null;
    let t0 = 0;
    let t1 = 1;
    if (dz < -1e-6) {
      t0 = Math.max(0, (320 - z0) / dz);
      t1 = Math.min(1, (-5 - z0) / dz);
    } else if (dz > 1e-6) {
      t0 = Math.max(0, (-5 - z0) / dz);
      t1 = Math.min(1, (320 - z0) / dz);
    }
    if (t1 <= t0) return null;
    const zoom = Math.max(10, Math.min(15, Math.floor(tr.tileZoom)));
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dt = (t1 - t0) / 24;
    let prevT = t0;
    if (z0 + dz * t0 - elevAt(x0 + dx * t0, y0 + dy * t0, zoom) <= 0) {
      const mx = x0 + dx * t0;
      const my = y0 + dy * t0;
      return new MC(mx, my, elevAt(mx, my, zoom));
    }
    for (let i = 1; i <= 24; i++) {
      const t = i === 24 ? t1 : t0 + dt * i;
      const mx = x0 + dx * t;
      const my = y0 + dy * t;
      if (z0 + dz * t - elevAt(mx, my, zoom) <= 0) {
        let lo = prevT;
        let hi = t;
        for (let b = 0; b < 6; b++) {
          const mid = 0.5 * (lo + hi);
          if (z0 + dz * mid - elevAt(x0 + dx * mid, y0 + dy * mid, zoom) <= 0) hi = mid;
          else lo = mid;
        }
        const hit = 0.5 * (lo + hi);
        const hx = x0 + dx * hit;
        const hy = y0 + dy * hit;
        return new MC(hx, hy, elevAt(hx, hy, zoom));
      }
      prevT = t;
    }
    return null;
  };
}

/**
 * A polygon's centroid as MapLibre takes it for lifting an extrusion: the
 * average of every ring's vertices (holes too), a closing vertex skipped.
 */
export function polygonCentroid(rings: number[][][]): [number, number] {
  let x = 0,
    y = 0,
    n = 0;
  for (const ring of rings)
    ring.forEach((p, i) => {
      const last = ring.length - 1;
      if (i === last && ring[0][0] === p[0] && ring[0][1] === p[1]) return;
      x += p[0];
      y += p[1];
      n++;
    });
  return n ? [x / n, y / n] : [0, 0];
}

/**
 * MapLibre checks every framebuffer it makes (one per hillshade tile and per
 * terrain tile, dozens on each flight) with checkFramebufferStatus, a query
 * the browser can only answer by waiting for the GPU: ~400 ms of stalls on a
 * fly-in. MapLibre only makes plain RGBA framebuffers, which are always
 * complete, and the check only exists to throw if one is not.
 */
export function skipFramebufferChecks(map: CityMap) {
  const gl = (
    map as unknown as {
      painter?: { context?: { gl?: WebGLRenderingContext } };
    }
  ).painter?.context?.gl;
  if (!gl) return;
  const complete = gl.FRAMEBUFFER_COMPLETE;
  gl.checkFramebufferStatus = () => complete;
}
