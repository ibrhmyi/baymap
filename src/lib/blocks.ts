import { HIDDEN } from "./mapStyle";
import { SCULPTED_MONUMENT_BUILDING_IDS } from "./sculpted";
import { monumentHeight, ROOF_CAP_M } from "./colors";
import type { RoofPlan } from "./rooftops";
import { shadowMap, SHADOW_SPAN_M } from "./shadowMap";
import {
  drawRanges,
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

const GRID = 6;
type Cell = { v: number[]; min: [number, number, number]; max: [number, number, number] };

function makeGrid(cx: number, cy: number, cov: number) {
  const cells: (Cell | undefined)[] = new Array(GRID * GRID);
  const xMin = cx - cov;
  const yMin = cy - cov;
  const inv = GRID / Math.max(1, 2 * cov);
  const add = (x: number, y: number, fn: (v: number[]) => void) => {
    const gx = Math.max(0, Math.min(GRID - 1, Math.floor((x - xMin) * inv)));
    const gy = Math.max(0, Math.min(GRID - 1, Math.floor((y - yMin) * inv)));
    const idx = gy * GRID + gx;
    let cell = cells[idx];
    if (!cell) {
      cell = { v: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      cells[idx] = cell;
    }
    const from = cell.v.length;
    fn(cell.v);
    const v = cell.v;
    const mn = cell.min;
    const mx = cell.max;
    for (let i = from; i < v.length; i += 8) {
      const vx = v[i], vy = v[i + 1], vz = v[i + 2];
      if (vx < mn[0]) mn[0] = vx;
      if (vx > mx[0]) mx[0] = vx;
      if (vy < mn[1]) mn[1] = vy;
      if (vy > mx[1]) mx[1] = vy;
      if (vz < mn[2]) mn[2] = vz;
      if (vz > mx[2]) mx[2] = vz;
    }
  };
  return { cells, add };
}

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
  let closeUpCtrl: ReturnType<typeof import("./blocksCloseUp").createCloseUp> | undefined;
  let closeUpLoading = false;
  let disposed = false;
  let count = 0;
  let office: Site | undefined;
  let detailCount = 0;
  let groundCount = 0;
  let shellRanges: SunRange[] = [];
  let detailRanges: SunRange[] = [];
  let shadowRanges: SunRange[] = [];
  let shadowVersion = -1;
  let dirty = true;
  let shadowDirty = false;
  let focused = false;
  let quiet = new Set<string>();
  let centerX = Infinity;
  let centerY = Infinity;
  let coverage = 0;
  let lastSpan = SHADOW_SPAN_M;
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
    if (!count) {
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
    const shells = makeGrid(centerX, centerY, coverage);
    const details = closeUp ? makeGrid(centerX, centerY, coverage) : undefined;
    // At city scale, skip low 1-2 story sheds whose sub-pixel shadows add vertex
    // load without visual benefit; include them progressively on zoom-in.
    const minHeight = closeUp ? 3 : zoom < 13.5 ? 12 : zoom < 15 ? 8 : 5;
    const features = map.querySourceFeatures("city", {
      sourceLayer: "city",
      filter: [">=", ["get", "h"], minHeight],
    });
    const edges = new Map<string, number[]>();
    const tri = closeUp ? closeUpCtrl?.tri : undefined;
    for (let f = 0; f < features.length; f++) {
      const { geometry, properties, _x, _y, _z } = features[f];
      if (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon") continue;
      const top = Number(properties.h);
      const height = top - Number(properties.b ?? 0);
      if (height < minHeight) continue;
      const tile = `${_z}/${_x}/${_y}`;
      let edge = edges.get(tile);
      if (!edge) {
        const invScale = 1 / 2 ** _z;
        edge = [
          (_x * invScale - origin.x) * invUnit,
          (_y * invScale - origin.y) * invUnit,
          ((_x + 1) * invScale - origin.x) * invUnit,
          ((_y + 1) * invScale - origin.y) * invUnit,
        ];
        edges.set(tile, edge);
      }
      const polygons =
        geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
      for (let p = 0; p < polygons.length; p++) {
        const polygon = polygons[p];
        if (!polygon.length || !polygon[0]?.length) continue;
        if (isHiddenBlock(top, _z, polygon[0])) continue;
        const at = polygonCentroid(polygon);
        const [x, y] = localXY(at[0], at[1]);
        if (Math.abs(x - centerX) > coverage || Math.abs(y - centerY) > coverage) continue;
        const z = (ground?.(at[0], at[1]) ?? 0) + top;
        const rings = polygon.map((r) => r.map(local));
        if (closeUp && height >= 4) closeUpCtrl?.addGlass(rings[0], z - height, z);
        const clamped = rings.map((r) => clampRing(r, edge));
        shells.add(x, y, (v) => addShell(v, clamped, z - height, z, tri));
      }
    }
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
            shells.add(x, y, (v) => addShell(v, mapped, lift + base, lift + top, tri));
          } else if (!closeUp) {
            shells.add(x, y, (v) => addRoof(v, mapped, lift + top + ROOF_CAP_M));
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
      else closeUpCtrl.append(shells.add, details!.add, paveVerts, centerX, centerY, coverage, ground, terrain, quiet);
    }
    // Last in the buffer: the ground catches shadows and casts none.
    const groundVerts: number[] = [];
    const halfSpan = lastSpan / 2;
    const step = closeUp ? 10 : Math.max(25, Math.round(halfSpan / 28));
    addGround(groundVerts, centerX, centerY, halfSpan, step, terrain);

    let totalFloats = groundVerts.length + paveVerts.length;
    for (const c of shells.cells) if (c) totalFloats += c.v.length;
    if (details) for (const c of details.cells) if (c) totalFloats += c.v.length;
    const flat = new Float32Array(totalFloats);
    let offset = 0;
    shellRanges = [];
    for (const c of shells.cells) {
      if (!c || !c.v.length) continue;
      const start = offset / 8;
      flat.set(c.v, offset);
      offset += c.v.length;
      shellRanges.push({ start, end: offset / 8, min: c.min, max: c.max, lift: 0 });
    }
    if (paveVerts.length) {
      const start = offset / 8;
      flat.set(paveVerts, offset);
      offset += paveVerts.length;
      shellRanges.push({
        start,
        end: offset / 8,
        min: [centerX - coverage, centerY - coverage, -5],
        max: [centerX + coverage, centerY + coverage, 320],
        lift: 0,
      });
    }
    count = offset / 8;
    detailRanges = [];
    if (details) {
      for (const c of details.cells) {
        if (!c || !c.v.length) continue;
        const start = offset / 8;
        flat.set(c.v, offset);
        offset += c.v.length;
        detailRanges.push({ start, end: offset / 8, min: c.min, max: c.max, lift: 0 });
      }
    }
    detailCount = offset / 8 - count;
    shadowRanges = [...shellRanges, ...detailRanges];
    flat.set(groundVerts, offset);
    groundCount = groundVerts.length / 8;

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, flat, gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 20);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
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
      detailRanges = [];
      if (wasCloseUp || map.getZoom() > 16) markDirty();
    },
    prepare(walls: SunMesh) {
      if (map.getZoom() < 11.8 || map.isMoving()) return;
      const lmVersion = sun.landmarkVersion ? sun.landmarkVersion() : sun.landmark().count;
      if (!dirty && !shadowDirty && (!shadows || lmVersion === shadowVersion)) return;
      if (!map.isSourceLoaded("city")) return;
      if (dirty) {
        gl.bindVertexArray(vao);
        rebuild();
        gl.bindVertexArray(null);
      }
      if (shadows) {
        const landmarkMeshes = sun.landmarks ? sun.landmarks() : [sun.landmark()];
        const oldMeshes = wasCloseUp && closeUpCtrl ? closeUpCtrl.oldMeshes() : [];
        shadows.render(
          Mercator.fromLngLat(map.getCenter()),
          [
            ...landmarkMeshes,
            walls,
            { vao, count: count + detailCount, ranges: shadowRanges, origin, scale: 1 },
            ...oldMeshes,
          ],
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
      gl.bindVertexArray(vao);

      if (count || detailCount || groundCount) {
        const detailProg = closeUpCtrl?.prog;
        const a = zoom > 16 && detailProg ? detailProg : cityProg;
        gl.useProgram(a.p);
        sun.bind?.(a.p, { vao, count, origin, scale: 1 });
        gl.uniformMatrix4fv(a.m, false, matrix);
        gl.uniform1f(a.u, unit);
        const zoomFade = Math.max(0, Math.min(1, (zoom - 11.8) / 0.7));
        const baseOpacity =
          zoom > 16
            ? 0.84
            : 0.80 + 0.04 * Math.max(0, Math.min(1, (zoom - 14) / 2));
        gl.uniform1f(a.o, baseOpacity * zoomFade);
        gl.uniform1f(a.d, focused ? 0.18 : 1);
        if (sun.bind && groundCount)
          gl.drawArrays(gl.TRIANGLES, count + detailCount, groundCount);
        if (shellRanges.length) drawRanges(gl, matrix, shellRanges, unit);
        if (detailRanges.length && zoom > 16 && a === detailProg) {
          closeUpCtrl?.drawDetail(() => drawRanges(gl, matrix, detailRanges, unit), lamps);
        }
      }
      gl.bindVertexArray(null);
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
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(cityProg.p);
    },
  };
}
