import { HIDDEN } from "./mapStyle";
import { OFFICE_TOWERS, SCULPTED_MONUMENT_BUILDING_IDS, WRAPPED } from "./sculpted";
import { facadeGrid, monumentHeight, ROOF_CAP_M } from "./colors";
import type { officeGlass } from "./glass";
import type { oldFronts } from "./oldFronts";
import type { roofMesh } from "./roofs";
import type { sidewalks } from "./sidewalks";
import type { RoofPlan } from "./rooftops";
import { shadowMap, SHADOW_SPAN_M } from "./shadowMap";
import { sunVertex, sunFragment, type SunMesh, type Sunlight } from "./sun";
import type { Map as CityMap, MercatorCoordinate } from "maplibre-gl";
import { groundOf, onGroundChange, polygonCentroid } from "./terrain";
import { addGround, addRoof, addShell, clampRing } from "./shell";
import type { Site, Point } from "./catalog";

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
  // The ground is drawn a little forward, over the lawns lying on it:
  // they must not count as something that shades it.
  if (material.y == -12.) ray.z -= .0013;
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
in vec2 uv;
flat in vec3 style;
uniform float opacity;
uniform float daylight;
out vec4 color;
float softShade() {
  vec2 pixel = .9/vec2(textureSize(sunDepth,0));
  return .25*(shadeAt(ray.xy+pixel*vec2(1.,.4))+shadeAt(ray.xy+pixel*vec2(-.4,1.))+
              shadeAt(ray.xy-pixel*vec2(1.,.4))+shadeAt(ray.xy-pixel*vec2(-.4,1.)));
}
float contact() {
  vec2 edge = abs(ray.xy-.5);
  float coverage = 1.-smoothstep(.37,.49,max(edge.x,edge.y));
  if (coverage <= 0.) return 1.;
  vec2 pixel = 1./vec2(textureSize(sunDepth,0));
  float occlusion = 0.;
  for (int i = 0; i < 8; ++i) {
    float a = float(i)*2.3562;
    vec2 stepXY = vec2(cos(a),sin(a))*(1.4+float(i)*.62);
    float gap = ray.z - texture(sunDepth,ray.xy+stepXY*pixel).r;
    occlusion += smoothstep(.00015,.0016,gap)*(1.-smoothstep(.006,.018,gap));
  }
  return 1.-.54*coverage*occlusion/8.;
}
void main() {
  bool wall = style.y == -11.;
  bool ground = style.y == -12.;
  float shadow = softShade();
  float dark = wall
    ? .62 * shadow * smoothstep(0., .25, style.z)
    : ground
      ? .68 * shadow
      : 1. - contact() * (1. - .66 * shadow);
  float px = fwidth(uv.y);
  float rim = wall ? (1. - smoothstep(.2, .2 + max(px, .12), uv.y)) * (1. - smoothstep(1.2, 6.5, px)) : 0.;
  vec2 reach = abs(ray.xy - .5);
  float sun = daylight * (1. - shadow) * (1. - smoothstep(.32, .5, max(reach.x, reach.y)));
  float lit = sun * (wall ? .21 * max(0., style.z) : ground ? 0. : .11);
  lit += rim * (.12 + .18 * max(0., style.z) * sun);
  color = vec4(vec3(1., .95, .89) * lit * opacity, dark * opacity);
}`;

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
  const cityProg = compile(gl, blockVertex, cityShadowFragment, "neighborhood-city");
  if (!cityProg) return;
  let program: WebGLProgram = cityProg;
  let detailProg: WebGLProgram | undefined;
  const vao = gl.createVertexArray();
  const buffer = gl.createBuffer();
  let projection = gl.getUniformLocation(program, "projection");
  let unitLocation = gl.getUniformLocation(program, "unit");
  let opacity = gl.getUniformLocation(program, "opacity");
  let daylight = gl.getUniformLocation(program, "daylight");
  let floorLamps = gl.getUniformLocation(program, "floorLamps[0]");
  let storeys = gl.getUniformLocation(program, "storeys");
  const bindProgram = (next: WebGLProgram) => {
    program = next;
    projection = gl.getUniformLocation(program, "projection");
    unitLocation = gl.getUniformLocation(program, "unit");
    opacity = gl.getUniformLocation(program, "opacity");
    daylight = gl.getUniformLocation(program, "daylight");
    floorLamps = gl.getUniformLocation(program, "floorLamps[0]");
    storeys = gl.getUniformLocation(program, "storeys");
  };
  const unit = origin.meterInMercatorCoordinateUnits();
  const shadows = shadowMap(gl, unit, compile);
  let glass: ReturnType<typeof officeGlass>;
  let detail: typeof import("./officeDetail") | undefined;
  let closeUpTools: typeof import("./blocksCloseUp") | undefined;
  let closeUpLoading = false;
  let pavement: ReturnType<typeof sidewalks> | undefined;
  let old: ReturnType<typeof oldFronts>;
  let oldLoading = false;
  let loading = false;
  let disposed = false;
  let ready: Site | undefined;
  let count = 0;
  let office: Site | undefined;
  let detailCount = 0;
  let groundCount = 0;
  let shadowVertices = 0;
  let dirty = true;
  let focused = false;
  let quiet = new Set<string>();
  const meshes = new Map<Site, ReturnType<typeof roofMesh>>();
  let centerX = Infinity;
  let centerY = Infinity;
  let coverage = 0;
  let lastSpan = SHADOW_SPAN_M;
  let wasCloseUp = false;
  let sourceTimer: ReturnType<typeof setTimeout> | undefined;
  const markDirty = () => {
    dirty = true;
  };
  function ensureCloseUp() {
    if (closeUpTools || closeUpLoading || disposed) return;
    closeUpLoading = true;
    import("./blocksCloseUp").then((mod) => {
      if (disposed) return;
      closeUpTools = mod;
      const compiled = compile(gl, blockVertex, mod.blockDetailFragment, "neighborhood");
      if (compiled) {
        detailProg = compiled;
        bindProgram(compiled);
      }
      pavement = mod.sidewalks(() => {
        markDirty();
        map.triggerRepaint();
      });
      markDirty();
      map.triggerRepaint();
    }, () => {
      closeUpLoading = false;
    });
  }
  const sourceChanged = (event: { sourceId?: string }) => {
    if (event.sourceId !== "city") return;
    markDirty();
    clearTimeout(sourceTimer);
    sourceTimer = setTimeout(() => {
      if (!disposed) map.triggerRepaint();
    }, 120);
  };
  const stop = onGroundChange(map, () => {
    markDirty();
    if (map.getZoom() >= 11.8) map.triggerRepaint();
  });
  // Rotating around a landmark keeps the same footprint set.
  const moved = () => {
    const [x, y] = local(map.getCenter().toArray());
    const closeUp = map.getZoom() > 16;
    if (
      closeUp !== wasCloseUp ||
      Math.hypot(x - centerX, y - centerY) > coverage * 0.2 ||
      Math.abs(radius() - coverage) > coverage * 0.2 ||
      Math.abs(shadowSpan() - lastSpan) > 1
    ) {
      markDirty();
      map.triggerRepaint();
    }
  };
  map.on("moveend", moved);
  map.on("sourcedata", sourceChanged);

  function local([lng, lat]: number[]): Point {
    const p = Mercator.fromLngLat([lng, lat]);
    return [(p.x - origin.x) / unit, (p.y - origin.y) / unit];
  }

  /** Old fronts built in the round (oldFronts.ts), once one comes near. */
  function dress(ground: ReturnType<typeof groundOf>) {
    if (!closeUpTools) return;
    const { DRESSED, isDrawn } = closeUpTools;
    const near = sites.filter((site) => {
      if (!DRESSED.has(site.id) || quiet.has(site.id)) return false;
      // Some have their own drawing once opened (brannanDetail.ts).
      if (site === office && isDrawn(site.id)) return false;
      const [x, y] = local(site.center);
      return site === office || Math.abs(x - centerX) < coverage && Math.abs(y - centerY) < coverage;
    });
    if (old) {
      old.place(near.map((site) => {
        const ring = (site.massing?.reduce((a, b) => (b.top > a.top ? b : a)).polygon ??
          (site.footprint.type === "Polygon" ? site.footprint.coordinates : site.footprint.coordinates[0]));
        return { site, lift: ground?.(...polygonCentroid(ring)) ?? 0, open: site === office };
      }));
    } else if (near.length && !oldLoading) {
      oldLoading = true;
      import("./oldFronts").then((module) => {
        if (disposed) return;
        old = module.oldFronts(gl, origin, unit, local, compile);
        markDirty();
        map.triggerRepaint();
      }, () => { oldLoading = false; });
    }
  }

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
      return Math.min(600, Math.max(240, Math.max(width, height) / pixelsPerMeter));
    }
    return Math.min(2400, shadowSpan() * 0.56);
  }

  function rebuild() {
    const zoom = map.getZoom();
    const closeUp = zoom > 16;
    wasCloseUp = closeUp;
    lastSpan = shadowSpan();
    const ground = groundOf(map);
    [centerX, centerY] = local(map.getCenter().toArray());
    coverage = radius();
    if (closeUp && office && detail) {
      glass ??= detail.officeGlass(gl, sun, sites, compile);
      glass?.begin(office, local, ground);
    }
    const vertices: number[] = [];
    // Plain buildings stay the quiet grey extrusion up close too: no window
    // bays or roof textures. They do stand in the same light as the offices,
    // so they cast and catch shadows, and reflect in an inspected office.
    // At city scale, skip low 1-2 story sheds whose sub-pixel shadows add vertex
    // load without visual benefit; include them progressively on zoom-in.
    const minHeight = closeUp ? 3 : zoom < 13.5 ? 12 : zoom < 15 ? 8 : 5;
    const features = map.querySourceFeatures("city", {
      sourceLayer: "city",
      filter: [">=", ["get", "h"], minHeight],
    });
    const edges = new Map<string, number[]>();
    for (const { geometry, properties, _x, _y, _z } of features) {
      if (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon")
        continue;
      const tile = `${_z}/${_x}/${_y}`;
      let edge = edges.get(tile);
      if (!edge) {
        const at = (x: number, y: number): Point =>
          [(x / 2 ** _z - origin.x) / unit, (y / 2 ** _z - origin.y) / unit];
        edges.set(tile, (edge = [...at(_x, _y), ...at(_x + 1, _y + 1)]));
      }
      const polygons =
        geometry.type === "Polygon"
          ? [geometry.coordinates]
          : geometry.coordinates;
      const top = Number(properties.h);
      const height = top - Number(properties.b ?? 0);
      if (height < minHeight) continue;
      for (const polygon of polygons) {
        const at = polygonCentroid(polygon);
        if (HIDDEN.some(([h, lng, lat, from = 0]) => h === top && _z >= from && [lng, lat].every((v, k) => {
          // A tile may hold only part of the block, so its middle says little.
          const side = polygon[0].map((p) => p[k]);
          return Math.min(...side) - 5e-5 < v && v < Math.max(...side) + 5e-5;
        }))) continue;
        const [x, y] = local(at);
        if (Math.abs(x - centerX) > coverage || Math.abs(y - centerY) > coverage) continue;
        const z = (ground?.(...at) ?? 0) + top;
        const rings = polygon.map((ring) => ring.map(local));
        if (closeUp && office && height >= 4) glass?.add(rings[0], z - height, z);
        const tri = closeUp ? closeUpTools?.earcut : undefined;
        addShell(vertices, rings.map((ring) => clampRing(ring, edge)), z - height, z, tri);
      }
    }
    if (!office || !closeUp) {
      // Vacant buildings need full shadow shells; at city scale, company
      // buildings also get flat roof caps so their roofs catch and cast shade.
      for (const site of sites) {
        const [x, y] = local(site.center);
        if (SCULPTED_MONUMENT_BUILDING_IDS.has(site.id) ||
            Math.abs(x - centerX) > coverage || Math.abs(y - centerY) > coverage) continue;
        const parts = site.massing
          ? site.massing.map((p) => ({ rings: p.polygon, base: p.base, top: p.base ? p.top : Math.max(p.top, 6) }))
          : (site.footprint.type === "Polygon" ? [site.footprint.coordinates] : site.footprint.coordinates)
              .map((rings) => ({ rings, base: 0, top: Math.max(6, site.displayHeightM ?? monumentHeight(site)) }));
        for (const { rings, base, top } of parts) {
          const lift = ground?.(...polygonCentroid(rings)) ?? 0;
          const mapped = rings.map((ring) => ring.map(local));
          const tri = closeUp ? closeUpTools?.earcut : undefined;
          if (!site.tenants.length || WRAPPED.has(site.id)) {
            addShell(vertices, mapped, lift + base, lift + top, tri);
          } else if (!closeUp) {
            addRoof(vertices, mapped, lift + top + ROOF_CAP_M);
          }
        }
      }
    }
    const terrain = (x: number, y: number) => {
      if (!ground) return 0;
      const p = new Mercator(origin.x + x * unit, origin.y + y * unit, 0).toLngLat();
      return ground(p.lng, p.lat);
    };
    const stand = (mesh: number[], lift: number, near = 0) => {
      for (let i = 0; i < mesh.length; i++)
        vertices.push(i % 8 === 2 ? mesh[i] + lift : i % 8 === 7 ? mesh[i] + near : mesh[i]);
    };
    if (closeUp) {
      if (!closeUpTools) {
        ensureCloseUp();
        count = vertices.length / 8;
        detailCount = 0;
      } else {
        const { foundrySquare, thirdStreet, roofMesh, roofParts, isDrawn } = closeUpTools;
        // Next to one of its own, a campus building is drawn in full below.
        const campus = office && [foundrySquare, thirdStreet].find((group) => group.has(office!.id));
        const roofs = sites.filter((site) => {
          const [x, y] = local(site.center);
          return site !== office && !campus?.has(site.id) && site.tenants.length && !quiet.has(site.id) &&
            !SCULPTED_MONUMENT_BUILDING_IDS.has(site.id) && !WRAPPED.has(site.id) &&
            Math.abs(x - centerX) < coverage && Math.abs(y - centerY) < coverage;
        }).flatMap((site) => {
          let mesh = meshes.get(site);
          if (!mesh) {
            mesh = roofMesh(site, roofParts(site, local), plan?.roofs[site.id]?.marks ?? []);
            meshes.set(site, mesh);
          }
          return mesh.map((part) => ({ mesh: part, lift: ground?.(...part.at) ?? 0 }));
        });
        for (const { mesh, lift } of roofs) stand(mesh.light, lift);
        pavement?.draw(vertices, centerX, centerY, coverage, terrain);
        count = vertices.length / 8;
        for (const { mesh, lift } of roofs) stand(mesh.solid, lift);
        if (office && detail) {
          if (!OFFICE_TOWERS.has(office.id))
            detail.addOfficeDetail(vertices, office, local, ground);
          if (!OFFICE_TOWERS.has(office.id) && !SCULPTED_MONUMENT_BUILDING_IDS.has(office.id) && !WRAPPED.has(office.id) && !isDrawn(office.id))
            for (const { solid, at } of roofMesh(office, roofParts(office, local), plan?.roofs[office.id]?.marks ?? [], true))
              stand(solid, ground?.(...at) ?? 0, 1);
          if (campus) {
            for (const neighbor of sites) {
              if (neighbor !== office && campus.has(neighbor.id))
                detail.addOfficeDetail(vertices, neighbor, local, ground, false);
            }
          }
        }
        detailCount = vertices.length / 8 - count;
      }
    } else {
      count = vertices.length / 8;
      detailCount = 0;
    }
    // Last in the buffer: the ground catches shadows and casts none.
    const halfSpan = lastSpan / 2;
    const step = closeUp ? 10 : Math.max(25, Math.round(halfSpan / 28));
    addGround(vertices, centerX, centerY, halfSpan, step, terrain);
    groundCount = vertices.length / 8 - count - detailCount;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 32, 12);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 32, 20);
    for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
    if (closeUp && office) glass?.finish();
    if (closeUp) dress(ground);
    ready = closeUp ? office : undefined;
    dirty = false;
  }

  // Landmark close-ups need the nearby buildings and shadows, but only
  // a selected tenant or office needs the interior and custom facade meshes.
  function loadOffice() {
    if (!office || loading || detail || disposed) return;
    loading = true;
    import("./officeDetail").then((module) => {
      if (disposed) return;
      detail = module;
      if (office) {
        markDirty();
        map.triggerRepaint();
      }
    }, () => {
      loading = false;
      if (!disposed) map.once("moveend", loadOffice);
    });
  }

  return {
    get reflections() {
      return ready && ready === office ? glass : undefined;
    },
    /** One building is the subject; the rest of the block steps back. */
    setFocused(on: boolean) {
      focused = on;
    },
    /** Companies filtered out of the map go back to a plain roof. */
    setQuiet(ids: Set<string>) {
      if (ids.size === quiet.size && [...ids].every((id) => quiet.has(id))) return;
      quiet = new Set(ids);
      markDirty();
    },
    setOffice(site: Site | undefined) {
      if (site === office) return;
      office = site;
      loadOffice();
      detailCount = 0;
      markDirty();
    },
    prepare(walls: SunMesh) {
      if (map.getZoom() < 11.8 || map.isMoving()) return;
      const landmarks = sun.landmark();
      if (!dirty && (!shadows || landmarks.count === shadowVertices)) return;
      if (!map.isSourceLoaded("city")) return;
      if (dirty) {
        gl.bindVertexArray(vao);
        rebuild();
        gl.bindVertexArray(null);
      }
      if (shadows) {
        shadows.render(
          Mercator.fromLngLat(map.getCenter()),
          [
            landmarks,
            walls,
            { vao, count: count + detailCount, origin, scale: 1 },
            ...(old && wasCloseUp ? [old.mesh] : []),
          ],
          lastSpan,
        );
        shadowVertices = landmarks.count;
        sun.bind = shadows.bind;
      }
    },
    draw(matrix: Float32Array, lamps?: Float32Array) {
      const zoom = map.getZoom();
      if (zoom < 11.8 || map.getPitch() < 1) return;
      gl.bindVertexArray(vao);

      if (count || detailCount || groundCount) {
        gl.useProgram(program);
        sun.bind?.(program, { vao, count, origin, scale: 1 });
        gl.uniformMatrix4fv(projection, false, matrix);
        gl.uniform1f(unitLocation, unit);
        const zoomFade = Math.max(0, Math.min(1, (zoom - 11.8) / 0.7));
        const baseOpacity =
          zoom > 16
            ? 0.84
            : 0.80 + 0.04 * Math.max(0, Math.min(1, (zoom - 14) / 2));
        gl.uniform1f(opacity, baseOpacity * zoomFade);
        // Around an inspected office the neighbours keep their shadows but
        // lose the sun, so the office is the brightest thing in view.
        gl.uniform1f(daylight, focused ? 0.18 : 1);
        if (sun.bind && groundCount)
          gl.drawArrays(gl.TRIANGLES, count + detailCount, groundCount);
        if (count) gl.drawArrays(gl.TRIANGLES, 0, count);
        if (detailCount && zoom > 16) {
          const grid = lamps && ready && facadeGrid(ready);
          if (grid) gl.uniform4fv(floorLamps, lamps);
          gl.uniform2f(storeys, grid ? grid.storey : 0, grid ? grid.floors : 0);
          gl.depthMask(true);
          gl.drawArrays(gl.TRIANGLES, count, detailCount);
          gl.depthMask(false);
        }
      }
      gl.bindVertexArray(null);
      if (old && zoom > 16) {
        const camera = map.transform;
        old.draw(matrix, [...local(camera.getCameraLngLat().toArray()), camera.getCameraAltitude()],
          Math.min(1, (zoom - 16) * 2), focused ? 0.18 : 1, sun);
      }
    },
    destroy() {
      clearTimeout(sourceTimer);
      old?.destroy();
      disposed = true;
      map.off("moveend", loadOffice);
      pavement?.destroy();
      glass?.destroy();
      shadows?.destroy();
      if (sun.bind === shadows?.bind) sun.bind = undefined;
      stop();
      map.off("moveend", moved);
      map.off("sourcedata", sourceChanged);
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(cityProg);
      if (detailProg) gl.deleteProgram(detailProg);
    },
  };
}
