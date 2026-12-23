export const LANDMARK_ORIGIN: [number, number] = [-122.42, 37.79];

export const bayVertex = `#version 300 es
layout(location=0) in vec2 position;
uniform mat4 projection;
uniform float unit;
uniform bool backdrop;
out vec2 locationM;
out vec3 sight;
void main() {
  locationM = position;
  sight = vec3(0.);
  if (backdrop) {
    // Reconstruct a world direction from clip X, Y and W. Ignoring
    // translation keeps the sky fixed to the compass through a pan.
    vec2 corner = gl_VertexID == 0 ? vec2(-1.) :
                  gl_VertexID == 1 ? vec2(3.,-1.) : vec2(-1.,3.);
    mat3 lens = mat3(projection[0].xyw,-projection[1].xyw,projection[2].xyw);
    sight = inverse(lens * unit) * vec3(corner,1.);
    gl_Position = vec4(corner,1.,1.);
  } else {
    gl_Position = projection * vec4(vec3(position.x, -position.y, 0.16) * unit, 1.);
  }
}`;

export const bayFragment = `#version 300 es
precision highp float;
in vec2 locationM;
in vec3 sight;
uniform bool backdrop;
uniform vec3 eye;
uniform vec4 goldenGate;
uniform vec4 bayBridge;
out vec4 color;
vec2 point;

float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(0.1031,0.1030,0.0973));
  q += dot(q,q.yzx + 33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}

// Intersect the reflected sight line with the vertical plane of a span.
// A wider reflection lobe at greater heights breaks the tower lights
// into streaks, while the shadow under the roadway stays in place.
// Towers stand at each end and, on the Bay Bridge, a second pair further in:
// 704 m, then the centre anchorage, then 704 m. Its lit cables throw a pale
// sheet above the lamplight of the road.
vec3 span(vec4 ends, vec2 ray, float ripple, float deck, float height, float inner, vec3 light, vec3 road) {
  vec2 tangent = normalize(ends.zw - ends.xy);
  vec2 normal = vec2(-tangent.y, tangent.x);
  vec2 offset = point - ends.xy;
  float distanceToDeck = dot(offset,normal);
  float lengthM = length(ends.zw-ends.xy);
  float crossRay = dot(ray,normal);
  float z = -distanceToDeck / (abs(crossRay) < .001 ? .001 : crossRay);
  float x = dot(offset + ray * z, tangent);
  float margin = min(x,lengthM-x);
  float shadow = exp(-abs(distanceToDeck)*.017) *
    smoothstep(-360.,-180.,min(dot(offset,tangent),lengthM-dot(offset,tangent)));
  float turbulence = ripple * (9. + .28 * clamp(z,0.,height));
  float tower = min(abs(margin+turbulence),abs(margin+turbulence-inner));
  float column = exp(-tower*.034) * (1.-smoothstep(height*.62,height*1.3,z));
  float sag = max(0.,1.-min(abs(margin),abs(margin-inner))/352.);
  float cable = deck + 8. + (height-deck)*sag*sag;
  float sheet = inner > lengthM ? 0. : .5*smoothstep(deck-8.,deck+34.,z+3.*turbulence)*(1.-smoothstep(cable,cable+22.,z+turbulence));
  float edge = smoothstep(-310.,-150.,margin) * smoothstep(-8.,12.,z);
  return (light*(column+sheet) + road*exp(-abs(z-deck+turbulence)*.038)) * edge * (.07 + .2 * max(ripple,0.)) - vec3(.026,.042,.055)*shadow;
}

void main() {
  vec3 view = backdrop ? -normalize(sight) : normalize(eye - vec3(locationM,.16));
  point = backdrop ? eye.xy - (eye.z-.16)*view.xy/max(.018,view.z) : locationM;
  vec2 ray = -view.xy / max(.04,view.z);
  float pixel = length(fwidth(point));
  vec2 p = vec2(point.x+.27*point.y,point.y-.27*point.x);
  float swell = noise(p * vec2(.002,.006));
  float wave = noise(p * vec2(.024,.13) + swell*5.) - .5;
  float ripple = wave + (noise(p * vec2(.1,.61))-.5) * (1.-smoothstep(2.,14.,pixel));
  float grazing = pow(1.-clamp(view.z + .08*ripple,0.,1.),3.);
  // Deep coastal slate-indigo Bay water with subtle twilight sheen
  vec3 water = mix(vec3(.042,.056,.076),vec3(.105,.128,.162),grazing);
  water += vec3(.007,.009,.013) * (swell + .45*ripple);
  vec3 sun = normalize(vec3(.78,.59,.20));
  float highlight = max(0.,dot(view,sun));
  water += vec3(.28,.22,.17) * pow(highlight,18.) * (.28 + pow(max(0.,.65+ripple),3.));
  water += .5 * span(goldenGate,ray,ripple,67.,227.,1e4,vec3(.99,.36,.13),vec3(.99,.36,.13));
  water += 1.4 * span(bayBridge,ray,ripple,62.,158.,704.,vec3(.7,.75,.85),vec3(1.,.66,.34));
  // The city mesh ends short of the optical horizon at high pitch.
  // Continue the swell into the haze under a bank of coastal stratus.
  if (view.z < .15) {
    float west = max(dot(view.xy,sun.xy),0.);
    float warmth = pow(west,3.);
    float altitude = .041 - view.z;
    vec2 air = vec2(dot(view.xy,vec2(-.61,.79)),altitude);
    float mist = noise(air*vec2(7.,35.))*.64 + noise(air*vec2(24.,135.))*.36;
    float height = altitude + .012*(mist-.5);
    vec3 horizon = vec3(.13,.155,.195) + warmth*vec3(.09,.055,.028);
    vec3 sky = mix(horizon,vec3(.048,.058,.082),smoothstep(0.,.15,height));
    sky += (mist-.5)*vec3(.045,.048,.055)*smoothstep(0.,.035,height);
    float fog = 1.-smoothstep(.0,.11,abs(height));
    water = mix(water,horizon*.85,fog*.87);
    water = mix(water,sky,smoothstep(-.006,.012,height));
  }
  color = vec4(water,1.);
}`;
