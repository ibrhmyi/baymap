import type { Map as CityMap, MercatorCoordinate } from "maplibre-gl";
import type { Site } from "./catalog";
import { facadeGrid } from "./colors";
import { groundOf, polygonCentroid } from "./terrain";

/** How much light the rest of the city gives up while an office is open. */
const HUSH = 0.36;
const IN_MS = 520;
/** Room for cornices and canopies, in metres, short of the house next door. */
const ROOM = 0.8;
/** Crowns, masts and tanks stand above a building's listed height. */
const ABOVE = 90;
const BELOW = 14;

type Point = { x: number; y: number };

/** The ring, open and counter-clockwise, moved out by `room` with mitred corners. */
export function widen(ring: Point[], room: number): Point[] {
  const points = ring.filter((p, i) => {
    const q = ring[(i + 1) % ring.length];
    return Math.hypot(p.x - q.x, p.y - q.y) > 1e-12;
  });
  const area = points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length];
    return sum + p.x * q.y - q.x * p.y;
  }, 0);
  if (area < 0) points.reverse();
  const out = points.map((p, i) => {
    const q = points[(i + 1) % points.length];
    const l = Math.hypot(q.x - p.x, q.y - p.y);
    return { x: (q.y - p.y) / l, y: (p.x - q.x) / l };
  });
  return points.map((p, i) => {
    const a = out[(i + points.length - 1) % points.length], b = out[i];
    // A needle of a corner would throw its mitre across the street.
    const k = room / Math.max(0.35, 1 + a.x * b.x + a.y * b.y);
    return { x: p.x + (a.x + b.x) * k, y: p.y + (a.y + b.y) * k };
  });
}

/**
 * The closed volume over a ring, as triangles that all face out. The lids are
 * fans: on a hollow plan they overlap, and the stencil's count evens that out.
 */
export function volume(ring: Point[], low: number, high: number): number[] {
  const mesh: number[] = [];
  const [p] = ring;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    mesh.push(a.x, a.y, low, b.x, b.y, low, b.x, b.y, high);
    mesh.push(b.x, b.y, high, a.x, a.y, high, a.x, a.y, low);
    if (!i || i === ring.length - 1) return;
    mesh.push(p.x, p.y, high, a.x, a.y, high, b.x, b.y, high);
    mesh.push(p.x, p.y, low, b.x, b.y, low, a.x, a.y, low);
  });
  return mesh;
}

type Stage = { sites: Site[]; from: number; to: number; at: number; start: number; count: number };

/**
 * Lowers the lights on the city around the open office. Company buildings are
 * drawn by half a dozen layers, so the light is kept by place, not by layer:
 * a stencil finds every pixel whose surface stands inside the building's own
 * volume, and the rest of the picture is darkened over it.
 */
export function spotlight(
  gl: WebGL2RenderingContext,
  city: CityMap,
  Mercator: typeof MercatorCoordinate,
  origin: MercatorCoordinate,
  createProgram: (gl: WebGL2RenderingContext, vert: string, frag: string, label: string) => WebGLProgram | undefined,
) {
  const program = createProgram(gl, `#version 300 es
layout(location=0) in vec3 position;
uniform mat4 projection;
uniform bool flood;
void main() {
  gl_Position = flood ? vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1)*4.-1., 0., 1.)
                      : projection*vec4(position, 1.);
}`, `#version 300 es
precision mediump float;
uniform float keep;
out vec4 color;
void main() { color = vec4(0., 0., 0., keep); }`, "spotlight");
  if (!program) return;
  const at = Object.fromEntries(["projection", "flood", "keep"]
    .map((name) => [name, gl.getUniformLocation(program, name)]));
  const vao = gl.createVertexArray(), buffer = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(0);
  gl.bindVertexArray(null);

  const unit = origin.meterInMercatorCoordinateUnits();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let stages: Stage[] = [];
  const hush = { from: 0, to: 0, at: 0 };
  const level = (l: { from: number; to: number; at: number }, now: number) => {
    const t = still.matches ? 1 : Math.min(1, (now - l.at) / IN_MS);
    return l.from + (l.to - l.from) * t * t * (3 - 2 * t);
  };

  function build() {
    const ground = groundOf(city);
    const mesh: number[] = [];
    for (const stage of stages) {
      stage.start = mesh.length / 3;
      for (const site of stage.sites) {
        const { footprint } = site;
        const polygons = footprint.type === "Polygon" ? [footprint.coordinates] : footprint.coordinates;
        for (const rings of polygons) {
          const lifts = ground ? rings[0].map(([lng, lat]) => ground(lng, lat)) : [0];
          const [lng, lat] = polygonCentroid(rings);
          const ring = rings[0].slice(0, -1).map(([x, y]) => {
            const p = Mercator.fromLngLat([x, y]);
            return { x: (p.x - origin.x) / unit, y: (p.y - origin.y) / unit };
          });
          const low = Math.min(...lifts) - BELOW, high = (ground?.(lng, lat) ?? 0) + facadeGrid(site).height + ABOVE;
          for (const v of volume(widen(ring, ROOM), low, high)) mesh.push(v * unit);
        }
      }
      stage.count = mesh.length / 3 - stage.start;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh), gl.DYNAMIC_DRAW);
    city.triggerRepaint();
  }

  function mark(stage: Stage) {
    gl.uniform1i(at.flood, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.colorMask(false, false, false, false);
    gl.stencilFunc(gl.ALWAYS, 0, 255);
    // Count the walls hidden behind what is on screen: out of the volume they
    // cancel, and it holds with the camera inside it too.
    gl.stencilOpSeparate(gl.FRONT, gl.KEEP, gl.INCR_WRAP, gl.KEEP);
    gl.stencilOpSeparate(gl.BACK, gl.KEEP, gl.DECR_WRAP, gl.KEEP);
    gl.drawArrays(gl.TRIANGLES, stage.start, stage.count);
    gl.colorMask(true, true, true, true);
    gl.disable(gl.DEPTH_TEST);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
  }
  function darken(where: number, by: number) {
    if (by < 0.002) return;
    gl.uniform1i(at.flood, 1);
    gl.uniform1f(at.keep, 1 - by);
    gl.stencilFunc(where, 0, 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  return {
    /** Keep the light on these offices; on none, bring the city back up. */
    set(sites: Site[]) {
      const now = performance.now();
      const live = stages.find((stage) => stage.to);
      const same = live && live.sites.length === sites.length && live.sites.every((s, i) => s === sites[i]);
      if (sites.length ? same && hush.to : !hush.to) return;
      const dark = level(hush, now);
      if (hush.to !== Number(sites.length > 0)) Object.assign(hush, { from: dark, to: Number(sites.length > 0), at: now });
      if (sites.length && !same) {
        // Out of the light there is nothing to fade between.
        stages = dark ? stages.map((s) => (s.to ? { ...s, from: level(s, now), to: 0, at: now } : s)).slice(-1) : [];
        stages.push({ sites, from: dark ? 0 : 1, to: 1, at: now, start: 0, count: 0 });
        build();
      }
      city.triggerRepaint();
    },
    relift: build,
    draw(matrix: Float32Array) {
      const now = performance.now();
      const dark = HUSH * level(hush, now);
      const moving = [hush, ...stages].some((l) => now - l.at < IN_MS);
      if (moving && !still.matches) city.triggerRepaint();
      if (!dark) return;
      stages = stages.filter((s) => s.to || level(s, now));
      gl.useProgram(program);
      gl.uniformMatrix4fv(at.projection, false, matrix);
      gl.bindVertexArray(vao);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ZERO, gl.SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.enable(gl.STENCIL_TEST);
      gl.stencilMask(255);
      gl.clearStencil(0);
      gl.clear(gl.STENCIL_BUFFER_BIT);
      stages.forEach(mark);
      darken(gl.EQUAL, dark);
      for (const stage of stages) {
        const out = dark * (1 - level(stage, now));
        if (out < 0.002) continue;
        gl.clear(gl.STENCIL_BUFFER_BIT);
        mark(stage);
        darken(gl.NOTEQUAL, out);
      }
      gl.clear(gl.STENCIL_BUFFER_BIT);
      gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);
    },
    destroy() {
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}
