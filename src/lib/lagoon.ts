import { MAT_WATER } from "./materials";

// Reflect only the Palace mesh, in a 640 px target. The main landmark
// shader lights the reflected scene too, including its real cast shadows.
export function lagoonReflection(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  data: Float32Array | Float64Array,
  range: { start: number; end: number; lift: number },
) {
  // The ground and pool precede the stonework in the mesh.
  let start = range.start;
  while (start < range.end && data[14 * start + 13] !== MAT_WATER) start++;
  if (start === range.end) return;
  const level = data[14 * start + 2];
  while (start < range.end && data[14 * start + 13] === MAT_WATER) start++;

  const projection = gl.getUniformLocation(program, "projection");
  const pixel = gl.getUniformLocation(program, "lagoonPixel");
  const sampler = gl.getUniformLocation(program, "lagoon");
  const reflected = new Float32Array(16);
  const sky = new Float32Array([0.18, 0.27, 0.37, 1]);
  const far = new Float32Array([1]);
  const color = gl.createTexture();
  const depth = gl.createRenderbuffer();
  const target = gl.createFramebuffer();
  function destroy() {
    gl.deleteTexture(color);
    gl.deleteRenderbuffer(depth);
    gl.deleteFramebuffer(target);
  }
  if (!color || !depth || !target) {
    destroy();
    return;
  }

  const size = 640;
  const previous = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target);
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D, color);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(
    gl.DRAW_FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    color,
    0,
  );
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, size, size);
  gl.framebufferRenderbuffer(
    gl.DRAW_FRAMEBUFFER,
    gl.DEPTH_ATTACHMENT,
    gl.RENDERBUFFER,
    depth,
  );
  gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  const status = WebGL2RenderingContext.prototype.checkFramebufferStatus.call(
    gl,
    gl.DRAW_FRAMEBUFFER,
  );
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, previous);
  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    destroy();
    return;
  }
  gl.uniform1i(sampler, 6);
  return {
    draw(matrix: Float32Array) {
      // Compose the map projection with z' = 2 * waterLevel - z.
      reflected.set(matrix);
      for (let i = 0; i < 4; i++) {
        reflected[12 + i] += 2 * (level + range.lift) * matrix[8 + i];
        reflected[8 + i] = -matrix[8 + i];
      }
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;
      const frame = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target);
      gl.viewport(0, 0, size, size);
      gl.clearBufferfv(gl.COLOR, 0, sky);
      gl.clearBufferfv(gl.DEPTH, 0, far);
      gl.uniformMatrix4fv(projection, false, reflected);
      gl.drawArrays(gl.TRIANGLES, start, range.end - start);

      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, frame);
      gl.viewport(0, 0, width, height);
      gl.bindTexture(gl.TEXTURE_2D, color);
      gl.uniformMatrix4fv(projection, false, matrix);
      gl.uniform2f(pixel, 1 / width, 1 / height);
      gl.drawArrays(gl.TRIANGLES, range.start, range.end - range.start);
      gl.uniform2f(pixel, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.activeTexture(gl.TEXTURE0);
    },
    destroy,
  };
}
