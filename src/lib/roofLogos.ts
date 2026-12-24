import type { Map as CityMap } from "maplibre-gl";
import { base, type Site } from "./catalog";
import type { RoofPlan } from "./rooftops";
import { groundOf } from "./terrain";

/** The companies' marks on their roofs. They show from the neighbourhood down
 *  and load with the offices' real walls, not with the opening view. */

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec2 uv;
layout(location=2) in vec2 localUv;
layout(location=3) in float alphaFlag;
layout(location=4) in float lift;
uniform mat4 projection;
out vec2 vUv;
out vec2 vLocal;
out float vWeight;
void main() {
  gl_Position = projection * vec4(position.xy, position.z + lift, 1.);
  gl_Position.z -= 0.000045 * gl_Position.w;
  vUv = uv;
  vLocal = localUv;
  vWeight = alphaFlag;
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocal;
in float vWeight;
uniform sampler2D atlas;
uniform float zoomFade;
uniform float maxPx;
uniform float cellSpan;
out vec4 color;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

void main() {
  if (vWeight <= 0.01) discard;
  // A mark is sized in metres, so up close a big roof's logo grew larger
  // than the street. Past maxPx on screen it shrinks toward the middle of
  // its quad and stays a sign on the roof instead of a billboard.
  // On-screen length of each edge; a roof seen at a slant is short in one
  // direction, so the longer edge decides.
  float ex = 1.0 / max(length(vec2(dFdx(vLocal.x), dFdy(vLocal.x))), 1e-6);
  float ey = 1.0 / max(length(vec2(dFdx(vLocal.y), dFdy(vLocal.y))), 1e-6);
  float px = max(ex, ey);
  float k = max(1.0, px / maxPx);
  vec2 local = 0.5 + (vLocal - 0.5) * k;
  if (any(lessThan(local, vec2(0.0))) || any(greaterThan(local, vec2(1.0)))) discard;
  vec2 uv = vUv + (local - vLocal) * cellSpan;
  vec2 p = local * 2.0 - 1.0;
  float dOuter = sdRoundedBox(p, vec2(0.96), 0.28);
  float edge = max(fwidth(dOuter), 0.015);
  float mask = 1.0 - smoothstep(-edge, edge, dOuter);
  if (mask <= 0.01) discard;

  float dInner = sdRoundedBox(p, vec2(0.89), 0.24);
  float innerMask = 1.0 - smoothstep(-edge, edge, dInner);

  vec4 tex = texture(atlas, uv);
  vec3 bezelCol = vec3(0.09, 0.09, 0.10);
  float rim = (1.0 - smoothstep(0.0, 0.09, abs(dOuter + 0.02))) * 0.48;
  float boost = vWeight > 1.2 ? 1.10 : 1.0;
  vec3 logoRgb = min(vec3(1.0), tex.rgb * boost);
  vec3 rgb = mix(bezelCol, logoRgb, innerMask) + vec3(rim);
  float alpha = mask * clamp(vWeight, 0.0, 1.0) * zoomFade;
  color = vec4(rgb * alpha, alpha);
}`;

type GL = WebGL2RenderingContext;
export type Quad = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

export function roofLogos(
  gl: GL,
  map: CityMap,
  sites: Site[],
  plan: RoofPlan | undefined,
  unit: number,
  createProgram: (gl: GL, vert: string, frag: string, label: string) => WebGLProgram | undefined,
) {
  // A shared building shows up to four, most important first; one atlas cell per logo.
  const grid = plan?.grid ?? 0;
  const verts: number[] = [];
  const ranges: {
    site: Site;
    start: number;
    end: number;
    at: [number, number];
  }[] = [];
  const pushQuad = (quad: Quad, slot: number) => {
    const col = slot % grid;
    const row = Math.floor(slot / grid);
    const pad = 0.045 / grid;
    const u0 = col / grid + pad;
    const v0 = row / grid + pad;
    const u1 = (col + 1) / grid - pad;
    const v1 = (row + 1) / grid - pad;
    const [p0, p1, p2, p3] = quad;
    verts.push(p0[0], p0[1], p0[2], u0, v0, 0, 0);
    verts.push(p1[0], p1[1], p1[2], u1, v0, 1, 0);
    verts.push(p2[0], p2[1], p2[2], u1, v1, 1, 1);
    verts.push(p2[0], p2[1], p2[2], u1, v1, 1, 1);
    verts.push(p3[0], p3[1], p3[2], u0, v1, 0, 1);
    verts.push(p0[0], p0[1], p0[2], u0, v0, 0, 0);
  };

  for (const site of sites) {
    const roof = plan?.roofs?.[site.id];
    if (
      !Number.isInteger(grid) || grid < 1 ||
      !Array.isArray(roof?.marks) || !Array.isArray(roof.at) ||
      roof.at.length !== 2 || !roof.at.every(Number.isFinite)
    ) continue;
    const start = verts.length / 7;
    for (const mark of roof.marks) {
      if (!Array.isArray(mark) || mark.length !== 7 || !mark.every(Number.isFinite)) continue;
      const [slot, x, y, z, dx, dy, height] = mark;
      if (!Number.isInteger(slot) || slot < 0 || slot >= grid * grid) continue;
      // Origin-relative centimetres. The second edge follows the roof
      // at right angles to the first, or drops down a wall sign.
      const cm = unit / 100;
      const u = height ? 0 : -dy;
      const v = height ? 0 : dx;
      const quad: Quad = [
        [x * cm, y * cm, z * cm],
        [(x + dx) * cm, (y + dy) * cm, z * cm],
        [(x + dx + u) * cm, (y + dy + v) * cm, (z + height) * cm],
        [(x + u) * cm, (y + v) * cm, (z + height) * cm],
      ];
      pushQuad(quad, slot);
    }
    ranges.push({ site, start, end: verts.length / 7, at: roof.at });
  }

  const count = verts.length / 7;
  const program = count ? createProgram(gl, vertex, fragment, "rooftop-logos") : undefined;
  if (!program) return;
  const weights = new Float32Array(count);
  const lift = new Float32Array(count);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [projection, sampler, fade, most, cell] = ["projection", "atlas", "zoomFade", "maxPx", "cellSpan"].map(at);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const [meshBuf, weightBuf, liftBuf] = [0, 1, 2].map(() => gl.createBuffer());
  gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  for (const [slot, size, offset] of [[0, 3, 0], [1, 2, 12], [2, 2, 20]])
    gl.vertexAttribPointer(slot, size, gl.FLOAT, false, 28, offset);
  gl.bindBuffer(gl.ARRAY_BUFFER, weightBuf);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, liftBuf);
  gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);
  for (let slot = 0; slot < 5; slot++) gl.enableVertexAttribArray(slot);
  gl.bindVertexArray(null);

  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  let image: HTMLImageElement | undefined;
  let atlas: WebGLTexture | null = null;
  let weighed = true, lifted = true;

  /** Stand every logo on the ground under its building. */
  function relift() {
    const ground = groundOf(map);
    for (const { start, end, at: [lng, lat] } of ranges)
      lift.fill(ground ? ground(lng, lat) * unit : 0, start, end);
    lifted = true;
  }
  relift();

  return {
    relift,
    weigh(weight: (site: Site) => number) {
      for (const { site, start, end } of ranges) weights.fill(weight(site), start, end);
      weighed = true;
    },
    draw(matrix: Float32Array, zoom: number) {
      // The atlas is fetched once its marks become legible.
      if (zoom < 15) return;
      if (!image) {
        image = new Image();
        image.decoding = "async";
        image.onload = () => map.triggerRepaint();
        image.src = base + "/data/sf/rooftops.webp";
      }
      if (!image.complete || !image.naturalWidth || zoom === 15) return;
      gl.activeTexture(gl.TEXTURE0);
      if (atlas) gl.bindTexture(gl.TEXTURE_2D, atlas);
      else {
        gl.bindTexture(gl.TEXTURE_2D, (atlas = gl.createTexture()));
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(16, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4));
      }
      if (weighed) {
        gl.bindBuffer(gl.ARRAY_BUFFER, weightBuf);
        gl.bufferData(gl.ARRAY_BUFFER, weights, gl.DYNAMIC_DRAW);
      }
      if (lifted) {
        gl.bindBuffer(gl.ARRAY_BUFFER, liftBuf);
        gl.bufferData(gl.ARRAY_BUFFER, lift, gl.DYNAMIC_DRAW);
      }
      weighed = lifted = false;
      gl.useProgram(program);
      gl.uniformMatrix4fv(projection, false, matrix);
      gl.uniform1i(sampler, 0);
      gl.uniform1f(fade, Math.min(1, (zoom - 15) / 1.3));
      gl.uniform1f(most, 64 * map.getPixelRatio());
      // The UV span of one atlas cell inside its padding (see pushQuad).
      gl.uniform1f(cell, 0.91 / grid);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, count);
      gl.bindVertexArray(null);
    },
    destroy() {
      if (image) image.onload = null;
      for (const buffer of [meshBuf, weightBuf, liftBuf]) gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.deleteTexture(atlas);
    },
  };
}
