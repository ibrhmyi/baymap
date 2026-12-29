import type { Site } from "./catalog";
import { mercXY } from "./terrain";

const haloVertex = `#version 300 es
layout(location=0) in vec2 pos;
layout(location=1) in vec2 dir;
layout(location=2) in float edge;
uniform mat4 projection;
uniform float lift;
uniform float spread;
out float vEdge;
void main() {
  gl_Position = projection * vec4(pos + dir * (edge * spread), lift, 1.);
  vEdge = edge;
}`;

const haloFragment = `#version 300 es
precision highp float;
in float vEdge;
uniform vec4 rgba;
out vec4 color;
void main() {
  float a = exp(-vEdge * vEdge * 4.2) * rgba.a;
  color = vec4(rgba.rgb * a, a);
}`;

function parseHexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function buildHaloVerts(site: Site, ox: number, oy: number): Float32Array {
  const polys =
    site.footprint.type === "Polygon"
      ? [site.footprint.coordinates[0]]
      : site.footprint.coordinates.map((p) => p[0]);
  const out: number[] = [];
  for (const ring of polys) {
    const n = ring.length - 1;
    if (n < 3) continue;
    const pts = new Array<[number, number]>(n);
    for (let i = 0; i < n; i++) {
      const [mx, my] = mercXY(ring[i][0], ring[i][1]);
      pts[i] = [mx - ox, my - oy];
    }
    let area = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      area += a[0] * b[1] - b[0] * a[1];
    }
    const sign = area >= 0 ? 1 : -1;
    const normals = new Array<[number, number]>(n);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      normals[i] = [(sign * dy) / len, (-sign * dx) / len];
    }
    const miters = new Array<[number, number]>(n);
    for (let i = 0; i < n; i++) {
      const p = normals[(i + n - 1) % n], q = normals[i];
      let mx = p[0] + q[0], my = p[1] + q[1];
      const ml = Math.hypot(mx, my);
      if (ml < 1e-4) {
        miters[i] = q;
      } else {
        mx /= ml;
        my /= ml;
        const scale = Math.min(2.2, 1 / Math.max(0.45, mx * q[0] + my * q[1]));
        miters[i] = [mx * scale, my * scale];
      }
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = pts[i], b = pts[j], ma = miters[i], mb = miters[j];
      out.push(
        a[0], a[1], ma[0], ma[1], 0,
        b[0], b[1], mb[0], mb[1], 0,
        b[0], b[1], mb[0], mb[1], 1,
        b[0], b[1], mb[0], mb[1], 1,
        a[0], a[1], ma[0], ma[1], 1,
        a[0], a[1], ma[0], ma[1], 0,
      );
    }
  }
  return new Float32Array(out);
}

export type HaloTarget = { site: Site; start: number; glowHex: string };

/**
 * Lazy-loaded WebGL footprint glow for hovered and selected buildings.
 * Replaces MapLibre's draped 2D org-glow layer so hovering never invalidates
 * the cached terrain RTT stack or rasterizes zero-opacity line vertices.
 */
export function createHalo(
  gl: WebGL2RenderingContext,
  origin: { x: number; y: number },
  unit: number,
  compile: (gl: WebGL2RenderingContext, vs: string, fs: string, name: string) => WebGLProgram | undefined,
) {
  const prog = compile(gl, haloVertex, haloFragment, "halo");
  if (!prog) return;
  const projLoc = gl.getUniformLocation(prog, "projection");
  const liftLoc = gl.getUniformLocation(prog, "lift");
  const spreadLoc = gl.getUniformLocation(prog, "spread");
  const rgbaLoc = gl.getUniformLocation(prog, "rgba");
  const vao = gl.createVertexArray();
  const buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 8);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.enableVertexAttribArray(2);
  gl.bindVertexArray(null);

  const cache = new Map<string, { verts: Float32Array; rgb: [number, number, number] }>();

  return {
    draw(
      matrix: Float32Array,
      pixelsPerMeter: number,
      wallLift: Float32Array,
      chosen: HaloTarget[],
      hoverItems: { on: HaloTarget; level: number }[],
    ) {
      if (!chosen.length && !hoverItems.length) return;
      const spread = Math.min(26, Math.max(4, 14 / Math.max(0.05, pixelsPerMeter))) * unit;
      gl.useProgram(prog);
      gl.uniformMatrix4fv(projLoc, false, matrix);
      gl.uniform1f(spreadLoc, spread);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      const drawOne = (target: HaloTarget, alpha: number) => {
        let entry = cache.get(target.site.id);
        if (!entry) {
          entry = {
            verts: buildHaloVerts(target.site, origin.x, origin.y),
            rgb: parseHexRgb(target.glowHex),
          };
          cache.set(target.site.id, entry);
        }
        if (!entry.verts.length) return;
        const lift = (target.start < wallLift.length ? wallLift[target.start] : 0) + 0.18 * unit;
        gl.uniform1f(liftLoc, lift);
        gl.uniform4f(rgbaLoc, entry.rgb[0], entry.rgb[1], entry.rgb[2], alpha);
        gl.bufferData(gl.ARRAY_BUFFER, entry.verts, gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLES, 0, entry.verts.length / 5);
      };
      for (const r of chosen) drawOne(r, 0.48);
      for (const { on, level } of hoverItems) {
        if (!chosen.includes(on)) drawOne(on, 0.34 * level);
      }
      gl.bindVertexArray(null);
    },
    destroy() {
      if (buf) gl.deleteBuffer(buf);
      if (vao) gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
    },
  };
}
