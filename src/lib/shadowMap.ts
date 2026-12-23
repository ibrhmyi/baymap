import { sunVertex, type SunMesh } from "./sun";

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
  const buffer = gl.createFramebuffer();
  const texture = gl.createTexture();
  if (!texture || !buffer) {
    gl.deleteTexture(texture);
    gl.deleteFramebuffer(buffer);
    gl.deleteProgram(depth);
    return;
  }
  gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, pixels, pixels);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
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
  gl.activeTexture(gl.TEXTURE0);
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
    if (!locations.has(program)) {
      locations.set(program, gl.getUniformLocation(program, "sunFrame"));
      if (program !== depth)
        gl.uniform1i(gl.getUniformLocation(program, "sunDepth"), 7);
    }
    gl.uniform3f(
      locations.get(program)!,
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
        if (!mesh.vao) continue;
        frame(depth, mesh);
        gl.bindVertexArray(mesh.vao);
        if (!mesh.ranges) {
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
          continue;
        }
        const half = span / (2 * mesh.scale);
        const cx = (x - mesh.origin.x) / (unit * mesh.scale);
        const cy = (y - mesh.origin.y) / (unit * mesh.scale);
        for (const { start, end, min, max, lift } of mesh.ranges) {
          // Same slant as projectSun. X increases with height, Y decreases.
          const low = min[2] + lift;
          const high = max[2] + lift;
          if (min[0] + 0.8 * low > cx + half || max[0] + 0.8 * high < cx - half ||
              min[1] - 0.63 * high > cy + half || max[1] - 0.63 * low < cy - half)
            continue;
          gl.drawArrays(gl.TRIANGLES, start, end - start);
        }
      }
      gl.bindVertexArray(null);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    },
    bind(program: WebGLProgram, mesh: SunMesh) {
      frame(program, mesh);
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.activeTexture(gl.TEXTURE0);
    },
    destroy() {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(buffer);
      gl.deleteProgram(depth);
    },
  };
}
