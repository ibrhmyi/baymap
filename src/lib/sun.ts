// MapLibre's horizontal axes point east and south. At dusk a ray from the
// southwest projects a rooftop northeast onto the zero-elevation plane.
// Keep this transform identical for the depth pass and all three receivers.
export const sunVertex = `
uniform vec3 sunFrame;
out vec3 ray;
vec3 projectSun(vec3 point) {
  vec3 p = point*sunFrame.z;
  return vec3(p.xy + p.z*vec2(.8,-.63) + sunFrame.xy, .8-p.z);
}
`;

export const sunFragment = `
in vec3 ray;
uniform highp sampler2D sunDepth;
float shadeTap(vec2 at, vec2 size) {
  vec2 p = at*size-.5;
  ivec2 uv = clamp(ivec2(floor(p)), ivec2(0), ivec2(size)-2);
  vec4 samples = vec4(texelFetch(sunDepth,uv,0).r,
                      texelFetchOffset(sunDepth,uv,0,ivec2(1,0)).r,
                      texelFetchOffset(sunDepth,uv,0,ivec2(0,1)).r,
                      texelFetchOffset(sunDepth,uv,0,ivec2(1,1)).r);
  vec4 shadow = step(samples,vec4(ray.z-.00034));
  vec2 pair = mix(shadow.xz,shadow.yw,fract(p.x));
  return mix(pair.x,pair.y,fract(p.y));
}
float shadeAt(vec2 at) {
  vec2 edge = abs(at-.5);
  float coverage = 1.-smoothstep(.37,.5,max(edge.x,edge.y));
  if (coverage <= 0.) return 0.;
  vec2 size = vec2(textureSize(sunDepth,0));
  vec2 px = .85/size;
  float s = shadeTap(at, size)*.40
          + shadeTap(at+px*vec2(1.,.35), size)*.15
          + shadeTap(at+px*vec2(-.35,1.), size)*.15
          + shadeTap(at-px*vec2(1.,.35), size)*.15
          + shadeTap(at-px*vec2(-.35,1.), size)*.15;
  return coverage*s;
}
float shade() {
  return shadeAt(ray.xy);
}
`;

export type SunMesh = {
  vao: WebGLVertexArrayObject | null;
  count: number;
  origin: { x: number; y: number };
  // Metres per vertex coordinate, including the terrain lift.
  scale: number;
  // Landmarks span the entire city. Only draw a range if its projected
  // bounds intersect the local shadow texture.
  ranges?: {
    start: number;
    end: number;
    min: number[];
    max: number[];
    lift: number;
  }[];
};

// One shadow texture per map, shared by the three materials. The
// neighborhood creates it on zoom-in and releases it with the layer.
export type Sunlight = {
  bind?: (program: WebGLProgram, mesh: SunMesh) => void;
  landmark: () => SunMesh;
};
