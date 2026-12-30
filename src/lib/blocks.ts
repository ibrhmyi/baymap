import { HIDDEN } from "./mapStyle";
import { SCULPTED_MONUMENT_BUILDING_IDS } from "./sculpted";
import { monumentHeight, ROOF_CAP_M } from "./colors";
import type { RoofPlan } from "./rooftops";
import { shadowMap, SHADOW_SPAN_M } from "./shadowMap";
import {
  inFrame,
  sunContactFragment,
  sunFragment,
  sunSoftFragment,
  sunVertex,
  type SunMesh,
  type SunRange,
  type Sunlight,
} from "./sun";
import type { Map as CityMap, MercatorCoordinate } from "maplibre-gl";
import { groundOf, mercXY, onGroundChange, polygonCentroid } from "./terrain";
import { addGround, addRoof, addShell, clampRing } from "./shell";
import type { Site, Point } from "./catalog";

// Pre-index HIDDEN by building height so 99%+ of city buildings reject in O(1) with zero allocations.
const HIDDEN_BY_HEIGHT = new Map<number, [number, number, number][]>();
for (const [h, lng, lat, from = 0] of HIDDEN) {
  const list = HIDDEN_BY_HEIGHT.get(h);
  if (list) list.push([lng, lat, from]);
  else HIDDEN_BY_HEIGHT.set(h, [[lng, lat, from]]);
}

function isHiddenBlock(top: number, z: number, outer: number[][] | undefined): boolean {
  const entries = HIDDEN_BY_HEIGHT.get(top);
  if (!entries || !outer?.length) return false;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of outer) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return entries.some(
    ([lng, lat, from]) =>
      z >= from && x0 - 5e-5 < lng && lng < x1 + 5e-5 && y0 - 5e-5 < lat && lat < y1 + 5e-5,
  );
}

const blockVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec2 grid;
layout(location=2) in vec3 material;
${sunVertex}
uniform mat4 projection;
uniform float unit;
out vec2 uv;
out vec2 masonry;
flat out vec3 style;
void main() {
  // Step a plain wall's lookup off its own face, or it speckles itself
  // wherever the sun runs along it. Its uv.x is the way it faces.
  bool shell = material.y == -11.;
  ray = projectSun(position + (shell ? .6*vec3(cos(grid.x),sin(grid.x),0.) : vec3(0.)));
  gl_Position = projection * vec4(position * unit, 1.);
  gl_Position.z -= (material.y < -1.5 ? .000041 : .000025) * gl_Position.w;
  uv = grid;
  // Townsend's brick faces run diagonally across the map grid.
  masonry = position.xz * vec2(1.414214, 1.);
  style = material;
}`;

// Lightweight city-scale shadow shader (plain walls, roofs, and ground only).
// Close-up materials (roofs, sidewalks, brick, metal, floor lamps) load lazily
// from blocksCloseUp.ts only once the camera zooms past z = 16.
const cityShadowFragment = `#version 300 es
precision highp float;
${sunFragment}
${sunSoftFragment}
${sunContactFragment}
in vec2 uv;
flat in vec3 style;
uniform float opacity;
uniform float daylight;
out vec4 color;
void main() {
  bool wall = style.y == -11.;
  bool ground = style.y == -12.;
  float px = fwidth(uv.y);
  float rim = wall
    ? (1. - smoothstep(.2, .2 + max(px, .12), uv.y)) * (1. - smoothstep(1.2, 6.5, px))
    : 0.;
  if (wall && style.z <= 0.) {
    if (rim <= .001) discard;
    color = vec4(vec3(1., .95, .89) * (rim * .12 * opacity), 0.);
    return;
  }
  vec2 reach = abs(ray.xy - .5);
  float far = max(reach.x, reach.y);
  if (far >= .5 && !wall) discard;
  float shadow = far < .5 ? softShade() : 0.;
  if (ground) {
    if (shadow <= .001) discard;
    color = vec4(0., 0., 0., .68 * shadow * opacity);
    return;
  }
  float dark = wall
    ? .62 * shadow * smoothstep(0., .25, style.z)
    : 1. - contact() * (1. - .66 * shadow);
  float sun = daylight * (1. - shadow) * (1. - smoothstep(.32, .5, far));
  float lit = sun * (wall ? .21 * style.z : .11) + rim * (.12 + .18 * style.z * sun);
  color = vec4(vec3(1., .95, .89) * lit * opacity, dark * opacity);
}`;

function expandBounds(v: number[], mn: [number, number, number], mx: [number, number, number]) {
  for (let i = 0; i < v.length; i += 8) {
    const vx = v[i], vy = v[i + 1], vz = v[i + 2];
    if (vx < mn[0]) mn[0] = vx;
    if (vx > mx[0]) mx[0] = vx;
    if (vy < mn[1]) mn[1] = vy;
    if (vy > mx[1]) mx[1] = vy;
    if (vz < mn[2]) mn[2] = vz;
    if (vz > mx[2]) mx[2] = vz;
  }
}

type QuadEntry = {
  key: string;
  vao: WebGLVertexArrayObject | null;
  buf: WebGLBuffer | null;
  frontRange: SunRange;
  backRange?: SunRange;
  frontCount: number;
  min: [number, number, number];
  max: [number, number, number];
  lastUsed: number;
};

const QUAD_DIV = 4;
const MAX_CACHED_QUADS = 192;
const minHeightFor = (z: number) => (z > 16 ? 3 : z < 13.5 ? 12 : z < 15 ? 8 : 5);
const hideAt15For = (z: number) => (z >= 15 ? 15 : 0);

// Reuse MapLibre's resident city tiles. The higher towers already have glass
// facades in the skyline mesh. These local panels fill in the streets below.
export function neighborhood(
  gl: WebGL2RenderingContext,
  map: CityMap,
  Mercator: typeof MercatorCoordinate,
  origin: MercatorCoordinate,
  sun: Sunlight,
  sites: Site[],
  plan: RoofPlan | undefined,
  compile: (
    gl: WebGL2RenderingContext,
    vs: string,
    fs: string,
    name: string,
  ) => WebGLProgram | undefined,
) {
  const compiledCity = compile(gl, blockVertex, cityShadowFragment, "neighborhood-city");
  if (!compiledCity) return;
  const cityProg = {
    p: compiledCity,
    m: gl.getUniformLocation(compiledCity, "projection"),
    u: gl.getUniformLocation(compiledCity, "unit"),
    o: gl.getUniformLocation(compiledCity, "opacity"),
    d: gl.getUniformLocation(compiledCity, "daylight"),
  };
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  const unit = origin.meterInMercatorCoordinateUnits();
  const invUnit = 1 / unit;
  const shadows = shadowMap(gl, unit, compile);
  const quadCache = new Map<string, QuadEntry>();
  let activeQuads: QuadEntry[] = [];
  let useTick = 0;
  let closeUpCtrl: ReturnType<typeof import("./blocksCloseUp").createCloseUp> | undefined;
  let closeUpLoading = false;
  let disposed = false;
  let count = 0;
  let frontDrawCount = 0;
  let backCount = 0;
  let office: Site | undefined;
  let detailCount = 0;
  let groundCount = 0;
  let overlayShadowRanges: SunRange[] = [];
  let shadowVersion = -1;
  let dirty = true;
  let shadowDirty = false;
  let focused = false;
  let quiet = new Set<string>();
  let centerX = Infinity;
  let centerY = Infinity;
  let coverage = 0;
  let lastSpan = SHADOW_SPAN_M;
  let lastMinHeight = -1;
  let lastHideAt15 = -1;
  let wasCloseUp = false;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  const markDirty = () => {
    dirty = true;
  };
  const refresh = () => {
    if (disposed) return;
    clearTimeout(refreshTimer);
    refreshTimer = undefined;
    markDirty();
    map.triggerRepaint();
  };
  const scheduleRefresh = (delay = 160) => {
    if (disposed) return;
    markDirty();
    if (!count && !activeQuads.length) {
      map.triggerRepaint();
      return;
    }
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
      refreshTimer = undefined;
      if (!disposed) map.triggerRepaint();
    }, delay);
  };
  const markShadowDirty = () => {
    if (disposed) return;
    shadowDirty = true;
    map.triggerRepaint();
  };

  function localXY(lng: number, lat: number): Point {
    const [mx, my] = mercXY(lng, lat);
    return [(mx - origin.x) * invUnit, (my - origin.y) * invUnit];
  }
  function local([lng, lat]: number[]): Point {
    return localXY(lng, lat);
  }

  function ensureCloseUp() {
    if (closeUpCtrl || closeUpLoading || disposed) return;
    closeUpLoading = true;
    import("./blocksCloseUp").then(
      ({ createCloseUp }) => {
        if (disposed) return;
        closeUpCtrl = createCloseUp(
          gl, map, origin, unit, sun, sites, plan,
          local, localXY, blockVertex, compile,
          () => scheduleRefresh(160),
          markShadowDirty,
        );
        if (office) closeUpCtrl.setOffice(office);
        if (map.getZoom() > 16) refresh();
      },
      () => {
        closeUpLoading = false;
      },
    );
  }
  const sourceChanged = (event: { sourceId?: string; sourceDataType?: string }) => {
    if (event.sourceId !== "city" || event.sourceDataType === "metadata") return;
    scheduleRefresh(160);
  };
  const stop = onGroundChange(map, () => {
    if (map.getZoom() >= 11.8) scheduleRefresh(160);
    else markDirty();
  });
  // Rotating around a landmark keeps the same footprint set.
  const moved = () => {
    const zoom = map.getZoom();
    if (zoom >= 15.6) ensureCloseUp();
    const c = map.getCenter();
    const [x, y] = localXY(c.lng, c.lat);
    const closeUp = zoom > 16;
    if (
      closeUp !== wasCloseUp ||
      minHeightFor(zoom) !== lastMinHeight ||
      hideAt15For(zoom) !== lastHideAt15 ||
      Math.hypot(x - centerX, y - centerY) > coverage * 0.2 ||
      Math.abs(radius() - coverage) > coverage * 0.2 ||
      Math.abs(shadowSpan() - lastSpan) > 1
    ) {
      refresh();
    }
  };
  map.on("moveend", moved);
  map.on("sourcedata", sourceChanged);

  function shadowSpan() {
    const zoom = map.getZoom();
    if (zoom >= 16) return SHADOW_SPAN_M;
    const { width, height, pixelsPerMeter } = map.transform;
    const padding = map.getPadding();
    const visibleW = Math.max(320, width - (padding.left ?? 0) - (padding.right ?? 0));
    const viewM = Math.max(visibleW, height) / Math.max(0.05, pixelsPerMeter);
    const bucket = Math.ceil((viewM * 0.95) / 320) * 320;
    return Math.min(4800, Math.max(SHADOW_SPAN_M, bucket));
  }

  function radius() {
    const zoom = map.getZoom();
    if (zoom > 16) {
      const { width, height, pixelsPerMeter } = map.transform;
      return Math.min(440, Math.max(240, Math.max(width, height) / pixelsPerMeter));
    }
    return Math.min(1800, shadowSpan() * 0.52);
  }

  function bindBlockAttrs(targetVao: WebGLVertexArrayObject | null, targetBuf: WebGLBuffer | null, data: Float32Array, usage: number) {
    gl.bindVertexArray(targetVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 20);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    gl.bindVertexArray(null);
  }

  function buildQuadEntry(key: string, frontV: number[], backV: number[]): QuadEntry {
    const totalFloats = frontV.length + backV.length;
    const min: [number, number, number] = [Infinity, Infinity, Infinity];
    const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    expandBounds(frontV, min, max);
    expandBounds(backV, min, max);
    const frontCount = frontV.length / 8;
    const totalCount = totalFloats / 8;
    let quadVao: WebGLVertexArrayObject | null = null;
    let quadBuf: WebGLBuffer | null = null;
    if (totalFloats > 0) {
      const flat = new Float32Array(totalFloats);
      flat.set(frontV, 0);
      if (backV.length) flat.set(backV, frontV.length);
      quadVao = gl.createVertexArray();
      quadBuf = gl.createBuffer();
      bindBlockAttrs(quadVao, quadBuf, flat, gl.STATIC_DRAW);
    }
    return {
      key,
      vao: quadVao,
      buf: quadBuf,
      frontRange: { start: 0, end: frontCount, min, max, lift: 0 },
      backRange: backV.length ? { start: frontCount, end: totalCount, min, max, lift: 0 } : undefined,
      frontCount,
      min,
      max,
      lastUsed: ++useTick,
    };
  }

  function rebuild() {
    const zoom = map.getZoom();
    const closeUp = zoom > 16;
    wasCloseUp = closeUp;
    lastSpan = shadowSpan();
    const ground = groundOf(map);
    const center = map.getCenter();
    [centerX, centerY] = localXY(center.lng, center.lat);
    coverage = radius();
    if (closeUp) closeUpCtrl?.beginRebuild(ground);

    // At city scale, skip low 1-2 story sheds whose sub-pixel shadows add vertex
    // load without visual benefit; include them progressively on zoom-in.
    const minHeight = minHeightFor(zoom);
    const hideAt15 = hideAt15For(zoom);
    lastMinHeight = minHeight;
    lastHideAt15 = hideAt15;
    const groundTag = ground ? 1 : 0;
    const needBack = minHeight < 8;
    const features = map.querySourceFeatures("city", {
      sourceLayer: "city",
      filter: [">=", ["get", "h"], minHeight],
    });
    const byTile = new Map<string, { edge: number[]; list: typeof features }>();
    for (let f = 0; f < features.length; f++) {
      const feat = features[f];
      const { _x, _y, _z } = feat;
      const tile = `${_z}/${_x}/${_y}`;
      let group = byTile.get(tile);
      if (!group) {
        const invScale = 1 / 2 ** _z;
        const edge = [
          (_x * invScale - origin.x) * invUnit,
          (_y * invScale - origin.y) * invUnit,
          ((_x + 1) * invScale - origin.x) * invUnit,
          ((_y + 1) * invScale - origin.y) * invUnit,
        ];
        group = { edge, list: [] };
        byTile.set(tile, group);
      }
      group.list.push(feat);
    }

    const tri = closeUp ? closeUpCtrl?.tri : undefined;
    const nextActive: QuadEntry[] = [];
    const activeKeys = new Set<string>();
    const minX = centerX - coverage, maxX = centerX + coverage;
    const minY = centerY - coverage, maxY = centerY + coverage;
    for (const [tile, { edge, list }] of byTile) {
      if (edge[2] < minX || edge[0] > maxX || edge[3] < minY || edge[1] > maxY) continue;
      const w = edge[2] - edge[0], h = edge[3] - edge[1];
      const qw = w / QUAD_DIV, qh = h / QUAD_DIV;
      const qx0 = Math.max(0, Math.floor((minX - edge[0]) / qw));
      const qx1 = Math.min(QUAD_DIV - 1, Math.floor((maxX - edge[0]) / qw));
      const qy0 = Math.max(0, Math.floor((minY - edge[1]) / qh));
      const qy1 = Math.min(QUAD_DIV - 1, Math.floor((maxY - edge[1]) / qh));

      const missing = new Map<number, { key: string; front: number[]; back: number[] }>();
      for (let qy = qy0; qy <= qy1; qy++) {
        for (let qx = qx0; qx <= qx1; qx++) {
          const cacheKey = `${tile}/${qx}/${qy}:${minHeight}:${groundTag}:${hideAt15}`;
          activeKeys.add(cacheKey);
          const hit = quadCache.get(cacheKey);
          if (hit) {
            hit.lastUsed = ++useTick;
            if (hit.vao) nextActive.push(hit);
          } else {
            missing.set(qy * QUAD_DIV + qx, { key: cacheKey, front: [], back: [] });
          }
        }
      }

      if (missing.size > 0 || (closeUp && office)) {
        const invQw = 1 / Math.max(1, qw), invQh = 1 / Math.max(1, qh);
        for (let f = 0; f < list.length; f++) {
          const { geometry, properties } = list[f];
          if (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon") continue;
          const top = Number(properties.h);
          const height = top - Number(properties.b ?? 0);
          if (height < minHeight) continue;
          const polygons =
            geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
          for (let p = 0; p < polygons.length; p++) {
            const polygon = polygons[p];
            if (!polygon.length || !polygon[0]?.length) continue;
            if (isHiddenBlock(top, hideAt15, polygon[0])) continue;
            const at = polygonCentroid(polygon);
            const [x, y] = localXY(at[0], at[1]);
            const qx = Math.max(0, Math.min(QUAD_DIV - 1, Math.floor((x - edge[0]) * invQw)));
            const qy = Math.max(0, Math.min(QUAD_DIV - 1, Math.floor((y - edge[1]) * invQh)));
            const bucket = missing.get(qy * QUAD_DIV + qx);
            const wantGlass = closeUp && office && height >= 4 && Math.abs(x - centerX) <= coverage && Math.abs(y - centerY) <= coverage;
            if (!bucket && !wantGlass) continue;
            const z = (ground?.(at[0], at[1]) ?? 0) + top;
            const rings = polygon.map((r) => r.map(local));
            if (wantGlass) closeUpCtrl?.addGlass(rings[0], z - height, z);
            if (bucket) {
              const clamped = rings.map((r) => clampRing(r, edge));
              addShell(bucket.front, clamped, z - height, z, tri, needBack ? bucket.back : null);
            }
          }
        }
        for (const bucket of missing.values()) {
          const entry = buildQuadEntry(bucket.key, bucket.front, bucket.back);
          quadCache.set(bucket.key, entry);
          if (entry.vao) nextActive.push(entry);
        }
      }
    }
    activeQuads = nextActive;
    if (quadCache.size > MAX_CACHED_QUADS) {
      const evictable = [...quadCache.values()]
        .filter((e) => !activeKeys.has(e.key))
        .sort((a, b) => a.lastUsed - b.lastUsed);
      let over = quadCache.size - MAX_CACHED_QUADS;
      for (let i = 0; i < evictable.length && over > 0; i++, over--) {
        const old = evictable[i];
        quadCache.delete(old.key);
        if (old.vao) gl.deleteVertexArray(old.vao);
        if (old.buf) gl.deleteBuffer(old.buf);
      }
    }

    const frontV: number[] = [];
    const backV: number[] = [];
    const detailV: number[] = [];
    if (!office || !closeUp) {
      // Vacant buildings need full shadow shells; at city scale, company
      // buildings also get flat roof caps so their roofs catch and cast shade.
      for (const site of sites) {
        if (SCULPTED_MONUMENT_BUILDING_IDS.has(site.id)) continue;
        const [x, y] = localXY(site.center[0], site.center[1]);
        if (Math.abs(x - centerX) > coverage || Math.abs(y - centerY) > coverage) continue;
        const parts = site.massing
          ? site.massing.map((p) => ({ rings: p.polygon, base: p.base, top: Math.max(p.top, p.base + 3, 6) }))
          : (site.footprint.type === "Polygon" ? [site.footprint.coordinates] : site.footprint.coordinates)
              .map((rings) => ({ rings, base: 0, top: Math.max(6, site.displayHeightM ?? monumentHeight(site)) }));
        for (const { rings, base, top } of parts) {
          const centroid = polygonCentroid(rings);
          const lift = ground?.(centroid[0], centroid[1]) ?? 0;
          const mapped = rings.map((ring) => ring.map(local));
          if (!site.tenants.length) {
            addShell(frontV, mapped, lift + base, lift + top, tri, needBack ? backV : null);
          } else if (!closeUp) {
            addRoof(frontV, mapped, lift + top + ROOF_CAP_M);
          }
        }
      }
    }
    const terrain = (x: number, y: number) => {
      if (!ground) return 0;
      const { lng, lat } = new Mercator(origin.x + x * unit, origin.y + y * unit, 0).toLngLat();
      return ground(lng, lat);
    };
    const paveVerts: number[] = [];
    if (closeUp) {
      if (!closeUpCtrl) ensureCloseUp();
      else closeUpCtrl.append(
        (_x, _y, fn) => fn(frontV),
        (_x, _y, fn) => fn(detailV),
        paveVerts, centerX, centerY, coverage, ground, terrain, quiet,
      );
    }
    // Last in the buffer: the ground catches shadows and casts none.
    const groundVerts: number[] = [];
    const halfSpan = lastSpan / 2;
    const step = closeUp ? 10 : Math.max(25, Math.round(halfSpan / 28));
    addGround(groundVerts, centerX, centerY, halfSpan, step, terrain);

    const flat = new Float32Array(
      frontV.length + paveVerts.length + backV.length + detailV.length + groundVerts.length,
    );
    let offset = 0;
    const pushSection = (src: number[]) => {
      const start = offset / 8;
      if (src.length) {
        flat.set(src, offset);
        offset += src.length;
      }
      return { start, end: offset / 8 };
    };
    const frontSec = pushSection(frontV);
    const paveSec = pushSection(paveVerts);
    const backSec = pushSection(backV);
    count = offset / 8;
    const detailSec = pushSection(detailV);
    pushSection(groundVerts);

    frontDrawCount = paveSec.end;
    backCount = backSec.end - backSec.start;
    detailCount = detailSec.end - detailSec.start;
    groundCount = groundVerts.length / 8;
    overlayShadowRanges = [];
    const addShadowRange = (sec: { start: number; end: number }, src: number[]) => {
      if (sec.end <= sec.start) return;
      const mn: [number, number, number] = [Infinity, Infinity, Infinity];
      const mx: [number, number, number] = [-Infinity, -Infinity, -Infinity];
      expandBounds(src, mn, mx);
      overlayShadowRanges.push({ start: sec.start, end: sec.end, min: mn, max: mx, lift: 0 });
    };
    addShadowRange(frontSec, frontV);
    addShadowRange(detailSec, detailV);

    bindBlockAttrs(vao, buffer, flat, gl.DYNAMIC_DRAW);
    if (closeUp) closeUpCtrl?.finishRebuild(ground, centerX, centerY, coverage, quiet);
    else closeUpCtrl?.clearReady();
    dirty = false;
  }

  return {
    get reflections() {
      return closeUpCtrl?.reflections;
    },
    /** One building is the subject; the rest of the block steps back. */
    setFocused(on: boolean) {
      focused = on;
    },
    /** Companies filtered out of the map go back to a plain roof. */
    setQuiet(ids: Set<string>) {
      if (ids.size === quiet.size && [...ids].every((id) => quiet.has(id))) return;
      quiet = new Set(ids);
      if (wasCloseUp || map.getZoom() > 16) markDirty();
    },
    setOffice(site: Site | undefined) {
      if (site === office) return;
      office = site;
      closeUpCtrl?.setOffice(site);
      detailCount = 0;
      if (wasCloseUp || map.getZoom() > 16) markDirty();
    },
    prepare(walls: SunMesh) {
      if (map.getZoom() < 11.8 || map.isMoving()) return;
      const lmVersion = sun.landmarkVersion ? sun.landmarkVersion() : sun.landmark().count;
      if (!dirty && !shadowDirty && (!shadows || lmVersion === shadowVersion)) return;
      if (!map.isSourceLoaded("city")) return;
      if (dirty) rebuild();
      if (shadows) {
        const landmarkMeshes = sun.landmarks ? sun.landmarks() : [sun.landmark()];
        const oldMeshes = wasCloseUp && closeUpCtrl ? closeUpCtrl.oldMeshes() : [];
        const casters: SunMesh[] = [...landmarkMeshes, walls];
        if (overlayShadowRanges.length) {
          casters.push({ vao, count: count + detailCount, ranges: overlayShadowRanges, origin, scale: 1 });
        }
        for (const q of activeQuads) {
          if (q.vao && q.frontCount > 0) {
            casters.push({ vao: q.vao, count: q.frontCount, ranges: [q.frontRange], origin, scale: 1 });
          }
        }
        for (const m of oldMeshes) casters.push(m);
        shadows.render(
          Mercator.fromLngLat(map.getCenter()),
          casters,
          lastSpan,
        );
        shadowVersion = lmVersion;
        shadowDirty = false;
        sun.bind = shadows.bind;
      }
    },
    draw(matrix: Float32Array, lamps?: Float32Array) {
      const zoom = map.getZoom();
      if (zoom < 11.8 || map.getPitch() < 1) return;
      if (zoom >= 15.6) ensureCloseUp();

      if (count || detailCount || groundCount || activeQuads.length) {
        const detailProg = closeUpCtrl?.prog;
        const a = zoom > 16 && detailProg ? detailProg : cityProg;
        gl.useProgram(a.p);
        sun.bind?.(a.p, { vao, count: count || 1, origin, scale: 1 });
        gl.uniformMatrix4fv(a.m, false, matrix);
        gl.uniform1f(a.u, unit);
        const zoomFade = Math.max(0, Math.min(1, (zoom - 11.8) / 0.7));
        const baseOpacity =
          zoom > 16
            ? 0.84
            : 0.80 + 0.04 * Math.max(0, Math.min(1, (zoom - 14) / 2));
        gl.uniform1f(a.o, baseOpacity * zoomFade);
        gl.uniform1f(a.d, focused ? 0.18 : 1);
        const drawBack = zoom > 15.5;

        if (count || detailCount || groundCount) {
          gl.bindVertexArray(vao);
          if (sun.bind && groundCount)
            gl.drawArrays(gl.TRIANGLES, count + detailCount, groundCount);
          if (frontDrawCount) gl.drawArrays(gl.TRIANGLES, 0, frontDrawCount);
          if (drawBack && backCount) gl.drawArrays(gl.TRIANGLES, frontDrawCount, backCount);
          if (detailCount && zoom > 16 && a === detailProg) {
            closeUpCtrl?.drawDetail(() => gl.drawArrays(gl.TRIANGLES, count, detailCount), lamps);
          }
        }
        for (let i = 0; i < activeQuads.length; i++) {
          const q = activeQuads[i];
          if (!q.vao || !inFrame(matrix, q.min, q.max, 0, unit)) continue;
          gl.bindVertexArray(q.vao);
          if (q.frontCount > 0) gl.drawArrays(gl.TRIANGLES, 0, q.frontCount);
          if (drawBack && q.backRange)
            gl.drawArrays(gl.TRIANGLES, q.backRange.start, q.backRange.end - q.backRange.start);
        }
        gl.bindVertexArray(null);
      }
      if (zoom > 16) closeUpCtrl?.drawOld(matrix, zoom, focused);
    },
    destroy() {
      clearTimeout(refreshTimer);
      closeUpCtrl?.destroy();
      disposed = true;
      shadows?.destroy();
      if (sun.bind === shadows?.bind) sun.bind = undefined;
      stop();
      map.off("moveend", moved);
      map.off("sourcedata", sourceChanged);
      for (const entry of quadCache.values()) {
        if (entry.vao) gl.deleteVertexArray(entry.vao);
        if (entry.buf) gl.deleteBuffer(entry.buf);
      }
      quadCache.clear();
      activeQuads = [];
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(cityProg.p);
    },
  };
}
