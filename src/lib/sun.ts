// Texture units reserved for the shared shadow map (above MapLibre's 0..4 and lagoon's 6).
export const SUN_DEPTH_UNIT = 7;
export const SUN_RAW_UNIT = 8;

// MapLibre's horizontal axes point east and south. At dusk a ray from the
// southwest projects a rooftop northeast onto the zero-elevation plane.
// Keep this transform identical for the depth pass and all three receivers.
export const sunVertex = `// glsl
uniform vec3 sunFrame;
out vec3 ray;
vec3 projectSun(vec3 point) {
  vec3 p = point*sunFrame.z;
  return vec3(p.xy + p.z*vec2(.8,-.63) + sunFrame.xy, .8-p.z);
}
`;

export const sunFragment = `// glsl
in vec3 ray;
uniform highp sampler2DShadow sunDepth;
float sunCov(vec2 p,float h){vec2 e=abs(p-.5);return 1.-smoothstep(.37,h,max(e.x,e.y));}
float tap(vec2 p){return texture(sunDepth,vec3(p,ray.z-.00034));}
float shadeAt(vec2 p){
  float c=sunCov(p,.5);
  if(c<=0.)return 0.;
  vec2 x=.85/vec2(textureSize(sunDepth,0)),a=x*vec2(1.,.35),b=x*vec2(-.35,1.);
  return c*(tap(p)*.4+(tap(p+a)+tap(p+b)+tap(p-a)+tap(p-b))*.15);
}
float shade(){return shadeAt(ray.xy);}
`;

// Direct 7-tap rotated hexagonal hardware PCF penumbra (~1.8-texel support),
// replacing the nested 4x20 = 80 texelFetch softShade with 7 hardware taps.
export const sunSoftFragment = `// glsl
float softShade(){
  vec2 p=ray.xy;
  float c=sunCov(p,.5);
  if(c<=0.)return 0.;
  vec2 x=1.35/vec2(textureSize(sunDepth,0)),a=x*vec2(.939,.342),b=x*vec2(.174,.985),d=x*vec2(-.766,.643);
  return c*(tap(p)*.22+(tap(p+a)+tap(p+b)+tap(p+d)+tap(p-a)+tap(p-b)+tap(p-d))*.13);
}
`;

// Raw depth sampler + precomputed 8-tap spiral for rooftop contact AO.
export const sunContactFragment = `// glsl
uniform highp sampler2D sunRaw;
float contact(){
  float c=sunCov(ray.xy,.49);
  if(c<=0.)return 1.;
  vec2 x=1./vec2(textureSize(sunRaw,0));
  const vec2 o[8]=vec2[8](vec2(1.4,0),vec2(-1.43,1.43),vec2(0,-2.64),vec2(2.31,2.31),vec2(-3.88,0),vec2(3.18,-3.18),vec2(0,5.12),vec2(-4.06,-4.06));
  float a=0.;
  for(int i=0;i<8;++i){float g=ray.z-texture(sunRaw,ray.xy+o[i]*x).r;a+=smoothstep(.00015,.0016,g)*(1.-smoothstep(.006,.018,g));}
  return 1.-.0675*c*a;
}
`;

type SunUnits = {
  fb: WebGLTexture | null;
  pcf: WebGLSampler | null;
  raw: WebGLSampler | null;
};

const unitsByGl = new WeakMap<WebGL2RenderingContext, SunUnits>();

/** Ensure units 7 (PCF) and 8 (raw depth) hold valid depth texture + samplers from frame 0. */
export function ensureSunUnits(gl: WebGL2RenderingContext): SunUnits {
  let state = unitsByGl.get(gl);
  if (state) return state;
  const fb = gl.createTexture();
  const makeSampler = (unit: number, filter: number, cmp: number) => {
    const s = gl.createSampler();
    if (!s) return null;
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, filter],
      [gl.TEXTURE_MAG_FILTER, filter],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, cmp],
      [gl.TEXTURE_COMPARE_FUNC, gl.GEQUAL],
    ]) gl.samplerParameteri(s, k, v);
    gl.bindSampler(unit, s);
    return s;
  };
  if (fb) {
    for (const u of [SUN_DEPTH_UNIT, SUN_RAW_UNIT]) {
      gl.activeTexture(gl.TEXTURE0 + u);
      gl.bindTexture(gl.TEXTURE_2D, fb);
    }
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1);
    gl.activeTexture(gl.TEXTURE0);
  }
  const pcf = makeSampler(SUN_DEPTH_UNIT, gl.LINEAR, gl.COMPARE_REF_TO_TEXTURE);
  const raw = makeSampler(SUN_RAW_UNIT, gl.NEAREST, gl.NONE);
  unitsByGl.set(gl, (state = { fb, pcf, raw }));
  return state;
}

/** Point a newly linked program's sun uniforms at units 7 and 8 before its first draw. */
export function bindSunUniforms(gl: WebGL2RenderingContext, program: WebGLProgram) {
  ensureSunUnits(gl);
  const d = gl.getUniformLocation(program, "sunDepth");
  const r = gl.getUniformLocation(program, "sunRaw");
  if (!d && !r) return;
  gl.useProgram(program);
  if (d) gl.uniform1i(d, SUN_DEPTH_UNIT);
  if (r) gl.uniform1i(r, SUN_RAW_UNIT);
}

/** Release shared fallback depth texture and samplers when the context tears down. */
export function releaseSunUnits(gl: WebGL2RenderingContext) {
  const s = unitsByGl.get(gl);
  if (!s) return;
  unitsByGl.delete(gl);
  gl.bindSampler(SUN_DEPTH_UNIT, null);
  gl.bindSampler(SUN_RAW_UNIT, null);
  gl.deleteSampler(s.pcf);
  gl.deleteSampler(s.raw);
  gl.deleteTexture(s.fb);
}

export type SunRange = {
  start: number;
  end: number;
  min: number[];
  max: number[];
  lift: number;
  visible?: boolean;
};

export type SunMesh = {
  vao: WebGLVertexArrayObject | null;
  count: number;
  origin: { x: number; y: number };
  // Metres per vertex coordinate, including the terrain lift.
  scale: number;
  // Constant terrain lift for VAOs without a per-vertex lift buffer.
  lift?: number;
  // Landmarks span the entire city. Only draw a range if its projected
  // bounds intersect the local shadow texture.
  ranges?: SunRange[];
};

/** 6-plane view-frustum test for an axis-aligned box in local units (optionally scaled). */
export function inFrame(
  m: Float32Array,
  min: readonly number[],
  max: readonly number[],
  lift = 0,
  scale = 1,
) {
  for (let a = 0; a < 3; a++) {
    for (let s = -1; s <= 1; s += 2) {
      const x = m[3] + s * m[a];
      const y = m[7] + s * m[4 + a];
      const z = m[11] + s * m[8 + a];
      const d =
        (x * (x > 0 ? max[0] : min[0]) +
          y * (y > 0 ? max[1] : min[1]) +
          z * ((z > 0 ? max[2] : min[2]) + lift)) *
          scale +
        m[15] +
        s * m[12 + a];
      if (d < 0) return false;
    }
  }
  return true;
}

/** Frustum-cull spatial ranges and batch contiguous visible runs into minimal drawArrays calls. */
export function drawRanges(
  gl: WebGL2RenderingContext,
  m: Float32Array,
  ranges: SunRange[],
  scale = 1,
  skip?: { start: number; end: number },
) {
  let runStart = -1;
  let runEnd = -1;
  const emit = (s: number, e: number) => {
    if (e <= s) return;
    if (runStart >= 0 && s !== runEnd) {
      gl.drawArrays(gl.TRIANGLES, runStart, runEnd - runStart);
      runStart = -1;
    }
    if (runStart < 0) runStart = s;
    runEnd = e;
  };
  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    if (r.end <= r.start || !inFrame(m, r.min, r.max, r.lift, scale)) continue;
    if (skip && skip.start < r.end && skip.end > r.start) {
      emit(r.start, skip.start);
      emit(skip.end, r.end);
    } else {
      emit(r.start, r.end);
    }
  }
  if (runStart >= 0) gl.drawArrays(gl.TRIANGLES, runStart, runEnd - runStart);
}

// One shadow texture per map, shared by the three materials. The
// neighborhood creates it on zoom-in and releases it with the layer.
export type Sunlight = {
  bind?: (program: WebGLProgram, mesh: SunMesh) => void;
  landmark: () => SunMesh;
  /** All active landmark VAOs (base skyline + visible streamed chunks). */
  landmarks?: () => SunMesh[];
  /** Monotonic version incremented when active shadow-casting landmark geometry changes. */
  landmarkVersion?: () => number;
};
