import { sunFragment } from "./sun";
export { default as earcut } from "earcut";

export { sidewalks } from "./sidewalks";
export { foundrySquare } from "./foundrySquare";
export { thirdStreet } from "./thirdStreet";
export { DRESSED, isDrawn } from "./character";
export { roofMesh, roofParts } from "./roofs";

export const blockDetailFragment = `#version 300 es
precision highp float;
${sunFragment}
in vec2 uv;
in vec2 masonry;
flat in vec3 style;
uniform float opacity;
uniform float daylight;
uniform vec4 floorLamps[64];
uniform vec2 storeys; // the open office's: how tall, how many
out vec4 color;

float hash(vec2 p) {
  vec3 v = fract(p.xyx * vec3(.1031,.103,.0973));
  v += dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}

float rect(vec2 p, vec2 halfSize, vec2 delta) {
  vec2 mask = 1. - smoothstep(halfSize - delta, halfSize + delta, abs(p));
  return mask.x * mask.y;
}

// A penumbra about a metre wide for large plain faces, where a hard
// shadow edge would show the steps of the depth texture.
float softShade() {
  vec2 pixel = .9/vec2(textureSize(sunDepth,0));
  return .25*(shadeAt(ray.xy+pixel*vec2(1.,.4))+shadeAt(ray.xy+pixel*vec2(-.4,1.))+
              shadeAt(ray.xy-pixel*vec2(1.,.4))+shadeAt(ray.xy-pixel*vec2(-.4,1.)));
}

// Project the depth above a flat roof back to its neighbourhood. Fade
// distant shadows out of this contact term so a distant high-rise does
// not darken an entire terrace. A texel spans about 42 cm.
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

// A lit floor washes its own piers, sills and frames, and a little of the
// ones next to it. Pale stone would otherwise outshine the rooms behind it,
// so where nobody is in it steps back with them (see floorLights).
vec3 lamplight(vec3 stone) {
  float at = (masonry.y-style.z)/max(storeys.x,.1);
  if (storeys.x == 0. || at < 0. || at > storeys.y+.4) return stone;
  at = min(at,min(storeys.y,64.)-.01);
  int level = int(at);
  float y = fract(at);
  vec4 here = floorLamps[level];
  vec4 beside = floorLamps[clamp(level+(y < .5 ? -1 : 1),0,63)];
  if (here.a != 0. && here.a < .5) stone *= .74;
  vec3 wash = here.rgb*max(here.a,0.) + beside.rgb*max(beside.a,0.)*.4*exp(-7.*min(y,1.-y));
  return stone*(1.+.38*wash)+.06*wash;
}

vec3 rooftop(float seed) {
  vec2 delta = max(fwidth(uv)*.65, .01);
  float tone = .21 + .1 * seed;
  vec3 tar = vec3(tone*.87,tone*.93,tone*1.1);
  vec2 join = abs(fract(uv/3.)-.5)*3.;
  float detail = 1.-smoothstep(.23,.85,max(delta.x,delta.y));
  float seam = 1.-smoothstep(.0,.03+min(delta.x,delta.y),min(join.x,join.y));
  float tileTone = hash(floor(uv/3.+.5)+seed);
  tar *= .95+detail*(.10*tileTone-.21*seam);
  tar *= contact();
  // Meter-scale vents and skylights aligned to the long axis of the roof.
  vec2 p = mod(uv+5.,10.)-5.;
  float cell = hash(floor((uv+5.)/10.)+seed);
  vec2 size = vec2(.78,1.26);
  float box = rect(p,size,delta);
  float shadow = rect(p-vec2(.48,.63),size,delta+.22);
  float grille = rect(p,size-.15,delta);
  vec3 unitColor = mix(vec3(.53,.56,.61),vec3(.14,.2,.26),grille*.85);
  if (cell > .85) unitColor = mix(vec3(.54,.59,.61),vec3(.23,.36,.48),grille);
  float present = smoothstep(.57,.59,cell)*(1.-smoothstep(.3,.85,delta.x));
  float louver = .5+.5*cos(20.*p.y);
  unitColor *= 1.-detail*grille*.31*louver;
  return mix(tar, mix(tar*(1.-.68*shadow),unitColor,box),present);
}

vec3 facade(float seed, float floors, float light) {
  vec2 delta = max(fwidth(uv)*.62,.003);
  vec2 cell = floor(uv);
  vec2 p = fract(uv) - vec2(.5,.48);
  float height = uv.y/floors;
  float sideLight = .63+.3*light+.12*height;
  float detail = 1.-smoothstep(.12,.32,max(delta.x,delta.y));
  float stone = fract(seed*17.);
  bool masonry = floors > 4. || seed > .65;
  vec3 stucco = mix(vec3(.31,.38,.47),vec3(.59,.54,.46),stone);
  vec3 brick = mix(vec3(.39,.27,.24),vec3(.5,.49,.48),stone);
  vec3 body = masonry ? brick : stucco;
  float siding = cos(uv.y*113.1);
  body *= 1.+.06*siding*(1.-smoothstep(.01,.04,delta.y));
  vec2 size = vec2(masonry ? .28 : .21,.29);
  if (cell.y == 0. && floors > 2.) size = vec2(.38,.34);
  float frame = rect(p,size+.046,delta);
  float pane = rect(p,size,delta);
  float sash = rect(p,vec2(.018,size.y),delta);
  float rail = rect(p-vec2(0.,.09),vec2(size.x,.018),delta);
  float sill = rect(p+vec2(0.,size.y+.058),vec2(size.x+.079,.036),delta);
  float cornice = smoothstep(floors-.19,floors-.12,uv.y);
  float head = rect(p-vec2(0.,size.y+.052),vec2(size.x+.066,.032),delta);
  vec3 trim = mix(body,vec3(.82,.79,.73),masonry ? .26 : .52);
  float lit = step(.84,hash(vec2(floor(cell.x*.5),cell.y)+seed*95.));
  vec3 glass = mix(vec3(.085,.14,.21),vec3(.27,.37,.46),height);
  glass = mix(glass,vec3(1.,.73,.42),lit*.84);
  glass *= .71+.42*p.y+.27*hash(cell+seed);
  body = mix(body,trim,max(frame,max(sill,head))*detail);
  body = mix(body,trim,cornice);
  body *= sideLight*(.77+.23*smoothstep(.0,.82,uv.y));
  body *= 1.-.23*rect(p-vec2(0.,.37),vec2(.52,.031),delta)*detail;
  return mix(body,glass, pane*detail*(1.-.54*max(sash,rail)));
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}

// A roof of welded sheets: how much its joints, its stains and the odd newer
// sheet darken it.
float weather() {
  vec2 w = fwidth(uv);
  float seen = 1.-smoothstep(.12,.7,max(w.x,w.y));
  // Lines fall where fract() wraps, on the joints between the sheets.
  vec2 sheets = vec2(uv.x/26.+.37*floor(uv.y/3.),uv.y/3.);
  vec2 joint = (.5-abs(fract(sheets)-.5))*vec2(26.,3.);
  float seam = 1.-smoothstep(.03,.06+max(w.x,w.y),min(joint.x,joint.y));
  float stain = noise(uv*.19)*.6+noise(uv*.83)*.4;
  return .13*smoothstep(.3,.9,stain)+.05*hash(floor(sheets))+.20*seam*seen;
}

void main() {
  if (style.y == -13. || style.y == -15.) {
    // Parapets and plant (roofs.ts); -15 has louvred sides.
    vec3 rgb = vec3(uv,style.x);
    if (style.y == -15.) {
      float slat = masonry.y/.34, w = fwidth(slat);
      rgb *= 1.-.42*smoothstep(.35,.65,abs(fract(slat)-.5)*2.)*(1.-smoothstep(.3,.9,w));
    }
    float k = min(1.,opacity*2.);
    color = vec4(rgb*(1.-.45*shade())*mix(.34,1.,max(style.z,smoothstep(.18,1.,daylight)))*k,k);
    return;
  }
  if (style.y == -14.) {
    // The membrane over a company's roof: welded sheets, a little weather and
    // the light, laid over the brand colour underneath.
    float shadow = softShade();
    float dark = 1.-(1.-.58*shadow)*(1.-weather());
    float dust = .20;
    float lit = .06*daylight*(1.-shadow);
    float k = min(1.,opacity*1.2);
    color = vec4((dust*(1.-dark)*vec3(.43,.42,.40)+lit*vec3(1.,.95,.89)),1.-(1.-dark)*(1.-dust))*k;
    return;
  }
  if (style.y < -9.5) {
    // The plain city's own surfaces are drawn already; add only the light.
    // Walls turned from the sun are dark from MapLibre's own lamp.
    bool wall = style.y == -11.;
    bool ground = style.y == -12.;
    float shadow = softShade();
    float dark = wall
      ? .62 * shadow * smoothstep(0., .25, style.z)
      : ground
        ? .68 * shadow
        : 1. - contact() * (1. - .66 * shadow);
    // A roof edge catches the last light: a hairline that stays crisp at city scale too.
    float px = fwidth(uv.y);
    float rim = wall ? (1. - smoothstep(.2, .2 + max(px, .12), uv.y)) * (1. - smoothstep(1.2, 6.5, px)) : 0.;
    // Low sun on whatever faces it, fading out with the shadow map's edge.
    vec2 reach = abs(ray.xy - .5);
    float sun = daylight * (1. - shadow) * (1. - smoothstep(.32, .5, max(reach.x, reach.y)));
    float lit = sun * (wall ? .21 * max(0., style.z) : ground ? 0. : .11);
    lit += rim * (.12 + .18 * max(0., style.z) * sun);
    color = vec4(vec3(1., .95, .89) * lit * opacity, dark * opacity);
    return;
  }
  if (style.y == -6.) {
    float panel = uv.y / 1.24;
    float aa = max(fwidth(panel)*.54,.002);
    float distance = abs(fract(panel)-.5);
    float seam = 1.-smoothstep(.01,.03+aa,distance);
    float detail = 1.-smoothstep(.17,.65,aa);
    float grain = hash(vec2(floor(panel+.5),0.));
    float sheen = .92+.13*grain+.12*cos(uv.x*.28);
    vec3 metal = vec3(.29,.35,.42)*(sheen-.37*seam*detail);
    color = vec4(metal*contact()*(1.-.41*shade()),1.);
    return;
  }
  if (style.y == -5.) {
    vec2 bond = masonry / vec2(.23,.085);
    vec2 width = max(fwidth(bond),.001);
    bond.x += mod(floor(bond.y),2.)*.5;
    float detail = 1.-smoothstep(.18,.83,max(width.x,width.y));
    float brick = rect(fract(bond)-.5,vec2(.47,.43),width*.55);
    vec3 clay = vec3(uv,style.x);
    vec3 grain = mix(vec3(.5,.42,.37),clay*(.90+.2*hash(floor(bond))),brick);
    color = vec4(lamplight(mix(clay,grain,detail)*(1.-.36*shade())),1.);
    return;
  }
  if (style.y == -8.) {
    // Meter-scale expansion joints, granite edging and a narrow gutter.
    vec2 tile = uv / 1.52;
    vec2 delta = max(fwidth(tile),.004);
    vec2 grid = abs(fract(tile+.5)-.5);
    vec2 joint = 1.-smoothstep(vec2(.004),.008+delta*.58,grid);
    float detail = 1.-smoothstep(.23,.69,max(delta.x,delta.y));
    float noise = hash(floor(tile)+style.x);
    float tone = .87+.12*noise-.32*max(joint.x,joint.y)*detail;
    vec3 slab = vec3(.32,.32,.34)*tone;
    if (uv.y < .19) slab = vec3(.52,.51,.47)*(.92+.08*tone);
    if (uv.y < 0.) slab *= .48;
    float light = 1.-.49*shade();
    color = vec4(slab*light*opacity,opacity);
    return;
  }
  if (style.y == -9.) {
    float width = max(.015, fwidth(uv.x)*.48);
    float bar = 1.-smoothstep(.24-width,.24+width,abs(fract(uv.x)-.5));
    if (style.x > .5) bar = 0.;
    float edge = .85*smoothstep(1.42,1.54,abs(uv.y));
    float paint = max(bar,edge)*opacity*(.46-.19*shade());
    color = vec4(vec3(.79,.79,.73),1.)*paint;
    return;
  }
  if (style.y == -7.) {
    color = vec4(uv,style.x,1.);
    return;
  }
  if (style.y == -2.) {
    color = vec4(lamplight(vec3(uv,style.x)*(1.-.36*shade())),1.);
    return;
  }
  if (style.y == -3.) {
    // The inspected office's roof, once the brand colour has stepped aside.
    color = vec4(vec3(.41,.415,.42)*contact()*(1.-weather())*(1.-.40*softShade()),1.);
    return;
  }
  vec3 rgb = style.y < 0. ? rooftop(style.x) : facade(style.x,style.y,style.z);
  rgb *= 1.-shade()*vec3(.43,.36,.28);
  color = vec4(rgb * opacity,opacity);
}`;
