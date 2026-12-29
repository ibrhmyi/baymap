import {
  ensureSunUnits,
  SUN_DEPTH_UNIT,
  SUN_RAW_UNIT,
  sunVertex,
  type SunMesh,
} from "./sun";

const depthVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=4) in float lift;
${sunVertex}
void main() {
  ray = projectSun(vec3(position.xy,position.z+lift));
  gl_Position = vec4(2.*ray-1.,1.);
}`;
const depthFragment = `#version 300 es
precision highp float;
void main() {}
`;

// Close up a 640 m square gives ~0.31 m texels for mullions; zoomed out the
// span expands dynamically to cover the whole visible skyline.
const pixels = 2048;
export const SHADOW_SPAN_M = 640;
type GL = WebGL2RenderingContext;
export function shadowMap(
  gl: GL,
  unit: number,
  compile: (
    gl: GL,
    vs: string,
    fs: string,
    name: string,
  ) => WebGLProgram | undefined,
) {
  const depth = compile(gl, depthVertex, depthFragment, "sunlight");
  if (!depth) return;
  const units = ensureSunUnits(gl);
  const buffer = gl.createFramebuffer();
  const texture = gl.createTexture();
  if (!texture || !buffer) {
    gl.deleteTexture(texture);
    gl.deleteFramebuffer(buffer);
    gl.deleteProgram(depth);
    return;
  }
  const bindBoth = (tex: WebGLTexture | null, samplers = false) => {
    gl.activeTexture(gl.TEXTURE0 + SUN_DEPTH_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (samplers) gl.bindSampler(SUN_DEPTH_UNIT, units.pcf);
    gl.activeTexture(gl.TEXTURE0 + SUN_RAW_UNIT);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (samplers) gl.bindSampler(SUN_RAW_UNIT, units.raw);
    gl.activeTexture(gl.TEXTURE0);
  };
  gl.activeTexture(gl.TEXTURE0 + SUN_DEPTH_UNIT);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, pixels, pixels);
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.TEXTURE_2D,
    texture,
    0,
  );
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  // MapLibre skips checks on its own RGBA framebuffers. Check the
  // depth-only target once using the native WebGL implementation.
  const status = WebGL2RenderingContext.prototype.checkFramebufferStatus.call(
    gl,
    gl.FRAMEBUFFER,
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  bindBoth(units.fb);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteTexture(texture);
    gl.deleteFramebuffer(buffer);
    gl.deleteProgram(depth);
    return;
  }
  const locations = new Map<WebGLProgram, WebGLUniformLocation | null>();
  let x = 0,
    y = 0,
    span = SHADOW_SPAN_M;
  function frame(program: WebGLProgram, mesh: SunMesh) {
    let loc = locations.get(program);
    if (loc === undefined) {
      loc = gl.getUniformLocation(program, "sunFrame");
      locations.set(program, loc);
    }
    gl.uniform3f(
      loc,
      0.5 + (mesh.origin.x - x) / (span * unit),
      0.5 + (mesh.origin.y - y) / (span * unit),
      mesh.scale / span,
    );
  }
  return {
    render(center: { x: number; y: number }, meshes: SunMesh[], spanM = SHADOW_SPAN_M) {
      span = spanM;
      const step = (span * unit) / pixels;
      x = Math.round(center.x / step) * step;
      y = Math.round(center.y / step) * step;
      // Unbind shadow texture from sampling units before attaching as depth target.
      bindBoth(units.fb);

      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, pixels, pixels);
      gl.disable(gl.SCISSOR_TEST);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.depthRange(0, 1);
      gl.clearDepth(1);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.4, 4);
      gl.useProgram(depth);
      for (const mesh of meshes) {
        if (!mesh.vao || !mesh.count) continue;
        frame(depth, mesh);
        gl.bindVertexArray(mesh.vao);
        if (mesh.lift !== undefined) gl.vertexAttrib1f(4, mesh.lift);
        if (!mesh.ranges) {
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
          if (mesh.lift !== undefined) gl.vertexAttrib1f(4, 0);
          continue;
        }
        const half = span / (2 * mesh.scale);
        const cx = (x - mesh.origin.x) / (unit * mesh.scale);
        const cy = (y - mesh.origin.y) / (unit * mesh.scale);
        let runStart = -1;
        let runEnd = -1;
        for (const r of mesh.ranges) {
          if (r.visible === false || r.end <= r.start) continue;
          const low = r.min[2] + r.lift;
          const high = r.max[2] + r.lift;
          if (
            r.min[0] + 0.8 * low > cx + half ||
            r.max[0] + 0.8 * high < cx - half ||
            r.min[1] - 0.63 * high > cy + half ||
            r.max[1] - 0.63 * low < cy - half
          ) {
            continue;
          }
          if (runStart >= 0 && r.start !== runEnd) {
            gl.drawArrays(gl.TRIANGLES, runStart, runEnd - runStart);
            runStart = -1;
          }
          if (runStart < 0) runStart = r.start;
          runEnd = r.end;
        }
        if (runStart >= 0) gl.drawArrays(gl.TRIANGLES, runStart, runEnd - runStart);
        if (mesh.lift !== undefined) gl.vertexAttrib1f(4, 0);
      }
      gl.bindVertexArray(null);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    },
    bind(program: WebGLProgram, mesh: SunMesh) {
      frame(program, mesh);
      bindBoth(texture, true);
    },
    destroy() {
      bindBoth(units.fb);
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(buffer);
      gl.deleteProgram(depth);
    },
  };
}
