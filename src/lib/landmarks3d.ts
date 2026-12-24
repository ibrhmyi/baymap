import {
  MAT_ALUMINUM,
  MAT_BEAUX_WIN,
  MAT_BRICK,
  MAT_CROWN,
  MAT_DIAMOND,
  MAT_DECK,
  MAT_GOLDEN_DECK,
  MAT_CARNELIAN,
  MAT_FLOODLIT,
  MAT_EMISSIVE,
  MAT_FOLIAGE,
  MAT_GLASS_MOD,
  MAT_PERFORATED,
  MAT_PV,
  MAT_QUARTZ,
  MAT_STEEL,
  MAT_SPIRE,
  MAT_STONE,
  MAT_LIGHTWELL,
} from "./materials";
import { piers } from "./harbor";
import { viaduct } from "./viaduct";
import { sunVertex, sunFragment, type Sunlight } from "./sun";
import type {
  CustomLayerInterface,
  Map as CityMap,
  MercatorCoordinate,
} from "maplibre-gl";
import { groundOf, onGroundChange } from "./terrain";
import { bayFragment, bayVertex, LANDMARK_ORIGIN } from "./bay";
import type { Point, Site } from "./catalog";
import { glow } from "./glow";
import { MODEL_NAMES, OFFICE_TOWERS } from "./sculpted";
import { floorLights as tenantLights } from "./xray";

export { LANDMARK_PINS, type LandmarkPin } from "./landmarkPins";

// Multi-material procedural PBR-inspired WebGL2 shader with live color/monochrome toggle
const solidVert = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 colorIn;
layout(location=3) in vec4 localMeta; // xyz: meters in landmark local frame, w: material ID
layout(location=4) in float lift;     // ground under this landmark (terrain)
${sunVertex}
uniform mat4 projection;
uniform vec3 eye;
uniform float unit;
out vec3 toEye;
out vec3 vNormal;
flat out vec4 vColor;
out vec4 vLocal;
void main() {
  ray = projectSun(vec3(position.xy,position.z+lift));
  gl_Position = projection * vec4(position.xy, position.z + lift, 1.);
  toEye = eye - vec3(position.x,-position.y,position.z+lift)/unit;
  gl_Position.z -= 0.000042 * gl_Position.w;
  vNormal = normal;
  vColor = colorIn;
  vLocal = localMeta;
}`;

const solidFrag = `#version 300 es
precision highp float;
${sunFragment}
in vec3 vNormal;
in vec3 toEye;
flat in vec4 vColor;
in vec4 vLocal;
uniform float uColorMix;
uniform vec2 clockAngles;
uniform float storeyHeight;
uniform float glow; // under the pointer
uniform sampler2D lagoon;
uniform vec2 lagoonPixel;
uniform vec4 floorLights[64];
out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float snoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  return snoise(p) * 0.56 + snoise(p * 2.13 + vec2(7.3, 13.1)) * 0.29 + snoise(p * 4.47 + vec2(19.7, 3.9)) * 0.15;
}

// Antialias a mullion or horizontal course. As the bays become smaller
// than one pixel converge to their mean coverage, avoiding moiré.
float seam(float t, float width) {
  float aa = max(.001, fwidth(t)*.5);
  float d = abs(fract(t+.5)-.5);
  return mix(1.-smoothstep(width-aa,width+aa,d), 2.*width, smoothstep(.2,.5,aa));
}

float hand(vec2 p, float angle, float len) {
  vec2 dir = vec2(sin(angle), cos(angle));
  float d = length(p-dir*clamp(dot(p,dir),-.13,len));
  return 1.-smoothstep(.035,.075,d);
}

vec3 atrium(vec3 pos, float fresnel) {
    float arc = atan(pos.y,pos.x)*31.831;
    float level = (pos.z-2.)/5.4;
    float grid = max(seam(arc,.034),seam(level*4.,.046));
    float suite = hash21(floor(vec2(arc/4.,level)));
    vec3 interior = mix(vec3(.24,.32,.46),vec3(1.,.68,.37),suite);
    interior *= .72+.28*fract(level);
    interior += vec3(.23,.15,.054)*seam(arc*.5,.06);
    interior += vec3(.52,.37,.24)*seam(level-.83,.04);
    vec3 lit = mix(interior,vec3(.11,.16,.24),grid);
    lit += vec3(.21,.31,.44)*fresnel;
    lit += vec3(.19,.15,.085)*exp(-abs(pos.z-5.)*.21);
    return lit;
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 pos = vLocal.xyz;
  int mat = int(vLocal.w + 0.5);

  if (mat == 34) {
    // The surf strip falls from .56 m at the rock to .24 m offshore.
    float noise = hash21(floor(pos.xy * 1.7));
    float swell = sin(.33*pos.x+.21*pos.y) + cos(.53*pos.y-.12*pos.x);
    float d = (.56-pos.z)*37.5 + .9*swell + noise;
    float foam = exp(-abs(d-4.1)*.86) * (.14+.71*noise);
    float shoal = .37*(1.-smoothstep(2.,10.,d));
    float opacity = (foam+shoal)*smoothstep(.24,.34,pos.z);
    if (opacity < .015) discard;
    outColor = vec4(mix(vColor.rgb,vec3(.83,.94,1.),foam*1.3),opacity);
    return;
  }
  // Key studio directional light matched to mapStyle.ts (SW-W dusk key + cool sky rim)
  vec3 keyDir = normalize(vec3(-0.56, -0.44, 0.70));
  vec3 fillDir = normalize(vec3(0.55, 0.42, 0.38));
  vec3 viewDir = normalize(toEye);
  vec3 halfVec = normalize(keyDir + viewDir);

  float diffKey = max(dot(N, keyDir), 0.0);
  float diffFill = max(dot(N, fillDir), 0.0);
  float roofUp = clamp(N.z, 0.0, 1.0);
  float sideFactor = 1.0 - abs(N.z);
  float fresnel = pow(1.0 - max(dot(N, viewDir), 0.0), 3.0);

  // Ground-contact ambient occlusion physically seats landmarks into obsidian map
  float groundAO = mix(0.60, 1.0, smoothstep(0.0, 8.5, pos.z));
  float baseUplight = exp(-max(pos.z, 0.0) * 0.055) * sideFactor;

  // Color vs Monochrome architectural obsidian-silver mode
  float luma = dot(vColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 monoCol = mix(vec3(0.09, 0.11, 0.15), vec3(0.42, 0.46, 0.55), clamp(luma * 1.05, 0.0, 1.0));
  vec3 albedo = mix(monoCol, vColor.rgb, uColorMix);

  // Horizontal coordinate along wall surface for procedural facade detailing.
  // Dedicated diagonal branch keeps 45-degree chamfered walls (SFMOMA hotel,
  // 535 Mission, Chase Center, etc.) off the |nx| == |ny| seam where dFdx/dFdy
  // noise previously flipped axes per 2x2 pixel quad.
  vec2 localNormal = normalize(vec2(dFdx(pos.y)*dFdy(pos.z)-dFdy(pos.y)*dFdx(pos.z),
                                    dFdx(pos.z)*dFdy(pos.x)-dFdy(pos.z)*dFdx(pos.x)) + vec2(1e-8));
  float wallU = abs(localNormal.x) > abs(localNormal.y) + 0.15
    ? pos.y
    : abs(localNormal.y) > abs(localNormal.x) + 0.15
      ? pos.x
      : 0.70710678 * (localNormal.x * localNormal.y > 0.0 ? (pos.x - pos.y) : (pos.x + pos.y));
  float wallV = pos.z;

  vec3 lit = vec3(0.0);

  if (mat == 41) {
    // Five upper levels step back above the plaza-facing terrace.
    float level = pos.z>26.9 ? (pos.z-26.96)/4.368 : (pos.z-11.2)/5.1;
    float pane = wallU/1.46;
    float grid = max(seam(pane,.037),seam(level,.058));
    float room = hash21(floor(vec2(pane/3.,level)));
    float lamp = smoothstep(.43,.7,room);
    vec3 interior = mix(vec3(.13,.19,.28),vec3(.87,.61,.36),lamp);
    float edge = seam(level-.81,.035);
    interior *= .62+.28*fract(level);
    interior += vec3(.75,.59,.37)*edge*lamp;
    float sky = smoothstep(-.3,.42,reflect(-viewDir,N).z);
    lit = mix(interior+vec3(.15,.21,.3)*sky,vec3(.11,.15,.2),grid);
    lit += vec3(.19,.25,.33)*fresnel+.14*seam(pane/5.,.02);
  } else if (mat == 40) {
    // Roof seams and the soft, cool reflection of the sky.
    float radius = length(pos.xy);
    float edge = smoothstep(53.,61.,radius);
    float rib = seam(pos.y/2.45,.018);
    lit = albedo * (.92-.065*rib-.16*edge+.1*pos.y/61.);
    lit += vec3(.13,.055,.016)*smoothstep(-30.,55.,pos.x);
  } else if (mat == 39) {
    // Trace the reflected ray back to the cylindrical glass wall.
    // Each sphere has a local east/north frame, rotated 4.5° from the arena.
    vec3 normal = vColor.b>.5 ? normalize(pos-vec3(0.,0.,3.95)) : N;
    vec3 dir = reflect(-viewDir,normal);
    mat2 local = mat2(.996917,-.078459,.078459,.996917);
    vec2 origin = local*pos.xy + vColor.rg*vec2(100.,-100.);
    dir.xy = local*dir.xy;
    vec3 sky = mix(vec3(.66,.72,.86),vec3(.06,.15,.31),smoothstep(.08,.86,dir.z));
    vec2 paving = (origin-dir.xy*(pos.z-1.55)/min(dir.z,-.01))/vec2(2.2,1.1);
    float joint = max(seam(paving.x,.02),seam(paving.y,.04));
    lit = mix(vec3(.35,.32,.3)-.09*joint,sky,smoothstep(-.22,.23,dir.z));
    lit *= 1.-.75*exp(-abs(dir.z)*8.);
    float b = dot(origin,dir.xy);
    float a = max(dot(dir.xy,dir.xy),.0001);
    float d = b*b-a*(dot(origin,origin)-76.*76.);
    float t = (-b-sqrt(max(0.,d)))/a;
    vec3 hit = vec3(origin,pos.z) + dir*t;
    vec3 reflected = atrium(hit,.18);
    if (d>0. && t>0. && hit.z>1.55 && hit.z<41. && hit.y>-54. && hit.y<42.) {
      lit = hit.z>33.4 ? vec3(.46,.49,.55) : reflected;
      if (abs(hit.z-9.6)<.45) lit = vec3(1.,.85,.52);
    }
  } else if (mat == 42) {
    vec2 paver = pos.xy*vec2(1.8,3.6);
    paver.x += .5*mod(floor(paver.y),2.);
    float joint = max(seam(paver.x,.034),seam(paver.y,.064));
    lit = albedo*(.76+.23*hash21(floor(paver))-.27*joint);
    // 28 flush bronze plaques on the History Walk.
    if (pos.x>-38. && pos.x<126.) {
      vec2 edge = abs(vec2(mod(pos.x+40.,6.)-3.,pos.y+96.))-vec2(.43,.33);
      lit = mix(lit,vec3(.57,.33,.12),1.-smoothstep(-.04,.04,max(edge.x,edge.y)));
    }
  } else if (mat == 38) {
    vec2 tile = pos.xy/vec2(2.2,1.1);
    float joint = max(seam(tile.x,.012),seam(tile.y,.024));
    float pool = exp(-.09*abs(abs(pos.x)-77.)-.27*abs(mod(pos.y+4.,8.)-4.));
    lit = albedo*(.74+.14*hash21(floor(tile))-.17*joint);
    // Light spilling through the shop windows and from the entry screen.
    float shop = exp(-.31*abs(abs(pos.y-17.)-34.));
    float board = exp(-.048*abs(pos.x+77.)-.004*pos.y*pos.y);
    float gate = length((pos.xy+vec2(107.,-10.))*vec2(1.,.92));
    float bands = seam(gate/3.7,.033)*smoothstep(1.,9.,gate);
    float ring = length(pos.xy-vec2(73.,-51.));
    float groove = seam(ring/3.2,.026);
    if (pos.z>20.) {
      float edge = min(abs(pos.y+40.),abs(pos.y-73.));
      lit *= 1.-.4*exp(-.6*edge);
      lit += vec3(.38,.22,.12)*exp(-.43*abs(abs(pos.y-17.)-39.));
    } else if (pos.x < -77. && abs(pos.y-17.)<34.) {
      lit += vec3(.05,.17,.37)*board + vec3(.58,.31,.1)*shop;
      lit *= 1.-.25*bands;
    }
    lit += vec3(.56,.34,.16)*pool;
    if (ring<14.) {
      // Soft contact shadows at the five points where the steel meets the plaza.
      float angle = atan(pos.y+51.,pos.x-73.)-.174533;
      float gap = abs(mod(angle+.628319,1.256637)-.628319);
      float distance2 = ring*ring+73.96-17.2*ring*cos(gap);
      lit *= (1.-.65*groove)*(1.-.83*exp(-.34*distance2));
    }
  } else if (mat == 36) {
    // The arena's slotted aluminum panels run around the drum.
    float arc = atan(pos.y,pos.x)*18.46197;
    vec2 panel = vec2(arc,pos.z/1.36);
    float joint = max(seam(panel.x,.009),seam(panel.y,.023));
    vec2 punch = abs(fract(panel)-.5);
    float slot = step(.69,hash21(floor(panel)))*(1.-smoothstep(.29,.35,punch.x));
    slot *= seam(panel.y+.5,.065);
    float edge = exp(-.39*abs(pos.z-11.));
    lit = albedo*(.52+.4*diffKey+.19*diffFill+.04*hash21(floor(panel))-.22*joint-.42*slot);
    lit += vec3(.25,.3,.42)*pow(max(dot(N,halfVec),0.),16.);
    lit += vec3(.06,.12,.22)*edge;
  } else if (mat == 37) {
    // Through the two glass atria see the lit edges of the concourses.
    lit = atrium(pos,fresnel);
  } else if (mat == 35) {
    // Smooth the broad silver cupola and pick out its standing seams.
    vec3 dome = normalize(vec3(pos.xy,4.7*(pos.z-39.15)));
    float joint = seam(15.279*atan(pos.y,pos.x),.046);
    lit = albedo*(.44+.38*max(0.,dot(dome,keyDir))+.19*dome.z-.18*joint);
  } else if (mat == 46) {
    // Saw cuts, weathering and darker strips of repaired concrete at
    // Fort Point. Align the joints with the wall along the gorge.
    vec2 slab = mat2(.477,.879,-.879,.477)*pos.xy/3.2;
    float repair = hash21(floor(slab));
    float grit = hash21(floor(slab*19.));
    float joint = max(seam(slab.x,.014),seam(slab.y,.014));
    float stain = sin(slab.x*1.4+sin(slab.y*1.7))*cos(slab.y*.8);
    float light = .79+.132*repair+.087*grit+.057*stain-.21*joint;
    lit = albedo*light*(1.-.26*exp(-.005*pos.y*pos.y));
  } else if (mat == 33) {
    // The exposed rock darkens at the tide line. Break the angled
    // sediment beds into ledges, dark seams and pale mineral flecks.
    float grit = hash21(floor(pos.xy*1.9+pos.z*3.2));
    float bed = dot(pos,vec3(.22,-.13,.66))+.18*sin(pos.x+pos.y*.54)+.19*grit;
    float split = seam(bed,.045);
    float dry = smoothstep(.4,3.4,pos.z+.85*grit);
    float shade = (.48+.46*diffKey+.25*diffFill)*(.71+.42*grit+.1*fract(bed));
    lit = albedo*shade*(1.-.42*split)*mix(vec3(.28,.37,.42),vec3(1.),dry);
  } else if (mat == 32) {
    // Heavy inset frames, closely spaced bars and streaks below each sill.
    vec2 bay = vec2(wallU/3.5,(wallV-41.8)/4.);
    vec2 dist = abs(fract(bay)-.5);
    float rim = max(dist.x-.267,dist.y-.344);
    float aa = max(.002,.53*max(fwidth(bay.x),fwidth(bay.y)));
    float border = smoothstep(-aa,aa,rim);
    float bars = max(seam(bay.x*12.,.085),seam(bay.y*8.,.062));
    float rust = hash21(vec2(floor(wallU*8.),floor(bay.y-.14)));
    float wash = exp(-fract(.16-bay.y)*5.)*rust;
    float inner = smoothstep(.0,.04+aa,-rim);
    float warm = smoothstep(.72,.81,hash21(floor(bay)));
    vec3 glass = mix(vec3(.16,.21,.26),vec3(1.,.74,.39),warm);
    glass *= (.48+.52*inner)*(1.-.68*bars);
    vec3 coat = albedo*(.54+.34*diffKey+.21*diffFill-.24*wash);
    coat *= .79+.21*smoothstep(0.,.052+aa,rim);
    lit = mix(glass,coat,border);
  } else if (mat == 26) {
    // Standing seams run down each side of the ridge. The raised
    // clerestory shelters a narrow strip of the metal below it.
    float panel = floor(pos.x/1.2);
    float joint = max(seam(pos.x/1.2,.035),seam(pos.y/5.,.015));
    float sheen = pow(max(dot(N,halfVec),0.),24.);
    float exposure = smoothstep(2.7,5.4,abs(pos.y));
    lit = albedo*(.52+.37*diffKey+.19*diffFill+.08*hash21(vec2(panel,1.))-.24*joint);
    lit = lit*(.67+.33*exposure)+vec3(.19,.21,.23)*sheen;
  } else if (mat == 29) {
    // Wrap the drum in sixteen tall, recessed windows. Stay aligned
    // to the paired columns even where the tangent changes direction.
    float x = fract(atan(pos.y,pos.x)*2.546479);
    float y = pos.z-38.;
    float edge = max(abs(x-.5)*6.36-1.58,abs(y-6.5)-4.25);
    float frame = max(seam((x-.5)*4.,.048),seam((y-6.5)/1.7,.055));
    vec3 glass = mix(vec3(.3,.35,.43),vec3(1.,.75,.39),uColorMix);
    glass *= (.55+.45*smoothstep(8.,10.,y))*(1.-.79*frame);
    vec3 wall = albedo*(.65+.32*diffKey-.12*seam(y,.065));
    wall += vec3(.4,.24,.08)*exp(-.27*y);
    wall *= 1.-.36*exp(-abs(edge-.28)*6.);
    lit = mix(glass,wall,smoothstep(-.1,.1,edge));
  } else if (mat == 21) {
    // Eight-metre bays with a fanlight over three recessed sashes.
    float x = mod(wallU+4.,8.)-4.;
    float level = pos.z-2.;
    float y = level < 5. ? level-2.4 : level-10.3;
    float arch = length(vec2(x,max(y,0.)));
    float aa = clamp(fwidth(arch)*.55,.04,.35);
    float reveal = smoothstep(2.55-aa,2.55+aa,arch);
    float trim = 1.-smoothstep(.12,.12+aa,abs(arch-3.));
    float bar = max(seam(x/1.7+.5,.06),seam(y/2.5,.044));
    if (y>0.) bar = seam(atan(x,y)*1.91,.05);
    float suite = hash21(vec2(round(wallU/8.),step(5.,level)));
    vec3 interior = mix(vec3(.12,.18,.24),vec3(1.,.74,.4),.25+.7*suite);
    interior *= (1.-.65*bar)*(.58+.42*smoothstep(0.,2.,2.55-arch));
    vec3 stone = albedo*(.64+.28*diffKey+.19*trim-.11*seam(level,.06));
    lit = mix(interior,stone,max(reveal,1.-smoothstep(.08,.28,abs(level-5.))));
  } else if (mat == 22) {
    // Blue photovoltaic glass divided into racks and individual modules.
    vec2 cell = pos.xy/vec2(2.,1.);
    float joint = max(seam(cell.x,.029),seam(cell.y,.027));
    float rack = max(seam(cell.x/5.,.022),seam(cell.y/4.,.028));
    lit = albedo*(.82+.25*hash21(floor(cell))) + vec3(.09,.13,.18)*joint;
    lit += vec3(.24,.27,.31)*rack+vec3(.3,.47,.72)*pow(fresnel,.4);
  } else if (mat == 12) {
    // The Ferry Building's four dials run from 0 to 7 m along their wall.
    bool ferry = pos.y>0.;
    vec2 clock = ferry ? vec2(38.,3.5) : pos.z>36. ? vec2(40.,2.4) :
      pos.z>20. ? vec2(29.6,1.22) : vec2(10.7,.457);
    vec2 dial = vec2(ferry ? pos.x-3.5 : pos.x,pos.z-clock.x)/clock.y;
    float radius = length(dial);
    if(radius > 1.) discard;
    float tick = seam(atan(dial.x,dial.y)*1.90986,.065)*smoothstep(.65,.72,radius);
    float ink = max(max(hand(dial,clockAngles.x,.5),hand(dial,clockAngles.y,.76)),
                    max(tick,smoothstep(.87,.94,radius)));
    lit = mix(albedo,vec3(.11,.09,.075),ink);
  } else if (mat == 10) {
    // The upper six levels carry a low resolution LED screen. Sample
    // original fog bands on a cylindrical grid of 156 by 70 lights.
    float angle = atan(pos.y-1.,pos.x+1.1);
    vec2 grid = vec2(angle*24.82817,(pos.z-289.)*1.892);
    vec2 led = (floor(grid)+.5)/vec2(24.82817,70.);
    float ridge = sin(led.x*3.+.7*sin(led.x*5.));
    float cloud = led.y+.22*ridge+.04*sin(led.x*7.+led.y*8.);
    float fog = exp(-pow(abs(cloud-.59)*4.,2.));
    vec3 hue = mix(vec3(.86,.45,.3),vec3(.25,.33,.56),led.y);
    hue += vec3(.42,.34,.26)*fog;
    float pixel = seam(grid.x,.11)+seam(grid.y,.09);
    vec3 screen = mix(vec3(.72,.8,.91),hue,uColorMix)*(.99-.18*pixel);
    float ring = seam((pos.z-270.)/4.45,.05);
    float fin = seam(grid.x*.5,.078);
    vec3 frame = vec3(.66,.67,.68)*(.5+.6*diffKey);
    vec3 backing = vec3(.15,.17,.2)+.14*seam(grid.y*.8,.22);
    lit = mix(backing,screen,smoothstep(288.,290.,pos.z));
    lit = mix(lit,frame,max(fin,ring)*.65)+fresnel*.13;
  } else if (mat == 31) {
    // Shielded floodlights at the base of the granite columns.
    float falloff = exp(-max(0.,pos.z-8.)*.10);
    vec3 amber = mix(vec3(.57,.63,.72),vec3(1.,.74,.39),uColorMix);
    lit = albedo*(.46+.46*diffKey+.24*diffFill-.13*seam(pos.z,.036));
    lit += amber*(.14+.36*falloff)*sideFactor;
  } else if (mat == 49) {
    // Coit Tower after sunset. Floodlights on the terrace graze the shaft
    // and fade as they climb; the galleries are lit again from inside.
    // Each flute is brightest on its rim and falls off into the groove.
    float turn = atan(pos.y,pos.x)*3.819719;
    float blur = smoothstep(.12,.5,fwidth(turn));
    float shaft = step(11.,pos.z)*(1.-step(51.,pos.z))*sideFactor;
    float groove = mix(sin(3.141593*fract(turn)),.64,blur);
    float flood = mix(.46,1.,exp(-max(0.,pos.z-10.)*.045));
    flood = max(flood,.82*smoothstep(47.,58.,pos.z));
    float pour = seam(pos.z/1.83,.02)*sideFactor;
    vec3 warm = mix(vec3(.8,.87,1.),vec3(1.,.965,.91),uColorMix);
    lit = albedo*warm*flood*(1.-.34*shaft*groove)*(.8+.2*sideFactor)*(1.-.12*pour);
    // Four floodlights, one off each corner, leave the drum round.
    vec2 lamp = abs(N.xy);
    lit *= .74+.2*sideFactor*(lamp.x+lamp.y-.6)+.24*diffKey+.08*diffFill;
  } else if (mat == 30) {
    // Aluminum panels on the pyramid reflect the uplights at the base
    // of the spire. Vertical joints converge towards the beacon.
    float t = (pos.z-212.)/46.;
    float halfWidth = mix(6.,.55,t);
    float joint = max(seam(wallU*5./halfWidth,.046),seam(pos.z/2.2,.043));
    float light = exp(-t*3.5)*(.7+.3*cos(wallU*2.));
    lit = albedo*(.47+.41*diffKey+.16*diffFill-.20*joint);
    lit += vec3(.62,.53,.35)*light+.2*fresnel;
  } else if (mat == 7) {
    // MAT_EMISSIVE: scoreboards, floodlights, clocks, golden lanterns, beacons
    vec3 monoEmit = vec3(0.68, 0.74, 0.84) * max(luma, 0.45);
    vec3 emitCol = mix(monoEmit, vColor.rgb, uColorMix);
    // Subtle pixel/LED scanline texture on large panels
    float scan = 0.94 + 0.06 * sin(wallV * 6.0);
    lit = emitCol * scan * 1.12;
  } else if (mat == 8) {
    float wave = hash21(floor(pos.xy*vec2(2.1,3.4)))-.5;
    wave += .42*sin(3.3*pos.x+sin(pos.y*1.4)+sin(pos.x*.83+pos.y*2.6));
    lit = albedo*(.71+.13*wave) + vec3(.32,.44,.58)*pow(max(dot(N,halfVec),0.),42.);
    if (lagoonPixel.x>0.) {
      vec2 uv = gl_FragCoord.xy*lagoonPixel;
      // Elongate ripples across the reflected columns in perspective.
      float ripple = sin(pos.x*5.7+sin(pos.y*1.3)+wave*.8);
      vec3 mirror = texture(lagoon,uv+vec2(.001*wave,.005*ripple+.004*wave)).rgb;
      lit = mix(lit,mirror, (.56+.29*fresnel)*(.95+.12*wave));
    }
  } else if (mat == 28) {
    // Translucent folds of the terminal screen, backlit from the bus deck.
    float u = dot(pos.xy, vec2(1.));
    float lattice = max(seam((u+pos.z)*1.7,.17),seam((u-pos.z)*1.7,.17));
    float light = .24+.52*pow(abs(sin(u*.126)),3.);
    vec3 glow = mix(vec3(.18,.27,.38),vec3(1.,.71,.4),light);
    lit = mix(glow,albedo*(.47+.42*diffKey),lattice);
    lit *= 1.-.3*seam(pos.z/4.,.024);
    lit += vec3(.51,.37,.2)*(1.-smoothstep(7.,7.6,pos.z));
  } else if (mat == 23) {
    // Native grasses darken in the valleys beneath the two large hills.
    float hill = smoothstep(15.2,25.,wallV);
    float macro = fbm(pos.xy*.18);
    float tuft = fbm(pos.xy*1.15+macro*.8);
    float blade = snoise(pos.xy*5.5)*(1.-smoothstep(.08,.35,length(fwidth(pos.xy))));
    float wrapKey = smoothstep(-.15,.95,dot(N,keyDir)*.7+.3);
    vec3 meadow = mix(albedo*vec3(.78,.86,.74), albedo*vec3(1.14,1.08,.76), smoothstep(.28,.82,macro*.6+hill*.5));
    lit = meadow*(.34+.50*wrapKey+.22*hill)*(.82+.28*tuft+.10*blade);
    lit += vec3(.08,.055,.015)*uColorMix*hill*wrapKey;
    // The planting bed has a narrow gravel border inside the solar canopy.
    float edge = min(73.-abs(pos.x),44.5-abs(pos.y));
    lit = mix(vec3(.47,.45,.39),lit,smoothstep(1.1,1.35,edge));
  } else if (mat == 13) {
    // Organic botanical canopy: multi-octave smooth FBM leaf clusters,
    // wrapped hemisphere diffuse, and warm backlit subsurface transmittance.
    vec2 leafCoord = pos.xy * 1.15 + vec2(pos.z * 0.62, -pos.z * 0.48);
    float cluster = fbm(leafCoord);
    float dapple = fbm(leafCoord * 2.6 + vec2(cluster * 1.4, -cluster));
    float wrapKey = max(0., (dot(N, keyDir) + 0.42) / 1.42);
    float sss = pow(max(0., dot(viewDir, -keyDir)), 2.5) * (0.35 + 0.65 * cluster);
    float crownAO = mix(0.64, 1.14, clamp(roofUp * 0.65 + cluster * 0.55, 0., 1.));
    vec3 deepLeaf = albedo * vec3(0.62, 0.74, 0.70);
    vec3 sunLeaf = albedo * vec3(1.22, 1.26, 0.84);
    vec3 foliage = mix(deepLeaf, sunLeaf, smoothstep(0.24, 0.82, cluster * 0.65 + wrapKey * 0.45));
    lit = foliage * (0.38 + 0.48 * wrapKey + 0.18 * diffFill) * crownAO * (0.86 + 0.26 * dapple);
    lit += vec3(0.16, 0.18, 0.05) * sss * uColorMix;
    lit += vec3(0.06, 0.05, 0.018) * roofUp * wrapKey * uColorMix;
  } else if (mat == 4) {
    // The Grand Hall glows through the frosted panels of the oculus.
    // Seen from the path, its light fades into the glass paving.
    if (pos.z > 22.3) {
      float mullion = max(seam((pos.z-22.)/1.6,.025),seam(wallU/1.9,.03));
      lit = mix(vec3(.69,.78,.84),vec3(1.,.96,.87),roofUp*.68+.24*diffKey);
      lit *= (1.-.66*mullion) * (pos.z > 32. ? .73 : 1.);
    } else {
      vec2 tile = pos.xy / 2.;
      float joint = max(seam(tile.x,.021),seam(tile.y,.021));
      float lamp = length(vec2(mod(pos.x+1.5,3.)-1.5,abs(pos.y)-3.75));
      float shine = exp(-abs(pos.x-64.)*.085);
      lit = vec3(.23,.35,.39)*(.78+.16*hash21(floor(tile))+.68*shine);
      lit *= 1.-.53*joint;
      lit += vec3(1.,.71,.34)*exp(-lamp*2.6);
    }
  } else if (mat == 18) {
    // 90-foot base paths, the infield arc and the batter's boxes all
    // share a playing surface. Anchor the chalk at home plate.
    vec2 field = vec2(pos.x,abs(pos.y));
    vec2 base = vec2(field.x+field.y,field.x-field.y)*.707107;
    float aa = clamp(fwidth(base.y)*.65,.07,.65);
    vec2 stripe = smoothstep(vec2(-.22),vec2(.22),sin(base*.51));
    float turf = (stripe.x+stripe.y-1.)*.114;
    vec3 grass = albedo*(.94+turf+.10*fbm(pos.xy*.65));
    float inner = max(abs(base.x-13.716),abs(base.y-13.716));
    float dirt = 1.-smoothstep(28.-aa,28.+aa,length(field-vec2(18.44,0.)));
    dirt *= smoothstep(12.-aa,12.+aa,inner)*smoothstep(-1.2-aa,-1.2+aa,base.y);
    dirt = max(dirt,1.-smoothstep(3.9-aa,3.9+aa,length(field)));
    dirt = max(dirt,1.-smoothstep(2.8-aa,2.8+aa,length(field-vec2(18.44,0.))));
    float path = 1.-smoothstep(.72-aa,.72+aa,abs(base.y));
    dirt = max(dirt,path*step(0.,base.x)*step(base.x,27.432));
    float line = (1.-smoothstep(.16-aa,.16+aa,abs(base.y)))*step(0.,base.x);
    vec2 boxEdge = abs(field-vec2(.16,1.03))-vec2(.91,.61);
    float chalk = abs(max(boxEdge.x,boxEdge.y));
    line = max(line,1.-smoothstep(.069-aa,.069+aa,chalk));
    float bag = max(abs(mod(base.x+13.716,27.432)-13.716),
                    abs(mod(base.y+13.716,27.432)-13.716));
    float bases = (1.-smoothstep(.31-aa,.31+aa,bag))*step(inner,14.6);
    float rake = hash21(floor(field*7.));
    float grit = .86+.18*rake+.04*sin(13.*length(field-vec2(18.44,0.)));
    lit = mix(grass,vec3(.76,.47,.3)*grit,dirt);
    lit = mix(lit,vec3(1.,.97,.87),max(bases,line));
    lit *= .84+.17*smoothstep(-9.,34.,base.y);
  } else if (mat == 19) {
    // Raked grandstands, divided by concrete aisles and crosswalks.
    float tier = pos.z*2.5;
    float section = atan(pos.y,pos.x-29.)*4.77465;
    float aisle = max(seam(section,.037),seam(tier/18.,.035));
    float row = seam(tier,.21);
    // Keep the bleacher seats as narrow as those behind the plate.
    float places = round(length(pos.xy-vec2(29.,0.))*.38);
    vec2 seatUV = vec2(section*places,tier);
    float person = hash21(floor(seatUV));
    vec3 seat = mix(albedo,vec3(.065,.083,.102),step(.24,person));
    seat = mix(seat,vec3(.88,.32,.085),step(.76,person));
    seat = mix(seat,vec3(.9,.84,.73),step(.936,person));
    float head = smoothstep(.19,.29,fract(tier))*(1.-smoothstep(.41,.5,fract(tier)));
    float gap = smoothstep(.23,.47,abs(fract(seatUV.x)-.5));
    seat = mix(seat,vec3(.82,.61,.44),head*step(.25,person)*.52);
    seat = mix(seat,albedo,.56*gap);
    seat = mix(seat,vec3(.234,.188,.14),.36*smoothstep(.9,2.5,fwidth(seatUV.x)));
    lit = mix(seat*(1.-.39*row),vec3(.44,.42,.4),aisle);
    lit *= .69+.35*smoothstep(0.,.32,fract(tier/18.));
  } else if (mat == 20) {
    vec2 board = vec2(pos.x,pos.z-26.1);
    float band = abs(board.y-.26*board.x);
    vec3 orange = vec3(1.,.31,.055);
    float line = 1.-smoothstep(.2,.45,abs(band-8.2));
    float rim = smoothstep(9.,9.5,band);
    float dots = seam(board.x*4.,.09)*seam(board.y*4.,.09);
    lit = mix(vec3(.045,.083,.111),orange,rim+line)*(1.-.4*dots);
  } else if (mat == 1 || mat == 17) {
    vec2 course = vec2(wallU*3.75,wallV*10.);
    course.x += .5*mod(floor(course.y),2.);
    float joint = max(seam(course.x,.03),seam(course.y,.065));
    float masonry = .95+.13*hash21(floor(course))-.28*joint;
    lit = albedo*masonry*(.39+.52*diffKey+.18*diffFill+.12*roofUp)*groundAO;
    if (mat == 1) {
      // Round-headed factory windows in the brick concourses.
      vec2 bay = vec2(wallU/5.6,wallV/6.);
      vec2 p = fract(bay)-.5;
      float arch = length(vec2(p.x,max(0.,p.y-.09)));
      float pane = (1.-smoothstep(.305,.328,arch))*step(-.32,p.y);
      float iron = max(seam(bay.x*6.,.056),seam(bay.y*6.,.056));
      float room = hash21(floor(bay));
      vec3 glass = mix(vec3(.09,.13,.17),vec3(.97,.69,.36),room*room);
      lit = mix(lit,glass*(1.-.74*iron),pane*sideFactor);
    }
    lit += mix(vec3(0.06, 0.08, 0.12), vec3(0.26, 0.16, 0.07), uColorMix) * baseUplight * 0.35;
  } else if (mat == 2) {
    // MAT_BEAUX_WIN: Beaux-Arts limestone with tall recessed warm-lit windows & rustication
    float course = smoothstep(0.0, 0.08, fract(wallV / 3.4));
    float winU = fract(wallU / 4.2);
    float winV = fract(wallV / 5.4);
    float inWin = step(0.26, winU) * step(winU, 0.74) * step(0.20, winV) * step(winV, 0.78) * sideFactor * step(2.8, wallV);
    float litCell = step(0.42, hash21(vec2(floor(wallU / 4.2), floor(wallV / 5.4))));
    vec3 winGlass = mix(vec3(0.08, 0.11, 0.16), mix(vec3(0.36, 0.40, 0.48), vec3(0.96, 0.80, 0.48), uColorMix) * 0.72, litCell);
    float shade = (0.36 + 0.50 * diffKey + 0.20 * diffFill + 0.16 * roofUp) * groundAO;
    lit = albedo * mix(0.84, 1.0, course) * shade;
    lit = mix(lit, winGlass, inWin * 0.82);
    lit += mix(vec3(0.08, 0.10, 0.14), vec3(0.34, 0.25, 0.12), uColorMix) * baseUplight * 0.34;
  } else if (mat == 3 || mat == 11) {
    bool quartz = mat == 11;
    float storey = quartz ? 212./48. : 270./61.;
    vec2 grid = vec2(wallU/(quartz ? 1.95 : 1.85),wallV/storey);
    vec3 skyRay = reflect(-viewDir,N);
    float above = smoothstep(0.,245.,pos.z);
    // Near-clear glass: a dark room behind a grey dusk, and the sunset
    // where a wall turns to face it.
    vec3 sky = mix(vec3(.045,.055,.07),vec3(.31,.36,.42),above*.42+fresnel*.6);
    sky += vec3(.62,.36,.2)*pow(max(dot(skyRay,vec3(-.82,-.5,-.28)),0.),8.)*(.28+.72*above);
    // Pale sunshades ring every floor; the pyramid is mostly stone.
    float frame = max(seam(grid.x,quartz?.2:.045),seam(grid.y,quartz?.23:.13));
    float far = smoothstep(.28,.92,fwidth(grid.y));
    float room = hash21(floor(grid/vec2(4.,1.)));
    float lights = mix(smoothstep(.70,.74,room)*step(.3,hash21(floor(grid))),.2,far);
    // Ceiling lights: bright under the slab above, falling to the desks.
    float ceiling = mix(.3+.7*smoothstep(.1,.95,fract(grid.y+.5)),.65,far);
    vec3 warm = mix(vec3(.86,.89,.94),mix(vec3(1.,.86,.68),vec3(.92,.95,1.),smoothstep(.55,.96,room)),uColorMix);
    vec3 glass = sky+warm*lights*ceiling*.72;
    vec3 metal = albedo*(.33+.62*diffKey+.16*diffFill+.12*above);
    if (quartz) {
      // The panels are deep enough to shade the glass.
      glass *= 1.-.6*max(seam(grid.x,.25),seam(grid.y-.035,.27));
      metal *= vec3(1.34,1.22,1.07)*(1.-.14*max(seam(grid.x,.024),seam(grid.y,.016)));
    }
    lit = mix(glass,metal,frame)*groundAO;
    lit = mix(lit,metal,roofUp);
  } else if (mat == 48) {
    // Carnelian granite, polished. pos.x runs along one facet of a bay and
    // pos.y holds that facet's width, so every window sits between two
    // piers however the bays turn. The piers run unbroken to the top.
    float storey = 226.7/52.;
    vec2 cell = vec2(pos.x/pos.y*max(1.,round(pos.y/3.6)),pos.z/storey);
    float pier = seam(cell.x,.17);
    float sill = seam(cell.y,.215);
    float stone = max(pier,sill);
    vec3 skyRay = reflect(-viewDir,N);
    float above = smoothstep(0.,220.,pos.z);
    // Low sun rakes the polish; the sky rides along every edge.
    float polish = pow(max(dot(N,halfVec),0.),30.);
    vec2 grit = floor(vec2(pos.x+7.*N.x,pos.z)*5.);
    float fleck = mix(hash21(grit),.5,smoothstep(.05,.2,fwidth(pos.z)));
    vec3 granite = albedo*(.40+.72*diffKey+.26*diffFill+.10*above)*(.93+.14*fleck);
    granite *= 1.-.17*seam(cell.y-.5,.012)-.10*sill*(1.-pier);
    granite += vec3(.46,.36,.30)*polish*.5+vec3(.30,.27,.27)*fresnel*.5;
    // Bronze glass, set back behind the piers and shaded by the lintel.
    vec2 pane = vec2(floor(cell.x)+dot(floor(N.xy*23.),vec2(3.,11.)),floor(cell.y));
    float suite = hash21(vec2(dot(floor(N.xy*2.+.5),vec2(5.,9.))+floor(pane.x*.5),pane.y));
    float warm = smoothstep(.76,.84,suite)*(.55+.45*hash21(pane));
    warm = mix(warm,.15,smoothstep(.28,.9,fwidth(cell.y)));
    vec4 lamp = floorLights[clamp(int(pos.z/max(storeyHeight,1.)),0,63)];
    if (storeyHeight > 0. && lamp.a != 0. && lamp.a < .5) warm *= .2;
    vec3 bronze = mix(vec3(.055,.042,.038),vec3(.30,.235,.20),smoothstep(-.1,.9,skyRay.z+.35*above));
    bronze += vec3(.62,.36,.17)*pow(max(dot(skyRay,normalize(vec3(-.82,-.5,-.2))),0.),9.);
    bronze = mix(bronze,mix(vec3(.78,.81,.86),vec3(1.,.82,.60),uColorMix),warm*.78);
    bronze *= .55+.45*smoothstep(.26,.0,fract(cell.y)-.52);
    bronze *= 1.-.5*seam(cell.x-.5,.018);
    lit = mix(bronze,granite,stone)*mix(.74,1.,smoothstep(0.,30.,pos.z));
    if (storeyHeight > 0.) {
      // A tenant's floor lights its windows; the granite only warms.
      float level = step(pos.z,226.7)*max(lamp.a,0.);
      lit = mix(lit*mix(1.,.8,level),lamp.rgb,level*mix(.96,.34,stone));
    }
  } else if (mat == 27 || mat == 47) {
    // Deck coordinates in metres. The Golden Gate carries six lanes
    // split across two directions. The Bay Bridge upper deck runs westbound only.
    bool golden = mat == 47;
    float y = pos.y/(golden ? 3.1 : 3.7) + (golden ? 3. : 2.5);
    float footprint = length(fwidth(pos.xy));
    float pixel = clamp(footprint,.08,4.);
    float stripe = seam(y,.028)*seam(pos.x/12.,.16);
    lit = vec3(.106,.124,.153)+vec3(.3)*stripe;
    if (golden) lit += vec3(.7,.46,.14)*(1.-smoothstep(.18,.18+pixel,abs(pos.y)));
    // Average the lane stripes and edge rails once they are subpixel.
    // The Bay Bridge is lit from masts along both kerbs.
    vec3 distant = vec3(.88,.32,.14);
    if (!golden) {
      float mast = length(vec2((fract(pos.x/52.)-.5)*52.,abs(pos.y)-8.));
      lit += vec3(1.,.66,.34)*(.12+.8*exp(-mast*.13)+smoothstep(.9,.4,mast));
      distant = vec3(.92,.66,.4);
    }
    lit = mix(lit,distant,smoothstep(3.,15.,footprint));
  } else if (mat == 5) {
    // MAT_STEEL: riveted Art Deco steel panels + crisp metallic specular
    float panel = smoothstep(0.0, 0.07, fract(wallV / 4.2)) * smoothstep(0.0, 0.07, fract(wallU / 4.2));
    float spec = pow(max(dot(N, halfVec), 0.0), 26.0);
    float shade = (0.34 + 0.52 * diffKey + 0.22 * diffFill + 0.16 * roofUp) * groundAO;
    lit = albedo * mix(0.82, 1.0, panel) * shade + vec3(0.38, 0.42, 0.50) * spec * 0.32 + albedo * fresnel * 0.14;
  } else if (mat == 6) {
    // Irregular perforations follow a tree-like pattern across the skin.
    vec2 sheet = roofUp > .5 ? pos.xy : vec2(wallU,wallV);
    vec2 panel = sheet/vec2(3.2,1.6);
    float join = max(seam(panel.x,.018),seam(panel.y,.03));
    float finish = hash21(floor(panel));
    float patina = sin(sheet.x*.41 + 1.8*sin(sheet.y*.59))*sin(sheet.y*.23);
    float hole = hash21(floor(sheet*3.5));
    float detail = 1.-smoothstep(.09,.46,length(fwidth(sheet)));
    float mask = mix(.34+.24*patina,smoothstep(.48,.8,hole+patina*.3),detail)*sideFactor;
    float shade = .39+.52*diffKey+.19*diffFill+.1*roofUp;
    vec3 metal = mix(albedo,vec3(.22,.3,.28),(.24+.2*patina)*uColorMix);
    lit = metal*(.86+.24*finish-.17*join-.34*mask)*shade*groundAO;
    lit += vec3(.52,.29,.12)*pow(max(dot(N,halfVec),0.),14.)*.31*uColorMix;
  } else if (mat == 43) {
    // The courses above the entry alternate flush brick with recessed bands.
    float course = pos.z<15. ? .87 : .45;
    float joint = N.z>.5 ? max(seam(pos.x/1.6,.012),seam(pos.y/.8,.022)) : seam(pos.z/course,.064);
    vec2 bond = vec2(wallU*3.,pos.z*9.);
    bond.x += .5*mod(floor(bond.y),2.);
    float grain = hash21(floor(bond));
    lit = albedo*(.48+.54*diffKey+.26*diffFill+.085*grain-.36*joint);
    lit += vec3(.22,.12,.043)*exp(-.25*abs(pos.z-5.8));
  } else if (mat == 15) {
    float stripe = seam(pos.z/1.08,.25);
    lit = mix(vec3(.15,.16,.18),vec3(.98,.97,.94),stripe)*(.58+.5*diffKey);
    if (N.z > .5) {
      vec2 uv = pos.xy+vec2(9.,25.);
      float sky = .46+.17*cos(uv.x*.64)+.2*fresnel;
      lit = mix(vec3(.21,.34,.42),vec3(.85,.97,1.),sky);
      // Chevron glazing bars meet at the steel spine.
      float bars = seam((uv.y-.52*abs(uv.x))/1.02,.047);
      lit += vec3(.18,.12,.05)*smoothstep(4.,7.2,length(uv));
      lit = mix(lit,vec3(.12,.17,.21),bars*.91);
    } else if (abs(pos.x+9.)<.39 && pos.y<-33. && pos.z>15.) {
      lit = vec3(.12,.16,.22)+.27*seam(pos.z/1.36,.05);
    }
  } else if (mat == 16) {
    // Broad waves carry finer, sharp creases across the FRP panels.
    float wave = pos.z*.62+.89*sin(pos.x*.066+.25*pos.z)+.62*sin(pos.x*.097-.14*pos.z);
    float fold = fract(wave);
    float edge = seam(wave,.044);
    float joint = max(seam(pos.x/2.7,.009),seam(pos.z/3.2,.008));
    float light = .51+.36*diffKey+.26*diffFill+.19*pow(max(0.,dot(N,halfVec)),14.);
    lit = albedo*(light+.24*fold-.29*edge-.15*joint);
    lit += vec3(.24,.15,.063)*exp(-.16*abs(pos.z-9.));
  } else if (mat == 44) {
    float pane = wallU/1.54;
    float room = hash21(vec2(floor(pane/3.),floor(pos.z/4.4)));
    vec3 salon = mix(vec3(.24,.37,.44),vec3(1.,.83,.59),room);
    salon += .2*seam((pos.z+.3)/1.8,.036);
    lit = mix(salon,vec3(.12,.19,.24),seam(pane,.036))+.12*fresnel;
  } else if (mat == 45) {
    vec2 grid = vec2(wallU/3.93,(pos.z-.3)/3.);
    float room = hash21(floor(grid));
    vec2 p = abs(fract(grid)-.5);
    float aa = max(.02, max(fwidth(grid.x), fwidth(grid.y)) * .5);
    float windowMask = (1.-smoothstep(.33-aa,.33+aa,max(p.x,p.y)))*sideFactor;
    vec3 roomLight = mix(vec3(.10,.14,.20),vec3(.96,.83,.66),smoothstep(.69,.84,room));
    float concrete = .41+.41*diffKey+.24*diffFill-.13*seam(grid.y,.024);
    lit = mix(albedo*concrete,roomLight*(1.-.55*seam(grid.x*3.,.049)),windowMask);
  } else if (mat == 14) {
    // Each sash has a local frame along its sill. Soft curtains gather
    // at the jambs and some rooms have a lowered roller shade.
    float u = abs(pos.x);
    float v = (pos.z-2.89)/3.7;
    float row = floor(v);
    float y = fract(v);
    float mood = hash21(vec2(round(vColor.b*100.),row));
    float shade = smoothstep(.87-.4*mood,.9-.4*mood,y);
    float lace = smoothstep(.21,.54,u+.09*cos(6.*y));
    vec3 sky = vec3(.12,.2,.29)+.14*fresnel+.1*y;
    vec3 warm = mix(vec3(.68,.74,.81),vec3(1.,.77,.45),uColorMix);
    vec3 room = mix(sky,warm*(.51+.46*y),smoothstep(.2,.55,mood));
    room = mix(room, warm*(.41+.3*mood), max(shade,lace)*.8);
    room *= .86+.14*smoothstep(.03,.25,y);
    float sash = 1.-smoothstep(.011,.027,abs(y-.37));
    float transom = 1.-smoothstep(.012,.025,abs(y-.6));
    float lead = max(seam(5.*pos.x+11.*y,.066),seam(5.*pos.x-11.*y,.066));
    room *= 1.-step(.6,y)*(.19+.35*lead);
    lit = mix(room,albedo*.83,max(transom,sash));
  } else if (mat == 9) {
    // Painted timber, alternating shingle courses and cedar shakes.
    float course = floor(pos.z*5.);
    float joint = seam(pos.z*5.,.072);
    float tile = seam(wallU*3.+.5*course,.046);
    float grain = hash21(vec2(floor(wallU*3.+.5*course),course));
    float lap = .96-.23*joint;
    if (roofUp>.2) {
      lap -= .23*tile+.24*grain;
    } else if (pos.z>6.18) {
      // Scalloped second-storey shingles. Stagger the seams on each row.
      float x = fract(wallU*2.8+.5*course)-.5;
      float scallop = .42-sqrt(.25-x*x);
      lap = .98-.26*seam(pos.z*5.-scallop,.08)-.11*grain;
    }
    lit = albedo*lap*(.52+.39*diffKey+.19*diffFill)*groundAO;
  } else {
    // MAT_STONE: architectural limestone, travertine, granite, plazas
    float ashlar = smoothstep(0.0, 0.07, fract(wallV / 2.8));
    float joint = smoothstep(0.0, 0.06, fract(wallU / 5.2));
    float stone = mix(1.0, mix(0.84, 1.0, ashlar * joint), sideFactor);
    float shade = (0.34 + 0.52 * diffKey + 0.20 * diffFill + 0.18 * roofUp) * groundAO;
    lit = albedo * stone * shade;
    lit += mix(vec3(0.06, 0.08, 0.12), vec3(0.22, 0.18, 0.12), uColorMix) * baseUplight * 0.28;
  }

  // Subtle architectural height highlight so iconic crowns catch SF dusk light
  float crownLift = smoothstep(35.0, 220.0, pos.z) * 0.12;
  lit += albedo * crownLift;

  // Follow the actual taper of a selected tower. A footprint extrusion
  // would stick out through the sloped facade and run into the spire.
  if (storeyHeight > 0. && (mat == 3 || mat == 11)) {
    float level = pos.z / storeyHeight;
    vec4 lamp = floorLights[clamp(int(level), 0, 63)];
    float trim = seam(level, .08);
    lit = lit * .63 + lamp.rgb * max(lamp.a, 0.) * (.78-.52*trim);
  }

  if (mat != 35 && mat != 31 && mat != 49 && mat != 7 && mat != 4 && mat != 12 && mat != 19 && storeyHeight == 0.) {
    lit *= 1.-vec3(.48,.41,.32)*shade();
  }
  if (uColorMix == 0. && storeyHeight == 0.) {
    float tone = dot(lit, vec3(.21,.72,.07));
    lit = vec3(.055,.08,.11) + vec3(.46,.57,.69)*tone;
  }
  lit += (lit * .2 + albedo * .08) * glow;
  // Subtle San Francisco coastal atmospheric depth haze so distant landmarks
  // sit naturally inside MapLibre's twilight fog instead of popping stark.
  float camDist = length(toEye);
  float aerial = 1. - exp(-max(0., camDist - 650.) * 0.00014);
  aerial *= smoothstep(0.0, 2600.0, camDist) * 0.52;
  vec3 hazeCol = mix(vec3(0.085, 0.10, 0.135), vec3(0.14, 0.12, 0.115),
    pow(max(0., dot(normalize(-toEye.xy + vec2(1e-5)), vec2(-0.78, -0.62))), 3.0) * uColorMix);
  lit = mix(lit, hazeCol, aerial);
  // Gentle ACES filmic shoulder rolloff prevents clipped orange/white highlights.
  vec3 filmic = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  lit = mix(lit, filmic, 0.30);
  outColor = vec4(lit, vColor.a);
}`;

const lineVert = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 colorIn;
layout(location=2) in float lift;
uniform mat4 projection;
out vec4 vColor;
void main() {
  gl_Position = projection * vec4(position.xy, position.z + lift, 1.);
  gl_Position.z -= 0.000048 * gl_Position.w;
  vColor = colorIn;
}`;

const lineFrag = `#version 300 es
precision highp float;
in vec4 vColor;
uniform float uColorMix;
out vec4 outColor;
void main() {
  float luma = dot(vColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 monoCol = vec3(0.40, 0.44, 0.52) * max(luma, 0.35);
  outColor = vec4(mix(monoCol, vColor.rgb, uColorMix), vColor.a);
}`;

export type RGB = [number, number, number];
export type Vec3 = [number, number, number];

export type LocalFrame = {
  lng: number;
  lat: number;
  cos: number;
  sin: number;
  mLng: number;
  mLat: number;
};

// The authored landmarks use small simple outlines without holes. Clip one
// convex ear at a time so these can be drawn before the neighborhood layer
// loads the general polygon tessellator for tiled buildings and courtyards.
function counterClockwise(ring: Point[]) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[(i + 1) % ring.length];
    area += ax * by - bx * ay;
  }
  return area > 0 ? ring : [...ring].reverse();
}

function triangles(ring: Point[]) {
  const indices = ring.map((_, i) => i);
  const result: number[] = [];
  function side(a: number, b: number, c: number) {
    const [x, y] = ring[a];
    return (ring[b][0] - x) * (ring[c][1] - y) -
      (ring[b][1] - y) * (ring[c][0] - x);
  }
  while (indices.length >= 3) {
    const n = indices.length;
    const ear = indices.findIndex((b, i) => {
      const a = indices[(i + n - 1) % n];
      const c = indices[(i + 1) % n];
      if (side(a, b, c) <= 0) return false;
      return !indices.some((p) =>
        p !== a && p !== b && p !== c &&
        side(a, b, p) >= 0 && side(b, c, p) >= 0 && side(c, a, p) >= 0
      );
    });
    if (ear < 0) throw Error("Invalid landmark outline");
    result.push(indices[(ear + n - 1) % n], indices[ear], indices[(ear + 1) % n]);
    indices.splice(ear, 1);
  }
  return result;
}

export class GeoBuilder {
  private used = 0;
  get solid() {
    return this.storage.subarray(0, this.used);
  }
  lines: number[] = [];
  MC: typeof MercatorCoordinate;
  /**
   * Relative-to-center origin. Absolute Mercator coordinates (~0.16, ~0.39)
   * only resolve to ~1 m in float32, which made landmark vertices snap and
   * twitch as the camera moved. Vertices are stored as small offsets from
   * this origin instead, and the origin is folded into the float64
   * projection matrix on the CPU every frame.
   */
  origin: { x: number; y: number };

  constructor(
    MC: typeof MercatorCoordinate,
    private storage: Float32Array | Float64Array = new Float64Array(0),
  ) {
    this.MC = MC;
    const o = MC.fromLngLat(LANDMARK_ORIGIN);
    this.origin = { x: o.x, y: o.y };
  }

  /** Origin-relative Mercator position for a lng/lat/altitude point */
  merc(lng: number, lat: number, z: number): Vec3 {
    const m = this.MC.fromLngLat([lng, lat], z);
    return [m.x - this.origin.x, m.y - this.origin.y, m.z];
  }

  /** Geographic position of local (lx, ly) meters inside a LocalFrame */
  lngLatAt(f: LocalFrame, lx: number, ly: number): [number, number] {
    const e = lx * f.cos - ly * f.sin;
    const n = lx * f.sin + ly * f.cos;
    return [f.lng + e / f.mLng, f.lat + n / f.mLat];
  }

  frame(lng: number, lat: number, geoAngleDeg = 0): LocalFrame {
    const rad = (geoAngleDeg * Math.PI) / 180;
    return {
      lng,
      lat,
      cos: Math.cos(rad),
      sin: Math.sin(rad),
      mLng: 111195 * Math.cos((lat * Math.PI) / 180),
      mLat: 111195,
    };
  }

  /** Convert local (lx, ly, lz) meters in a rotated frame to geographic (east, north, up) + Mercator */
  private toWorld(
    f: LocalFrame,
    lx: number,
    ly: number,
    lz: number,
  ): { mc: Vec3; enu: Vec3; loc: Vec3 } {
    const e = lx * f.cos - ly * f.sin;
    const n = lx * f.sin + ly * f.cos;
    const lng = f.lng + e / f.mLng;
    const lat = f.lat + n / f.mLat;
    return {
      mc: this.merc(lng, lat, lz),
      enu: [e, n, lz],
      loc: [lx, ly, lz],
    };
  }

  private pushTri(
    a: { mc: Vec3; enu: Vec3; loc: Vec3 },
    b: { mc: Vec3; enu: Vec3; loc: Vec3 },
    c: { mc: Vec3; enu: Vec3; loc: Vec3 },
    col: RGB,
    mat: number,
    alpha = 1.0,
    forcedNormal?: Vec3,
  ) {
    let nx: number, ny: number, nz: number;
    if (forcedNormal) {
      [nx, ny, nz] = forcedNormal;
    } else {
      const ux = b.enu[0] - a.enu[0];
      const uy = b.enu[1] - a.enu[1];
      const uz = b.enu[2] - a.enu[2];
      const vx = c.enu[0] - a.enu[0];
      const vy = c.enu[1] - a.enu[1];
      const vz = c.enu[2] - a.enu[2];
      nx = uy * vz - uz * vy;
      ny = uz * vx - ux * vz;
      nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
    }
    // Write directly into the WebGL layout. Keep double precision for
    // the offline polygon and overlap checks, which compare nearby edges.
    const triangleSize = 3 * 14;
    if (this.used + triangleSize > this.storage.length) {
      const size = Math.max(4096, this.storage.length * 1.5);
      const larger = this.storage instanceof Float32Array
        ? new Float32Array(size)
        : new Float64Array(size);
      larger.set(this.storage);
      this.storage = larger;
    }
    const vertices = this.storage;
    let i = this.used;
    for (const p of [a, b, c]) {
      vertices[i++] = p.mc[0];
      vertices[i++] = p.mc[1];
      vertices[i++] = p.mc[2];
      vertices[i++] = nx;
      vertices[i++] = ny;
      vertices[i++] = nz;
      vertices[i++] = col[0];
      vertices[i++] = col[1];
      vertices[i++] = col[2];
      vertices[i++] = alpha;
      vertices[i++] = p.loc[0];
      vertices[i++] = p.loc[1];
      vertices[i++] = p.loc[2];
      vertices[i++] = mat;
    }
    this.used = i;
  }

  private pushQuad(
    a: { mc: Vec3; enu: Vec3; loc: Vec3 },
    b: { mc: Vec3; enu: Vec3; loc: Vec3 },
    c: { mc: Vec3; enu: Vec3; loc: Vec3 },
    d: { mc: Vec3; enu: Vec3; loc: Vec3 },
    col: RGB,
    mat: number,
    alpha = 1.0,
  ) {
    this.pushTri(a, b, c, col, mat, alpha);
    this.pushTri(a, c, d, col, mat, alpha);
  }

  tri(f: LocalFrame, a: Vec3, b: Vec3, c: Vec3, col: RGB, mat: number) {
    this.pushTri(this.toWorld(f, ...a), this.toWorld(f, ...b), this.toWorld(f, ...c), col, mat);
  }
  panel(f: LocalFrame, a: Vec3, b: Vec3, c: Vec3, d: Vec3, col: RGB, mat: number) {
    this.pushQuad(this.toWorld(f, ...a), this.toWorld(f, ...b),
      this.toWorld(f, ...c), this.toWorld(f, ...d), col, mat);
  }

  /** Quad with per-vertex local normals (rotated into ENU) for smooth organic canopies. */
  smoothPanel(
    f: LocalFrame,
    a: Vec3, b: Vec3, c: Vec3, d: Vec3,
    na: Vec3, nb: Vec3, nc: Vec3, nd: Vec3,
    col: RGB, mat: number,
  ) {
    const rot = ([x, y, z]: Vec3): Vec3 => {
      const len = Math.hypot(x, y, z) || 1;
      const ux = x / len, uy = y / len, uz = z / len;
      return [ux * f.cos - uy * f.sin, ux * f.sin + uy * f.cos, uz];
    };
    const [va, vb, vc, vd] = [a, b, c, d].map((p) => this.toWorld(f, ...p));
    const [ra, rb, rc, rd] = [na, nb, nc, nd].map(rot);
    const tris: [typeof va, Vec3][] = [
      [va, ra], [vb, rb], [vc, rc],
      [va, ra], [vc, rc], [vd, rd],
    ];
    const needed = 6 * 14;
    if (this.used + needed > this.storage.length) {
      const size = Math.max(4096, this.storage.length * 1.5);
      const larger = this.storage instanceof Float32Array ? new Float32Array(size) : new Float64Array(size);
      larger.set(this.storage);
      this.storage = larger;
    }
    const vertices = this.storage;
    let i = this.used;
    for (const [p, n] of tris) {
      vertices[i++] = p.mc[0];
      vertices[i++] = p.mc[1];
      vertices[i++] = p.mc[2];
      vertices[i++] = n[0];
      vertices[i++] = n[1];
      vertices[i++] = n[2];
      vertices[i++] = col[0];
      vertices[i++] = col[1];
      vertices[i++] = col[2];
      vertices[i++] = 1.0;
      vertices[i++] = p.loc[0];
      vertices[i++] = p.loc[1];
      vertices[i++] = p.loc[2];
      vertices[i++] = mat;
    }
    this.used = i;
  }

  /** An upright wall that knows its own width, for MAT_CARNELIAN's piers. */
  facet(f: LocalFrame, a: Point, b: Point, z0: number, z1: number, col: RGB, mat: number) {
    const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const vertex = (p: Point, z: number, along: number) => {
      const v = this.toWorld(f, ...p, z);
      v.loc = [along, width, z];
      return v;
    };
    this.pushQuad(vertex(a, z0, 0), vertex(b, z0, width),
      vertex(b, z1, width), vertex(a, z1, 0), col, mat);
  }

  /** A flat roof over a counter-clockwise outline. */
  deck(f: LocalFrame, ring: Point[], z: number, col: RGB, mat: number) {
    const tris = triangles(counterClockwise(ring));
    const pts = counterClockwise(ring);
    for (let i = 0; i < tris.length; i += 3) {
      const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]].map((k) =>
        this.toWorld(f, ...pts[k], z));
      this.pushTri(a, b, c, col, mat, 1, [0, 0, 1]);
    }
  }

  // Use distance along the curve and lateral offset for the lane markings.
  roadway(f: LocalFrame, a: Vec3, b: Vec3, c: Vec3, d: Vec3,
    start: number, end: number, halfWidth: number, golden: boolean) {
    const vertex = (point: Vec3, station: number, offset: number) => {
      const v = this.toWorld(f, ...point);
      v.loc = [station, offset, point[2]];
      return v;
    };
    this.pushQuad(vertex(a, start, -halfWidth), vertex(b, end, -halfWidth),
      vertex(c, end, halfWidth), vertex(d, start, halfWidth), [0.39, 0.42, 0.46],
      golden ? MAT_GOLDEN_DECK : MAT_DECK);
  }

  /** Axis-aligned box inside a LocalFrame (with optional separate roof color/material) */
  box(
    f: LocalFrame,
    cx: number,
    cy: number,
    w: number,
    d: number,
    z0: number,
    z1: number,
    col: RGB,
    mat: number = MAT_STONE,
    roofCol?: RGB,
    roofMat: number = MAT_STONE,
    alpha = 1.0,
  ) {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const y0 = cy - d / 2;
    const y1 = cy + d / 2;
    const b0 = this.toWorld(f, x0, y0, z0);
    const b1 = this.toWorld(f, x1, y0, z0);
    const b2 = this.toWorld(f, x1, y1, z0);
    const b3 = this.toWorld(f, x0, y1, z0);
    const t0 = this.toWorld(f, x0, y0, z1);
    const t1 = this.toWorld(f, x1, y0, z1);
    const t2 = this.toWorld(f, x1, y1, z1);
    const t3 = this.toWorld(f, x0, y1, z1);
    // Outward-facing side quads (CCW when viewed from outside in ENU)
    this.pushQuad(b0, b1, t1, t0, col, mat, alpha);
    this.pushQuad(b1, b2, t2, t1, col, mat, alpha);
    this.pushQuad(b2, b3, t3, t2, col, mat, alpha);
    this.pushQuad(b3, b0, t0, t3, col, mat, alpha);
    // Top face
    this.pushQuad(t0, t1, t2, t3, roofCol ?? col, roofMat, alpha);
  }

  /**
   * A straight slab whose bottom and top rise linearly along local x, from
   * (zLo0, zHi0) at x0 to (zLo1, zHi1) at x1: ramps and approach decks.
   */
  ramp(
    f: LocalFrame,
    x0: number,
    x1: number,
    cy: number,
    d: number,
    z0: [number, number],
    z1: [number, number],
    col: RGB,
    mat: number = MAT_STONE,
    roofCol?: RGB,
  ) {
    const y0 = cy - d / 2;
    const y1 = cy + d / 2;
    const b0 = this.toWorld(f, x0, y0, z0[0]);
    const b1 = this.toWorld(f, x1, y0, z1[0]);
    const b2 = this.toWorld(f, x1, y1, z1[0]);
    const b3 = this.toWorld(f, x0, y1, z0[0]);
    const t0 = this.toWorld(f, x0, y0, z0[1]);
    const t1 = this.toWorld(f, x1, y0, z1[1]);
    const t2 = this.toWorld(f, x1, y1, z1[1]);
    const t3 = this.toWorld(f, x0, y1, z0[1]);
    this.pushQuad(b0, b1, t1, t0, col, mat);
    this.pushQuad(b1, b2, t2, t1, col, mat);
    this.pushQuad(b2, b3, t3, t2, col, mat);
    this.pushQuad(b3, b0, t0, t3, col, mat);
    this.pushQuad(t0, t1, t2, t3, roofCol ?? col, mat);
    this.pushQuad(b1, b0, b3, b2, col, mat);
  }

  /** Tapered / twisted frustum prism (great for Transamerica, de Young Hamon Tower, gables) */
  frustum(
    f: LocalFrame,
    cx: number,
    cy: number,
    w0: number,
    d0: number,
    z0: number,
    w1: number,
    d1: number,
    z1: number,
    col: RGB,
    mat: number = MAT_STONE,
    twistTopDeg = 0,
    roofCol?: RGB,
    shiftTopX = 0,
    shiftTopY = 0,
    twistBaseDeg = 0,
  ) {
    const tr = (twistTopDeg * Math.PI) / 180;
    const tc = Math.cos(tr);
    const ts = Math.sin(tr);
    const br = (twistBaseDeg * Math.PI) / 180;
    const bc = Math.cos(br);
    const bs = Math.sin(br);
    const bot = [
      [-w0 / 2, -d0 / 2],
      [w0 / 2, -d0 / 2],
      [w0 / 2, d0 / 2],
      [-w0 / 2, d0 / 2],
    ].map(([x, y]) => this.toWorld(f, cx + x * bc - y * bs, cy + x * bs + y * bc, z0));
    const top = [
      [-w1 / 2, -d1 / 2],
      [w1 / 2, -d1 / 2],
      [w1 / 2, d1 / 2],
      [-w1 / 2, d1 / 2],
    ].map(([x, y]) => {
      const rx = x * tc - y * ts;
      const ry = x * ts + y * tc;
      return this.toWorld(f, cx + shiftTopX + rx, cy + shiftTopY + ry, z1);
    });
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.pushQuad(bot[i], bot[j], top[j], top[i], col, mat);
    }
    if (w1 > 0.05 && d1 > 0.05) {
      this.pushQuad(top[0], top[1], top[2], top[3], roofCol ?? col, MAT_STONE);
    }
  }

  /** Cylindrical / elliptical drum or column */
  cylinder(
    f: LocalFrame,
    cx: number,
    cy: number,
    rx0: number,
    ry0: number,
    z0: number,
    rx1: number,
    ry1: number,
    z1: number,
    segs: number,
    col: RGB,
    mat: number = MAT_STONE,
    roofCol?: RGB,
    roofMat: number = MAT_STONE,
    alpha = 1.0,
  ) {
    const bPts = [];
    const tPts = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      bPts.push(this.toWorld(f, cx + ca * rx0, cy + sa * ry0, z0));
      tPts.push(this.toWorld(f, cx + ca * rx1, cy + sa * ry1, z1));
    }
    for (let i = 0; i < segs; i++) {
      this.pushQuad(bPts[i], bPts[i + 1], tPts[i + 1], tPts[i], col, mat, alpha);
    }
    if (rx1 > 0.05 && ry1 > 0.05) {
      const centerTop = this.toWorld(f, cx, cy, z1);
      for (let i = 0; i < segs; i++) {
        this.pushTri(centerTop, tPts[i], tPts[i + 1], roofCol ?? col, roofMat, alpha, [0, 0, 1]);
      }
    }
  }

  /** Smooth multi-ring architectural dome (City Hall, Palace of Fine Arts, Cal Academy) */
  dome(
    f: LocalFrame,
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    z0: number,
    h: number,
    rings: number,
    segs: number,
    col: RGB,
    mat: number = MAT_STONE,
    ribCol?: RGB,
    ribMat: number = MAT_EMISSIVE,
  ) {
    for (let r = 0; r < rings; r++) {
      const p0 = (r / rings) * (Math.PI / 2);
      const p1 = ((r + 1) / rings) * (Math.PI / 2);
      const cr0 = Math.cos(p0);
      const cr1 = Math.cos(p1);
      const zr0 = z0 + Math.sin(p0) * h;
      const zr1 = z0 + Math.sin(p1) * h;
      for (let i = 0; i < segs; i++) {
        // Pair each thin metal rib with a broad panel between ribs.
        const angle = (index: number) =>
          ((index - (ribCol && index % 2 ? 0.83 : 0)) / segs) * Math.PI * 2;
        const a0 = angle(i);
        const a1 = angle(i + 1);
        const q0 = this.toWorld(f, cx + Math.cos(a0) * rx * cr0, cy + Math.sin(a0) * ry * cr0, zr0);
        const q1 = this.toWorld(f, cx + Math.cos(a1) * rx * cr0, cy + Math.sin(a1) * ry * cr0, zr0);
        const q2 = this.toWorld(f, cx + Math.cos(a1) * rx * cr1, cy + Math.sin(a1) * ry * cr1, zr1);
        const q3 = this.toWorld(f, cx + Math.cos(a0) * rx * cr1, cy + Math.sin(a0) * ry * cr1, zr1);
        const isRib = ribCol && i % 2 === 0;
        this.pushQuad(q0, q1, q2, q3, isRib ? ribCol : col, isRib ? ribMat : mat);
      }
    }
  }

  /** Curved thick ring/arc extrusion (Oracle Park horseshoe grandstand, Palace of Fine Arts colonnade) */
  arcBand(
    f: LocalFrame,
    cx: number,
    cy: number,
    rIn: number,
    rOut: number,
    aStartRad: number,
    aEndRad: number,
    z0: number,
    z1: number,
    segs: number,
    col: RGB,
    mat: number = MAT_BRICK,
    topCol?: RGB,
    topMat: number = MAT_STONE,
    innerCol?: RGB,
    innerMat?: number,
    rScaleX = 1.0,
    rScaleY = 1.0,
  ) {
    for (let i = 0; i < segs; i++) {
      const a0 = aStartRad + (i / segs) * (aEndRad - aStartRad);
      const a1 = aStartRad + ((i + 1) / segs) * (aEndRad - aStartRad);
      const c0 = Math.cos(a0) * rScaleX;
      const s0 = Math.sin(a0) * rScaleY;
      const c1 = Math.cos(a1) * rScaleX;
      const s1 = Math.sin(a1) * rScaleY;

      const bo0 = this.toWorld(f, cx + c0 * rOut, cy + s0 * rOut, z0);
      const bo1 = this.toWorld(f, cx + c1 * rOut, cy + s1 * rOut, z0);
      const to0 = this.toWorld(f, cx + c0 * rOut, cy + s0 * rOut, z1);
      const to1 = this.toWorld(f, cx + c1 * rOut, cy + s1 * rOut, z1);

      const bi0 = this.toWorld(f, cx + c0 * rIn, cy + s0 * rIn, z0);
      const bi1 = this.toWorld(f, cx + c1 * rIn, cy + s1 * rIn, z0);
      const ti0 = this.toWorld(f, cx + c0 * rIn, cy + s0 * rIn, z1);
      const ti1 = this.toWorld(f, cx + c1 * rIn, cy + s1 * rIn, z1);

      // Outer wall
      this.pushQuad(bo0, bo1, to1, to0, col, mat);
      // Inner bowl wall
      this.pushQuad(bi1, bi0, ti0, ti1, innerCol ?? col, innerMat ?? mat);
      // Top cap
      this.pushQuad(ti0, to0, to1, ti1, topCol ?? col, topMat);

      // End caps — skipped on a closed ring, where both caps coincide and z-fight
      const closed = Math.abs(aEndRad - aStartRad) >= Math.PI * 2 - 1e-6;
      if (!closed && i === 0) this.pushQuad(bi0, bo0, to0, ti0, col, mat);
      if (!closed && i === segs - 1) this.pushQuad(bo1, bi1, ti1, to1, col, mat);
    }
  }

  /** Flat polygon slab (playing fields, plazas, reflecting lagoons, diamond) */
  flatPoly(
    f: LocalFrame,
    pts: [number, number][],
    z: number,
    col: RGB,
    mat: number = MAT_STONE,
    alpha = 1.0,
  ) {
    // A fan from the centre crosses the banks of concave lagoons.
    const ring = counterClockwise(pts);
    const vertices = ring.map(([x, y]) => this.toWorld(f, x, y, z));
    const indices = triangles(ring);
    for (let i = 0; i < indices.length; i += 3) {
      this.pushTri(vertices[indices[i]], vertices[indices[i + 1]],
        vertices[indices[i + 2]], col, mat, alpha, [0, 0, 1]);
    }
  }

  /** Pitched gable roof (Painted Ladies, Ferry Building skylight ridge) */
  gableRoof(
    f: LocalFrame,
    cx: number,
    cy: number,
    w: number,
    d: number,
    z0: number,
    ridgeH: number,
    roofCol: RGB,
    gableWallCol: RGB,
    wallMat: number = MAT_STONE,
    ridgeAlongX = true,
    roofMat = MAT_STONE,
  ) {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const y0 = cy - d / 2;
    const y1 = cy + d / 2;
    const z1 = z0 + ridgeH;
    const p00 = this.toWorld(f, x0, y0, z0);
    const p10 = this.toWorld(f, x1, y0, z0);
    const p11 = this.toWorld(f, x1, y1, z0);
    const p01 = this.toWorld(f, x0, y1, z0);

    if (ridgeAlongX) {
      const r0 = this.toWorld(f, x0, cy, z1);
      const r1 = this.toWorld(f, x1, cy, z1);
      this.pushQuad(p00, p10, r1, r0, roofCol, roofMat);
      this.pushQuad(p11, p01, r0, r1, roofCol, roofMat);
      this.pushTri(p01, p00, r0, gableWallCol, wallMat);
      this.pushTri(p10, p11, r1, gableWallCol, wallMat);
    } else {
      const r0 = this.toWorld(f, cx, y0, z1);
      const r1 = this.toWorld(f, cx, y1, z1);
      this.pushQuad(p00, r0, r1, p01, roofCol, roofMat);
      this.pushQuad(p10, p11, r1, r0, roofCol, roofMat);
      this.pushTri(p00, p10, r0, gableWallCol, wallMat);
      this.pushTri(p11, p01, r1, gableWallCol, wallMat);
    }
  }

  /** Thick 3D beam / strut / cable segment between two geographic lng/lat/z points */
  strutLngLat(
    p0: [number, number, number],
    p1: [number, number, number],
    radiusM: number,
    col: RGB,
    mat: number = MAT_STEEL,
  ) {
    const lat = (p0[1] + p1[1]) / 2;
    const mLng = 111195 * Math.cos((lat * Math.PI) / 180);
    const mLat = 111195;
    const dx = (p1[0] - p0[0]) * mLng;
    const dy = (p1[1] - p0[1]) * mLat;
    const dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const uz = dz / len;
    // Perpendicular basis
    let px = -uy;
    let py = ux;
    let pz = 0;
    const plen = Math.hypot(px, py);
    if (plen < 0.01) {
      px = 1;
      py = 0;
      pz = 0;
    } else {
      px /= plen;
      py /= plen;
    }
    const qx = uy * pz - uz * py;
    const qy = uz * px - ux * pz;
    const qz = ux * py - uy * px;

    const ring = (base: [number, number, number]) => {
      const offs: [number, number][] = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ];
      return offs.map(([a, b]) => {
        const ox = (px * a + qx * b) * radiusM;
        const oy = (py * a + qy * b) * radiusM;
        const oz = (pz * a + qz * b) * radiusM;
        const lng = base[0] + ox / mLng;
        const lt = base[1] + oy / mLat;
        const z = base[2] + oz;
        return {
          mc: this.merc(lng, lt, z),
          enu: [
            (lng - p0[0]) * mLng,
            (lt - p0[1]) * mLat,
            z,
          ] as Vec3,
          loc: [
            (lng - p0[0]) * mLng,
            (lt - p0[1]) * mLat,
            z,
          ] as Vec3,
        };
      });
    };

    const r0 = ring(p0);
    const r1 = ring(p1);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.pushQuad(r0[i], r0[j], r1[j], r1[i], col, mat);
    }
  }

  /**
   * Rounded-rectangle tower lofted through levels: each level sets the half
   * width, half depth and corner radius at a height, so tapers, swelling
   * corners and chamfered crowns come out as one smooth skin.
   */
  loft(
    f: LocalFrame,
    cx: number,
    cy: number,
    levels: { z: number; hw: number; hd: number; r: number }[],
    col: RGB,
    mat: number,
    alpha = 1.0,
    capCol?: RGB,
  ) {
    const SEG = 6;
    const ring = (l: (typeof levels)[number]) => {
      const r = Math.min(l.r, l.hw, l.hd);
      const corners: [number, number, number][] = [
        [l.hw - r, l.hd - r, 0],
        [-(l.hw - r), l.hd - r, Math.PI / 2],
        [-(l.hw - r), -(l.hd - r), Math.PI],
        [l.hw - r, -(l.hd - r), (3 * Math.PI) / 2],
      ];
      const pts: { mc: Vec3; enu: Vec3; loc: Vec3 }[] = [];
      for (const [x, y, a0] of corners)
        for (let i = 0; i <= SEG; i++) {
          const a = a0 + (i / SEG) * (Math.PI / 2);
          pts.push(
            this.toWorld(f, cx + x + Math.cos(a) * r, cy + y + Math.sin(a) * r, l.z),
          );
        }
      return pts;
    };
    const rings = levels.map(ring);
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1],
        b = rings[k];
      for (let i = 0; i < a.length; i++) {
        const j = (i + 1) % a.length;
        this.pushQuad(a[i], a[j], b[j], b[i], col, mat, alpha);
      }
    }
    const top = rings[rings.length - 1];
    const last = levels[levels.length - 1];
    if (last.hw > 0.05 && last.hd > 0.05) {
      const c = this.toWorld(f, cx, cy, last.z);
      for (let i = 0; i < top.length; i++)
        this.pushTri(c, top[i], top[(i + 1) % top.length], capCol ?? col, MAT_STONE, alpha, [0, 0, 1]);
    }
  }

  prism(
    f: LocalFrame,
    ring: Point[],
    z0: number,
    z1: number,
    wallCol: RGB,
    wallMat: number,
    roofCol: RGB,
    roofMat: number,
  ) {
    const at = ([x, y]: Point, z: number) => this.toWorld(f, x, y, z);
    // Walls face outward when the ring runs counter-clockwise.
    const pts = counterClockwise(ring);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length];
      this.pushQuad(
        at(a, z0),
        at(b, z0),
        at(b, z1),
        at(a, z1),
        wallCol,
        wallMat,
      );
    }
    const tris = triangles(pts);
    for (let i = 0; i < tris.length; i += 3) {
      const [a, b, c] = [tris[i], tris[i + 1], tris[i + 2]].map((k) =>
        at(pts[k], z1),
      );
      this.pushTri(a, b, c, roofCol, roofMat, 1, [0, 0, 1]);
    }
  }

  /** Thin GL_LINES segment (for fine suspender cables) */
  lineLngLat(
    p0: [number, number, number],
    p1: [number, number, number],
    col: RGB,
    alpha = 0.85,
  ) {
    const a = this.merc(p0[0], p0[1], p0[2]);
    const b = this.merc(p1[0], p1[1], p1[2]);
    this.lines.push(
      a[0],
      a[1],
      a[2],
      col[0],
      col[1],
      col[2],
      alpha,
      b[0],
      b[1],
      b[2],
      col[0],
      col[1],
      col[2],
      alpha,
    );
  }
}

// =========================================================================
// 5. GOLDEN GATE BRIDGE — Exact US-101 Alignment, Twin Stepped Art Deco Towers
// =========================================================================
/**
 * A perfectly straight bridge axis between two surveyed points. Local x runs
 * along the deck (0 at `a`, metres), local y is lateral (+ = left of travel).
 * Everything placed through it stays collinear by construction.
 */
export function bridgeAxis(g: GeoBuilder, a: Point, b: Point) {
  const mLng = 111195 * Math.cos((a[1] * Math.PI) / 180);
  const dE = (b[0] - a[0]) * mLng;
  const dN = (b[1] - a[1]) * 111195;
  const length = Math.hypot(dE, dN);
  const geoDeg = (Math.atan2(dN, dE) * 180) / Math.PI;
  const f = g.frame(a[0], a[1], geoDeg);
  const at = (x: number, y: number, z: number): [number, number, number] => {
    const [lng, lat] = g.lngLatAt(f, x, y);
    return [lng, lat, z];
  };
  /** A parabolic cable and its ropes; a line along it keeps it whole from afar. */
  const cable = (a: Vec3, b: Vec3, sag: number, deck: number, col: RGB) => {
    let last = at(...a);
    for (let i = 1; i < 25; i++) {
      const t = i / 24;
      const [x, y, z] = a.map((v, k) => v + (b[k] - v) * t);
      const p = at(x, y, z - 4 * t * (1 - t) * sag);
      g.strutLngLat(last, p, .7, col, MAT_STEEL);
      g.lineLngLat(last, p, col, .8);
      g.lineLngLat(p, at(x, y, deck), col, .4);
      last = p;
    }
  };
  return { f, length, geoDeg, at, cable };
}

// Golden Gate tower centres (midpoint of each pair of legs, OSM ways
// 1329549315/1329761881 and 1330832665/1330832670). The axis these define
// matches the basemap's US-101 carriageways to within ~2 m.
export const GG_SOUTH_TOWER: Point = [-122.4778915, 37.8140235];
export const GG_NORTH_TOWER: Point = [-122.479234, 37.8255];

// Bay Bridge West Span suspension towers (OSM ways 432712476–432712479).
// W2→W6 are collinear to < 2 m, and the line matches the basemap's I-80 deck.
const BAY_W2: Point = [-122.385856, 37.790764];
const BAY_W6: Point = [-122.369929, 37.805635];
// The centreline between the east span's two decks, from the basemap's
// eastbound and westbound carriageways.
const BAY_SAS_DIR_FROM: Point = [-122.3604385, 37.8141595];
const BAY_SAS_DIR_TO: Point = [-122.3548115, 37.8173765];

export const BAY_STEEL: RGB = [.7, .74, .79];
const sasWhite: RGB = [.92, .94, .97];
/** Stations of the West Span's towers and anchorages, in metres past W2. */
export const BAY = { main: 704, side: 353, deck: 62, top: 160 };
/** The East Span: its tower, west pier and east anchorage along the axis. */
export const SAS = { tower: 209.6, west: 30, east: 606, deck: 48, top: 157.5 };

/** Both roads of the bridge, shared by the skyline and the full model. */
export function bayRoads(g: GeoBuilder) {
  const west = bridgeAxis(g, BAY_W2, BAY_W6);
  // OpenFreeMap z14 I-80 centre lines projected onto the W2–W6 axis.
  // Bed the western end into the 3DEP surface at Rincon Hill.
  const end = west.length + BAY.side + 30;
  viaduct(g, west.f, [
    [-842, 30, 27], [-789, 17, 33], [-727, 4, 38], [-666, -2, 43],
    [-580, -3, 50], [-440, 0, 60], [-BAY.side - 12, 0, BAY.deck],
  ], 10, BAY_STEEL, 65);
  viaduct(g, west.f, [
    [end, 0, BAY.deck], [end + 45, 0, 60], [2650, -3, 59], [2700, -3, 59],
  ], 10, BAY_STEEL, 66);

  // Two straight decks run either side of the white tower. The two levels
  // leave the east portal stacked, fan apart around it and descend parallel
  // to one another to Oakland. Stations are metres from the SAS west end,
  // sampled from the two OpenMapTiles motorway ways. Keep the bore itself
  // under the hill.
  const east = bridgeAxis(g, BAY_SAS_DIR_FROM, BAY_SAS_DIR_TO);
  const span: Vec3[][] = [20.4, -20.4].map((y) => [[0, y, SAS.deck], [east.length, y, SAS.deck]]);
  const lanes: Vec3[][] = [[
    [-637, -135, 59], [-591, -123, 59], [-512, -103, 59], [-402, -73, 58],
    [-240, -20, 54], [-143, 4, 51], [-85, 14, 49], [-31, 19, 48.3], ...span[0],
    [668, 18.5, 47.6], [740, 11.5, 47], [812, -0.5, 46],
    [883, -17, 45], [952, -39, 43.8], [1020, -64.5, 42.4],
    [1086, -94, 41], [2434, -736, 11], [2538, -787, 8.7],
    [2640, -842, 6.5], [2742, -898, 5], [2870, -972, 2],
  ], [
    [-456, -93, 49], [-424, -85, 52], [-317, -57, 51],
    [-213, -37, 49], [-114, -26, 48.4], [-71, -23, 48.2], ...span[1],
    [640, -22, 47.8], [698, -26, 47.4], [771, -36, 46.5],
    [828, -47, 45.5], [884, -61.5, 44.5], [925, -74, 43.7],
    [967, -88.5, 42.8], [1007, -105, 42], [1045, -122, 41],
    [2368, -750, 11], [2473, -801, 8.7], [2604, -868, 6.5],
    [2729, -937, 5], [2850, -1006, 2],
  ]];
  for (const lane of lanes) viaduct(g, east.f, lane, 12, sasWhite, 160, false, [0, east.length]);
  return { west, east, lanes };
}

// The silhouette, until bayBridge.ts brings the steel.
function bayOutline(g: GeoBuilder) {
  const { west, east } = bayRoads(g);
  const { f, length } = west;
  const { main, side, deck, top } = BAY;
  g.box(f, length / 2, 0, length + 2 * side + 20, 19, deck - 9, deck, BAY_STEEL, MAT_STEEL, BAY_STEEL, MAT_DECK);
  for (const x of [0, main, length - main, length])
    for (const y of [-11.5, 11.5]) g.box(f, x, y, 7, 5, 0, top, BAY_STEEL, MAT_STEEL);
  g.box(f, length / 2, 0, 40, 30, 0, deck + 5, BAY_STEEL);
  // Shore, tower, tower, the anchorage in the middle, and the same again.
  const stops = [-side, 0, main, length / 2, length - main, length, length + side];
  const high = (i: number) => (i % 3 ? top : deck + 6);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++)
      west.cable([stops[i], s * 10, high(i)], [stops[i + 1], s * 10, high(i + 1)], i % 3 === 1 ? 91 : 14, deck, BAY_STEEL);
    for (const x of [SAS.west, SAS.east])
      east.cable([SAS.tower, s, SAS.top], [x, s * 35, SAS.deck], x > 99 ? 22 : 12, SAS.deck, sasWhite);
  }
  g.frustum(east.f, SAS.tower, 0, 10, 13, 3, 8, 9, 160, sasWhite, MAT_STEEL);
}

// =========================================================================
// 7. TRANSAMERICA PYRAMID — Exact 54m × 54m FiDi Grid (+9.3°), 260m Tall
// =========================================================================
function buildTransamericaPyramid(g: GeoBuilder) {
  const f = g.frame(-122.40278, 37.79518, 9.3);
  const quartz: RGB = [0.93, 0.91, 0.87];
  const quartzGlass: RGB = [0.93, 0.91, 0.87];
  const wingCol: RGB = [0.88, 0.86, 0.82];
  const aluminum: RGB = [0.9, 0.9, 0.9];

  // Recessed lobby with V-shaped perimeter columns under the cantilever.
  g.box(f, 0, 0, 56, 56, 0.2, 2, [0.16, 0.18, 0.22], MAT_STONE);
  g.box(f, 0, 0, 34, 34, 2, 22, quartzGlass, MAT_GLASS_MOD);
  for (const side of [-1, 1]) {
    for (let x = -18; x <= 18; x += 12) {
      for (const dx of [-6, 6]) {
        const beam = (a: Point, b: Point) =>
          g.strutLngLat([...g.lngLatAt(f, ...a), 2], [...g.lngLatAt(f, ...b), 22], 1.15, quartz, MAT_STONE);
        beam([x, side*21], [x+dx, side*24]);
        beam([side*21, x], [side*24, x+dx]);
      }
    }
    // The lift wing (east) and the stair wing (west) leave the taper at the
    // 29th floor and stand upright beside the top one (OpenStreetMap: 27 m
    // across both and 6.5 m deep, to 210 m under a 5 m sloping cap).
    g.box(f, side*9.6, 0, 7.9, 6.5, 100, 206.8, wingCol);
    const slope: [number, number][] = [[207, 210], [207, 214]];
    if (side > 0) slope.reverse();
    g.ramp(f, side*9.6-3.95, side*9.6+3.95, 0, 6.5, slope[0], slope[1], aluminum, MAT_STEEL);
  }
  g.frustum(f, 0, 0, 48, 48, 22, 12, 12, 212, quartzGlass, MAT_QUARTZ, 0, quartz);
  g.frustum(f, 0, 0, 12, 12, 212, 1.1, 1.1, 258, aluminum, MAT_SPIRE);
  g.box(f, 0, 0, 1.24, 1.24, 258, 258.6, wingCol, MAT_STEEL);
  g.frustum(f, 0, 0, 1, 1, 258.6, .5, .5, 260, [1,.94,.78], MAT_EMISSIVE);
}

// =========================================================================
// SALESFORCE TOWER — 326 m, 61 floors. A rounded square in plan (about 52 m
// across at the street) that tapers and softens its corners as it rises; the
// glass stops at the top floor (~270 m) and an open aluminium lattice crown
// carries the silhouette to 326 m, lit by the LED artwork at night.
// =========================================================================
function buildSalesforceTower(g: GeoBuilder) {
  const lng = -122.39691,
    lat = 37.78978;
  const f = g.frame(lng, lat, 40);
  const ox = -1.1,
    oy = 1.0;
  const glass: RGB = [0.88, 0.89, 0.9];
  const fin: RGB = [0.95, 0.94, 0.92];
  const lattice: RGB = [0.86, 0.89, 0.93];
  const H = 270;
  const levels: { z: number; hw: number; hd: number; r: number }[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const hw = 26 - 4.2 * Math.pow(t, 1.7);
    levels.push({ z: 0.3 + t * (H - 0.3), hw, hd: hw, r: 5 + 9 * Math.pow(t, 1.8) });
  }
  // Recessed double-height glazed lobby with a cantilevered canopy.
  const lobby = [
    { z: .15, hw: 23, hd: 23, r: 5 },
    { z: 8.65, hw: 23, hd: 23, r: 5 },
  ];
  g.loft(f, ox, oy, lobby, glass, MAT_GLASS_MOD);
  levels[0].z = 8.9;
  g.loft(f, ox, oy, [
    { z: 8.6, hw: 27, hd: 27, r: 6 },
    { z: 8.9, hw: 27, hd: 27, r: 6 },
  ], fin, MAT_STEEL);
  g.loft(f, ox, oy, levels, glass, MAT_GLASS_MOD);
  const crown: typeof levels = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    const hw = 21.8 - 3.6 * Math.pow(t, 1.4);
    crown.push({ z: H + t * 56, hw, hd: hw, r: 14 + 3.5 * t });
  }
  // Fold the lattice inward at the rim, revealing the recessed plant.
  crown.push({ z: 326, hw: 17.65, hd: 17.65, r: 16.95 });
  crown.push({ z: 315, hw: 17.65, hd: 17.65, r: 16.95 });
  g.loft(f, ox, oy, crown, lattice, MAT_CROWN, 1, [.19,.23,.28]);
  g.box(f, ox, oy, 16, 14, 315, 318.2, [.28,.33,.4], MAT_STEEL);
  for (const side of [-1,1]) {
    for (const y of [-3.2,3.2]) {
      g.cylinder(f, ox+side*3.4, oy+y, 2.6,2.6,318.2, 2.3,2.3,319.7,
        16, fin, MAT_STEEL, [.14,.18,.21]);
    }
  }
}

// =========================================================================
// 181 FREMONT: 245 m. A single mega-brace crosses each face between nodes
// near the ground and at levels 20 and 37 (structuremag.org/article/181-fremont)
// and the glass folds along it. Outline from OpenStreetMap. How far the
// corners draw in and the slope of the crown are guesses. This is the view
// from across town; fremont181.ts builds it up close.
// =========================================================================
// Corner, whether braces meet it at the even or the odd levels, and the way
// it draws in where they do not. The third is the inner corner.
const FREMONT_CORNERS = [
  [-22, -15.8, 0, 1, 1], [4.6, -15.8, 1, 0, 1], [4.6, -5.3, 2, 0, 0],
  [18.5, -5.3, 1, -1, 0], [18.5, 19.8, 0, -1, -1], [-22, 19.8, 1, 1, -1],
];
const FREMONT_CROWN = [214, 221, 217.5, 221, 214, 227];
/** The six corners at the levels where the walls fold, by height and scale. */
export const FREMONT_LEVELS = [
  [6.5, 1, 0], [75, .965, 1], [144.5, .9, 0], [149, .895, 0], [157, .885, 0], [0, .8, 1],
].map(([z, k, odd]) => FREMONT_CORNERS.map(([x, y, side, dx, dy], i): Vec3 => {
  const pull = side === odd ? 0 : 1.7;
  return [-1.75 + (x + 1.75) * k + dx * pull, 2 + (y - 2) * k + dy * pull, z || FREMONT_CROWN[i]];
}));

export function fremontShell(g: GeoBuilder, glass: RGB, brace: (a: Vec3, b: Vec3, face: number) => void) {
  const f = g.frame(-122.395279, 37.789764, 45);
  for (const tier of [0, 1, 2, 4]) {
    const lo = FREMONT_LEVELS[tier], hi = FREMONT_LEVELS[tier + 1];
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      const ring = [lo[i], lo[j], hi[j], hi[i]];
      // The diagonal the brace takes, from node to node.
      const k = (tier === 1) === (i % 4 > 0) ? 0 : 1;
      const [a, b, c, d] = [0, 1, 2, 3].map((n) => ring[(n + k) % 4]);
      g.panel(f, a, b, c, c, glass, MAT_GLASS_MOD);
      g.panel(f, a, c, d, d, glass, MAT_GLASS_MOD);
      if (tier !== 2 && i !== 1 && i !== 2) brace(a, c, i);
    }
  }
  return f;
}

function buildFremont181(g: GeoBuilder) {
  const steel: RGB = [.72, .75, .78];
  const at = g.frame(-122.395279, 37.789764, 45);
  const world = ([x, y, z]: Vec3): Vec3 => [...g.lngLatAt(at, x, y), z];
  const f = fremontShell(g, [.55, .62, .69], (a, b) => g.strutLngLat(world(a), world(b), a[2] + b[2] > 300 ? .5 : .9, steel));
  g.box(f, -7, 2, 24, 28, 0, 6.3, [.2, .23, .28], MAT_GLASS_MOD);
  g.prism(f, FREMONT_LEVELS[3].map(([x, y]): Point => [x * .85, y * .85]), 149, 157, [.2, .23, .28], MAT_GLASS_MOD, steel, MAT_STONE);
  g.flatPoly(f, FREMONT_LEVELS[4].map(([x, y]): Point => [x * .88, y * .88]), 213.4, [.24, .26, .29], MAT_STONE);
  g.cylinder(f, -17, 15, .7, .7, 214, .12, .12, 244.4, 6, steel, MAT_STEEL);
}

// =========================================================================
// The four rooftop marks sit inside the chamfered corners on a square
// equipment deck. Share its exact shape with the sign placement pipeline.
export function missionDeck(g: GeoBuilder) {
  const f = g.frame(-122.398118, 37.7888757, -45);
  const ring: Point[] = [[-14, -14], [12, -14], [12, 12], [-14, 12]];
  return { f, ring, height: 113.4 };
}

// 535 Mission. HOK's glass corners narrow to a point a few storeys
// above the recessed two-storey lobby, then flare out again at the crown.
function buildMission535(g: GeoBuilder) {
  const { f, ring, height } = missionDeck(g);
  const glass: RGB = [.56, .65, .72];
  const aluminum: RGB = [.82, .86, .91];
  const slate: RGB = [.28, .33, .41];
  const lamp: RGB = [1, .82, .53];
  const outline = (cut: number): Point[] => [
    [-23 + cut, -16], [21 - cut, -16],
    [21, -16 + cut], [21, 14 - cut],
    [21 - cut, 14], [-23 + cut, 14],
    [-23, 14 - cut], [-23, -16 + cut],
  ];
  // Keep corresponding edges parallel so each pane is a single plane.
  const sections = [
    { z: 8.4, ring: outline(6.4) },
    { z: 33.6, ring: outline(.36) },
    { z: height, ring: outline(7.4) },
  ];
  const fin = ([x, y]: Point, z: number): Vec3 =>
    [x + .32 * Math.sign(x), y + .32 * Math.sign(y), z];
  for (let level = 1; level < sections.length; level++) {
    const lo = sections[level - 1], hi = sections[level];
    for (let i = 0; i < lo.ring.length; i++) {
      const j = (i + 1) % lo.ring.length;
      g.panel(f,
        [...lo.ring[i], lo.z], [...lo.ring[j], lo.z],
        [...hi.ring[j], hi.z], [...hi.ring[i], hi.z], glass, MAT_GLASS_MOD,
      );
      g.panel(
        f, [...lo.ring[i], lo.z], fin(lo.ring[i], lo.z),
        fin(hi.ring[i], hi.z), [...hi.ring[i], hi.z], aluminum, MAT_STEEL,
      );
    }
  }
  const roof = sections[2].ring;
  for (let i = 0; i < roof.length; i += 2) {
    const a = roof[i], b = roof[i + 1], c = roof[(i + 2) % roof.length];
    g.panel(f, [-1, -1, height], [...a, height], [...b, height], [...c, height], slate, MAT_STONE);
    // The two long faces project past the diagonal panes at the parapet.
    if (i % 4 === 0) {
      const flare = i === 0 ? 3 : -3;
      g.panel(f, [...a, height], [...b, height],
        [b[0] + flare, b[1], 115.21], [a[0] - flare, a[1], 115.21], glass, MAT_GLASS_MOD);
    }
  }
  g.prism(f, ring, height - .1, height + 1.1, aluminum, MAT_STEEL, slate, MAT_STONE);
  g.box(f, -1, -3, 37, 20, 0, 8.02, glass, MAT_GLASS_MOD);
  g.prism(f, sections[0].ring, 8.02, 8.4, aluminum, MAT_STEEL, slate, MAT_STONE);
  for (const x of [-17, -9, -1, 7, 15]) {
    g.box(f, x, 12.5, .8, .8, 0, 8.02, aluminum, MAT_STEEL);
    g.box(f, x, 9.2, 1.4, .24, 7.86, 8.02, lamp, MAT_EMISSIVE);
  }
  g.box(f, -1, 7.5, 36, .26, 7.8, 8.02, lamp, MAT_EMISSIVE);
}

// 555 CALIFORNIA — 237 m, 52 floors. The Bank of America tower: carnelian
// granite folded into bay windows on every side, so its walls ripple with
// light, and a top that breaks away in steps like a cliff. Outline and
// heights from OpenStreetMap, squared up to the 6.15 m bay it is built on.
// =========================================================================
/** The outline of a tier, mirrored from its north-east quarter. */
function carnelianTier(quarter: Point[]): Point[] {
  const flip = (sx: number, sy: number) =>
    quarter.map(([x, y]): Point => [x * sx, y * sy]);
  // A point on an axis of symmetry belongs to both of the halves it joins.
  const ring = [...flip(1, 1), ...flip(-1, 1).reverse(), ...flip(-1, -1), ...flip(1, -1).reverse()];
  return ring.filter((p, i) => {
    const q = ring[(i + 1) % ring.length];
    return Math.hypot(p[0] - q[0], p[1] - q[1]) > .01;
  });
}
export const CARNELIAN_SHAFT = carnelianTier([
  [35.3, 0], [37.1, 3.1], [35.3, 6.2], [37.1, 9.3], [35.3, 12.4], [36.7, 15.6],
  [34.1, 19.4], [30.75, 21.6], [27.7, 20], [24.6, 21.6], [21.5, 20], [18.45, 21.6],
  [15.4, 20], [12.3, 21.6], [9.2, 20], [6.15, 21.6], [3.1, 20], [0, 21.6],
]);
export const CARNELIAN_SHOULDER = carnelianTier([
  [32.6, 0], [30.75, 3.1], [32.6, 6.2], [36.7, 15.6], [34.1, 19.4], [30.75, 21.6],
  [21.5, 14.6], [18.45, 16.6], [15.4, 14.6], [12.3, 16.6], [9.2, 14.6],
  [6.15, 16.6], [3.1, 14.6], [0, 16.6],
]);
export const CARNELIAN_TOP = carnelianTier([
  [25.9, 0], [24.1, 3], [25.6, 6.3], [21.5, 10.7], [18.45, 9.1], [15.4, 10.7],
  [12.3, 9.1], [9.2, 10.7], [6.15, 9.1], [3.1, 10.7], [0, 9.1],
]);
/** The roof the tenants' marks sit on. Shared with the sign placement. */
export function carnelianDeck(g: GeoBuilder) {
  return { f: g.frame(-122.403779, 37.792112, 9), ring: CARNELIAN_TOP, height: 237.7 };
}

function build555California(g: GeoBuilder) {
  const { f, height } = carnelianDeck(g);
  const granite: RGB = [.40, .262, .232];
  const roof: RGB = [.25, .2, .19];
  const lamp: RGB = [1, .78, .5];
  const tier = (ring: Point[], z0: number, z1: number) => {
    ring.forEach((a, i) => g.facet(f, a, ring[(i + 1) % ring.length], z0, z1, granite, MAT_CARNELIAN));
    g.deck(f, ring, z1, roof, MAT_STONE);
  };
  // The bays come down on granite piers around a tall recessed lobby.
  const lift = 11.4;
  g.box(f, 0, 0, 64, 33, .3, lift, [.3, .24, .2], MAT_GLASS_MOD);
  g.box(f, 0, 0, 64.6, 33.6, lift - .5, lift - .2, lamp, MAT_EMISSIVE);
  for (const [x, y] of CARNELIAN_SHAFT) {
    // Only the outer point of each bay reaches the ground.
    if (Math.abs(x) < 36 && Math.abs(y) < 21) continue;
    g.box(f, x * .975, y * .965, 1.5, 1.5, .3, lift, granite, MAT_STONE);
  }
  tier(CARNELIAN_SHAFT, lift, 176.5);
  tier(CARNELIAN_SHOULDER, 176.5, 226.7);
  tier(CARNELIAN_TOP, 226.7, height);
}

// =========================================================================
// SALESFORCE TRANSIT CENTER — the block-long bus terminal between Beale and
// Second, wrapped in its white perforated aluminium skin, with the 5.4-acre
// Salesforce Park on the roof about 21 m above the street. Outline from
// OpenStreetMap.
// =========================================================================
// Local metres along and across the terminal, rounded to 10 cm.
const TRANSIT_CENTER: Point[] = [
  [202.4, 25.0], [210.1, 25.9], [213.4, 24.5], [215.7, 22.2],
  [216.8, 19.3], [217.1, 16.3], [214.1, 7.9], [213.4, -0.1],
  [214.8, -9.4], [217.1, -17.1], [217.1, -19.8], [215.4, -22.8],
  [213.1, -24.4], [210.4, -25.0], [196.1, -23.4], [163.7, -24.4],
  [155.4, -26.8], [139.7, -24.4], [129.1, -26.4], [114.5, -23.7],
  [102.1, -26.8], [98.5, -26.4], [93.1, -23.7], [89.8, -23.7],
  [86.1, -24.1], [76.4, -27.1], [61.8, -24.5], [58.1, -24.8],
  [48.1, -27.5], [33.8, -25.1], [20.1, -28.1], [6.1, -25.5],
  [-5.6, -28.4], [-19.2, -25.4], [-32.0, -28.1], [-44.9, -25.7],
  [-57.9, -28.1], [-70.9, -25.8], [-74.9, -25.8], [-83.9, -28.1],
  [-93.2, -26.1], [-100.9, -25.7], [-109.2, -28.1], [-124.3, -25.1],
  [-137.6, -27.7], [-145.5, -25.1], [-149.2, -24.7], [-161.2, -28.1],
  [-164.6, -27.4], [-171.5, -24.4], [-178.0, -24.1], [-181.9, -24.1],
  [-209.1, -25.1], [-214.3, -24.8], [-218.3, -18.0], [-215.8, -10.8],
  [-215.7, 9.1], [-217.5, 16.2], [-217.3, 20.6], [-214.2, 24.3],
  [-210.6, 25.9], [-195.9, 24.6], [-169.6, 24.9], [-162.3, 26.9],
  [-148.9, 24.2], [-135.9, 27.3], [-122.9, 24.9], [-110.0, 27.2],
  [-96.9, 24.3], [-83.5, 26.9], [-71.9, 23.9], [-58.2, 26.9],
  [-45.2, 23.9], [-31.9, 26.6], [-18.6, 23.9], [-6.2, 26.2],
  [6.4, 23.6], [20.1, 26.6], [33.4, 22.6], [37.4, 23.3],
  [44.7, 25.9], [48.8, 26.5], [61.8, 23.6], [64.5, 23.6],
  [73.1, 26.3], [79.1, 26.3], [90.7, 23.3], [94.1, 23.9],
  [98.5, 26.2], [101.7, 26.9], [115.1, 24.2], [128.8, 25.9],
  [138.0, 24.6], [143.4, 24.6], [155.1, 26.2], [167.5, 23.9],
];

function buildTransitCenter(g: GeoBuilder) {
  const f = g.frame(-122.39687, 37.78912, 45);
  const stone: RGB = [.56,.55,.54];
  const white: RGB = [.88,.9,.91];
  const glass: RGB = [.32,.54,.7];
  const lawn: RGB = [.3,.5,.22];
  const roof = 21.5;

  // The undulating aluminium screen hangs above the recessed ground floor.
  const core: Point[] = [[-209,17],[-209,-17],[205,-17],[205,17]];
  g.prism(f, core, .2, 7, glass, MAT_GLASS_MOD, white, MAT_STONE);
  g.prism(f, TRANSIT_CENTER, 7, roof, white, MAT_PERFORATED, [.15,.32,.18], MAT_FOLIAGE);
  for (const side of [-1,1]) {
    for (let x = -162; x < 204; x += 26) {
      g.cylinder(f,x,side*20,.55,.55,.22,1,1,7.1,8,white);
    }
  }

  // TJPA landscape plan, fig. 1 (www.tjpa.org/media/40188/download).
  const path = (x: number) => 17 + 1.1 * Math.cos(x / 8.6) + .65 * Math.sin(x / 21);
  for (const side of [-1,1]) {
    const edge = (offset: number): Point[] => Array.from({length: 76}, (_, i) => {
      const x = i * 5 - 180;
      return [x, side * (path(x) + offset)];
    });
    g.flatPoly(f, [...edge(-1.8), ...edge(1.8).reverse()], 21.72, stone);
    for (let i = 0; i < 75; i++) {
      const x = i * 5 - 178;
      const y = side * (path(x) - 2.4);
      if (i % 3 === 0) {
        g.box(f,x+2,y,2.6,.59,roof,22.07,[.52,.32,.16]);
      }
    }
  }
  for (const x of [-180,195]) {
    const sign = Math.sign(x);
    const end = (width: number): Point[] => Array.from({length: 17}, (_, i) => {
      const angle = Math.PI * i / 16;
      const y = (path(x) + width) * Math.cos(angle);
      return [x + sign * ((x < 0 ? 27 : 8)+width)*Math.sin(angle), y];
    });
    g.flatPoly(f, [...end(1.8), ...end(-1.8).reverse()], 21.72, stone);
  }

  // Amphitheatre lawn, west stage canopy and central lawn.
  for (const x of [-152,-41,169]) {
    g.cylinder(f,x,0,23,10,roof,23,10,21.92,24,lawn,MAT_FOLIAGE,lawn,MAT_FOLIAGE);
  }
  g.cylinder(f,-171,0,6,10,roof,6,10,22.45,20,stone);
  g.box(f,-175,0,1.4,16,22.45,27.4,white);
  g.ramp(f,-177,-166,0,18,[26.9,27.3],[28.3,28.7],white);
  for (const x of [-120,-28,105]) {
    g.box(f,x,0,10,13,roof,25.9,glass,MAT_GLASS_MOD);
    g.box(f,x,0,11,14,25.9,26.3,white);
  }
  // Ribbed domes at both ends. The Grand Hall oculus rises from the plaza.
  for (const x of [-84,141]) {
    g.cylinder(f,x,0,11,7,roof,10,6,22.5,32,white);
    g.dome(f,x,0,10,6,22.5,4.7,5,40,glass,MAT_GLASS_MOD,white,MAT_STEEL);
  }
  g.box(f,63,0,60,25,roof,21.78,stone);
  g.box(f,27,0,76,8,roof,22.04,white,MAT_STEEL,glass,MAT_LIGHTWELL);
  g.cylinder(f,76,0,12,8,21.8,12,8,25.2,40,white,MAT_LIGHTWELL);
  g.dome(f,76,0,12,8,25.2,3.4,5,48,white,MAT_LIGHTWELL,[.19,.23,.28],MAT_STEEL);
  for (const side of [-1,1]) {
    for (let x = 35; x <= 59; x += 6) {
      g.box(f,x,side*6.5,3.6,.65,21.71,22.2,stone);
    }
  }
}

// =========================================================================
// 9. FERRY BUILDING — Exact DataSF 200m Nave Aligned Strictly Along -53.9°
// =========================================================================
function ferryOutline(g: GeoBuilder) {
  const f = g.frame(-122.39342, 37.79555, -53.9);
  const stone: RGB = [.71, .68, .61];
  g.box(f, 0, -1.3, 200, 46.6, 1.1, 18.8, stone, MAT_BEAUX_WIN, [.38, .39, .4]);
  g.gableRoof(f, 0, -1.3, 199, 16, 20, 4.8, [.38, .39, .4], stone);
  g.box(f, 0, -25.5, 29, 6, 1.1, 22, stone, MAT_BEAUX_WIN);
  for (const [w, low, high] of [[11.4, 17, 43], [13, 43, 43.7], [10.6, 43.7, 51], [8.2, 51, 54.8], [6.4, 54.8, 60.7], [4.8, 60.7, 64.5], [3.6, 64.5, 69]])
    g.box(f, 0, -20.1, w, w, low, high, stone);
}

// =========================================================================
// The museum and hotel frame the view up Third Street from the bay.
function museumOutline(g: GeoBuilder) {
  const f = g.frame(-122.40062, 37.78592, -45.5);
  const white: RGB = [.92,.92,.94];
  g.box(f, -9, -24.5, 66, 49, 0, 23, [.76,.37,.25]);
  g.cylinder(f, -9, -25, 9, 9, 23, 9, 9, 34, 12, white);
  g.box(f, 12, 14, 108, 28, 0, 51, white);
  g.box(f, 48, -24, 36, 46, 0, 96, white, MAT_BEAUX_WIN);
}

function mosconeOutline(g: GeoBuilder) {
  const f = g.frame(-122.4023, 37.7848, 45);
  const white: RGB = [.6, .6, .62];
  g.box(f, -8, -139, 84, 50, 0, 24, white);
  g.box(f, 60, -219, 66, 111, -6, 6, white);
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || "Shader compile error");
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vert: string,
  frag: string,
) {
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog) || "Program link error");
  }
  return prog;
}

// At city scale the plaza and its sign occupy only a few pixels. Keep
// the silhouette in the skyline until the architectural model arrives.
function civicOutline(g: GeoBuilder) {
  const hall = g.frame(-122.41923, 37.77928, 8);
  const museum = g.frame(-122.41598, 37.78025, 8.2);
  const granite: RGB = [.82, .78, .71];
  const slate: RGB = [.26, .31, .38];
  g.box(hall, 0, 0, 86, 123, 0, 30, granite, MAT_BEAUX_WIN, slate);
  g.cylinder(hall, 0, 0, 20, 20, 30, 17, 17, 58, 16, granite, MAT_BEAUX_WIN);
  g.dome(hall, 0, 0, 16, 16, 58, 19, 4, 16, slate, MAT_STEEL);
  g.cylinder(hall, 0, 0, 4, 4, 76, .6, .6, 93, 8, granite, MAT_EMISSIVE);
  g.box(museum, 0, 0, 105, 66, 0, 25, granite, MAT_BEAUX_WIN, slate);
}

function ballparkOutline(g: GeoBuilder) {
  const f = g.frame(-122.389915, 37.778358, 5);
  const brick: RGB = [.54, .23, .15];
  g.flatPoly(f, [[-20,-10],[66,-67],[124,-41],[124,22],[73,73],[-20,15]],
    1.6, [.22,.53,.28], MAT_DIAMOND);
  g.prism(f, [[-75,0],[42,103],[67,73],[-20,3],[-20,-7],[45,-60],[3,-95]],
    0, 31, brick, MAT_BRICK, [.23,.27,.29], MAT_STEEL);
  g.prism(f, [[4,-95],[158,-39],[122,-38],[45,-60]],
    0, 10, brick, MAT_BRICK, [.34,.37,.36], MAT_STONE);
}

function arenaOutline(g: GeoBuilder) {
  const f = g.frame(-122.38742, 37.76789, 4.5);
  const silver: RGB = [.86, .89, .94];
  const glass: RGB = [.23, .31, .42];
  g.cylinder(f, 0, 0, 69, 69, 0, 72, 72, 39, 48, silver, MAT_ALUMINUM, glass);
  g.cylinder(f, 0, 0, 64, 64, 39, 61, 61, 41.4, 48, silver, MAT_STEEL, silver);
  for (const [x,y] of [[-107, -56], [-83, 88]]) {
    g.box(f, x, y, 58, 32, 0, 49, glass, MAT_GLASS_MOD);
  }
}

// Named as the models are, so the tower still lights up under the pointer.
function coitOutline(g: GeoBuilder) {
  const f = g.frame(-122.40583, 37.80238, 9.2);
  const concrete: RGB = [.92, .9, .85];
  g.cylinder(f, 0, 0, 21, 21, -6, 18, 18, 1.4, 16, [.22,.26,.24], MAT_STONE, [.52,.51,.49]);
  g.box(f, 0, 0, 19, 19, 1.4, 11.16, concrete, MAT_FLOODLIT, [.59, .55, .48]);
  g.cylinder(f, 0, 0, 6, 6, 11.16, 6, 6, 51.55, 16, concrete, MAT_FLOODLIT);
  g.cylinder(f, 0, 0, 5.4, 5.4, 51.55, 5.4, 5.4, 58.35, 16, [.59, .55, .48], MAT_STONE);
  g.cylinder(f, 0, 0, 6, 6, 58.35, 6, 6, 60.85, 16, concrete, MAT_FLOODLIT);
  g.cylinder(f, 0, 0, 5, 5, 60.85, 5, 5, 65.36, 16, concrete, MAT_FLOODLIT);
}

function pierOutline(g: GeoBuilder) {
  const f = g.frame(-122.39777, 37.8018, 35.4);
  g.box(f, 0, 0, 244, 60, .25, 2.2, [.38, .4, .42]);
  const steel: RGB = [.51, .59, .66];
  g.box(f, -108, 0, 24, 54, 2.2, 17.5, [.85, .68, .45], MAT_BEAUX_WIN, [.5, .31, .23]);
  for (const side of [-1, 1])
    g.box(f, -4.5, side * 14, 185, 15, 2.2, 13, steel, MAT_GLASS_MOD, [.06, .16, .29], MAT_PV);
  g.box(f, -4, 0, 181, 13, 2.2, 17.5, steel);
  g.box(f, 103, 0, 32, 41, 2.2, 18.8, [.23, .58, .72], MAT_GLASS_MOD, [.85, .88, .88]);
  g.box(f, 103, 0, 25, 34, 18.8, 19.2, steel, MAT_STEEL, [.06, .16, .29], MAT_PV);
}

export const LANDMARK_BUILDERS: [string, (g: GeoBuilder) => void][] = [
  ["Bay Bridge", bayOutline],
  ["Transamerica Pyramid", buildTransamericaPyramid],
  ["Salesforce Tower", buildSalesforceTower],
  ["181 Fremont", buildFremont181],
  ["535 Mission", buildMission535],
  ["555 California", build555California],
  ["Salesforce Transit Center", buildTransitCenter],
];

/**
 * Build every landmark mesh. `ranges` records which solid vertices belong to
 * which landmark (used by the geometry audit test).
 */
export function buildLandmarkGeometry(
  MC: typeof MercatorCoordinate,
  models = LANDMARK_BUILDERS,
  storage?: Float32Array,
) {
  const builder = new GeoBuilder(MC, storage);
  return { builder, ranges: appendModels(builder, models) };
}

function appendModels(builder: GeoBuilder, models: typeof LANDMARK_BUILDERS) {
  const ranges: {
    name: string;
    start: number;
    end: number;
    lineStart: number;
    lineEnd: number;
  }[] = [];
  for (const [name, build] of models) {
    const start = builder.solid.length / 14;
    const lineStart = builder.lines.length / 7;
    build(builder);
    ranges.push({
      name,
      start,
      end: builder.solid.length / 14,
      lineStart,
      lineEnd: builder.lines.length / 7,
    });
  }
  return ranges;
}

// Test each landmark's box against the four sides of the camera frustum.
// For each plane, the corner farthest inside is enough to reject a box.
function inFrame(matrix: Float32Array, min: Vec3, max: Vec3, lift: number) {
  for (let axis = 0; axis < 2; axis++) {
    for (let sign = -1; sign <= 1; sign += 2) {
      const x = matrix[3] + sign * matrix[axis];
      const y = matrix[7] + sign * matrix[4 + axis];
      const z = matrix[11] + sign * matrix[8 + axis];
      const distance =
        x * (x > 0 ? max[0] : min[0]) +
        y * (y > 0 ? max[1] : min[1]) +
        z * ((z > 0 ? max[2] : min[2]) + lift) +
        matrix[15] + sign * matrix[12 + axis];
      if (distance < 0) return false;
    }
  }
  return true;
}

export function landmarks3d(MC: typeof MercatorCoordinate, bay: number[] = []) {
  // The city pipeline needs only the landmark footprints. Pier roofs sit
  // on the mapped sheds and must never remove them from the city tiles.
  // Reserve space for the park and island models when they enter view.
  const { builder, ranges } = buildLandmarkGeometry(MC, [
    ...LANDMARK_BUILDERS,
    ["Museum outline", museumOutline],
    ["Moscone outline", mosconeOutline],
    ["Civic outline", civicOutline],
    ["Arena outline", arenaOutline],
    ["Ballpark outline", ballparkOutline],
    ["Coit Tower", coitOutline],
    ["Ferry Building", ferryOutline],
    ["Exploratorium", pierOutline],
    ...piers,
  ], new Float32Array(300000 * 14));

  let solidData = builder.solid;
  let solidCount = solidData.length / 14;
  let lineData = new Float32Array(builder.lines);
  let lineCount = lineData.length / 7;

  // Alcatraz and the bridges use elevations above sea level.
  // Other landmarks stand on the ground under their centre.
  function groundRange(r: typeof ranges[number]) {
    const min: Vec3 = [Infinity, Infinity, Infinity];
    const max: Vec3 = [-Infinity, -Infinity, -Infinity];
    function extend(data: ArrayLike<number>, index: number) {
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], data[index + axis]);
        max[axis] = Math.max(max[axis], data[index + axis]);
      }
    }
    let x = 0,
      y = 0;
    for (let i = r.start; i < r.end; i++) {
      extend(solidData, i * 14);
      x += solidData[i * 14];
      y += solidData[i * 14 + 1];
    }
    for (let i = r.lineStart; i < r.lineEnd; i++) extend(lineData, i * 7);
    const n = Math.max(1, r.end - r.start);
    const at = new MC(builder.origin.x + x / n, builder.origin.y + y / n, 0);
    return {
      ...r,
      min,
      max,
      at: at.toLngLat(),
      unit: at.meterInMercatorCoordinateUnits(),
      lift: 0,
      seaLevel: /bridge|Alcatraz I|Pioneer|Giannini/i.test(r.name),
    };
  }
  const grounds = ranges.map(groundRange);
  let solidLift = new Float32Array(solidCount);
  let lineLift = new Float32Array(lineCount);
  let liftDirty = true;
  let solidLiftBuf: WebGLBuffer | null = null;
  let lineLiftBuf: WebGLBuffer | null = null;
  let stopGround: (() => void) | undefined;
  function relift() {
    const ground = mapRef && groundOf(mapRef);
    for (const g of grounds) {
      // The west plaza rises over the old excavation in the DEM.
      // Its 4.55 m deck clears Third Street (4.25 m at the high point).
      const elevation = g.seaLevel ? 0 : g.name === "Chase Center" ? 3 : ground?.(g.at.lng, g.at.lat);
      const v = (elevation ?? 0) * g.unit;
      g.lift = v;
      solidLift.fill(v, g.start, g.end);
      lineLift.fill(v, g.lineStart, g.lineEnd);
    }
    liftDirty = true;
    mapRef?.triggerRepaint();
  }

  // Append outlying landmarks once they enter the frustum. Preserve
  // the original offsets used for tenant lighting on downtown towers.
  let reflect: typeof import("./lagoon").lagoonReflection | undefined;
  let lagoon: ReturnType<NonNullable<typeof reflect>> | null;
  // Replace each distant silhouette only after its chunk has loaded.
  // The full models append to the buffer, keeping tower offsets stable.
  function replaceOutline(name: string, models: typeof LANDMARK_BUILDERS) {
    const index = grounds.findIndex((r) => r.name === name);
    if (index >= 0) grounds.splice(index, 1);
    return models;
  }
  const outskirts = [
    {
      min: builder.merc(-122.394, 37.823, 0),
      max: builder.merc(-122.329, 37.784, 165),
      // Not for the opening view, where the outline is all one can see of it.
      nearby: (map: CityMap) => map.getZoom() >= 14.5 || map.getCenter().lng > -122.391,
      load: async () => replaceOutline("Bay Bridge", (await import("./bayBridge")).bayBridge),
      requested: false,
    },
    {
      min: builder.merc(-122.481, 37.833, 0),
      max: builder.merc(-122.476, 37.804, 235),
      load: async () => (await import("./goldenGate")).goldenGate,
      requested: false,
    },
    {
      min: builder.merc(-122.4331, 37.77655, 0),
      max: builder.merc(-122.4324, 37.77598, 110),
      load: async () => (await import("./steiner")).paintedLadies,
      requested: false,
    },
    {
      min: builder.merc(-122.472, 37.805, 0),
      max: builder.merc(-122.445, 37.753, 570),
      load: async () => {
        const west = await import("./westernLandmarks");
        reflect = west.lagoonReflection;
        return west.westernLandmarks;
      },
      requested: false,
    },
    {
      min: builder.merc(-122.427, 37.829, 0),
      max: builder.merc(-122.419, 37.824, 70),
      // The island sits at the horizon in the opening view. Load it
      // when approached, including on short screens with a low fit zoom.
      nearby: (map: CityMap) => {
        if (map.getZoom() >= 14.5) return true;
        const { lng, lat } = map.getCenter();
        return Math.abs(lng + 122.423) < 0.028 && Math.abs(lat - 37.8267) < 0.022;
      },
      load: async () => (await import("./alcatraz")).islandLandmarks,
      requested: false,
    },
    {
      // The models seen only near street level keep their own list.
      min: builder.merc(-122.43, 37.812, 0),
      max: builder.merc(-122.38, 37.76, 330),
      nearby: (map: CityMap) => map.getZoom() >= 14.4,
      load: async () => {
        outskirts.push(...(await import("./closeUps")).closeUps(builder, replaceOutline));
        return [];
      },
      requested: false,
    },
  ];
  let modelsDirty = false;
  function addModels(models: typeof LANDMARK_BUILDERS) {
    const extra = appendModels(builder, models);
    solidData = builder.solid;
    solidCount = solidData.length / 14;
    lineData = new Float32Array(builder.lines);
    lineCount = lineData.length / 7;
    solidLift = new Float32Array(solidCount);
    lineLift = new Float32Array(lineCount);
    grounds.push(...extra.map(groundRange));
    modelsDirty = true;
    relift();
  }

  let mapRef: CityMap | null = null;
  let colorMix = 1.0;
  const matrix = new Float32Array(16);

  let solidProg: WebGLProgram | null = null;
  const pacific = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  });
  let clockMinute = -1;
  let clockAngles: WebGLUniformLocation | null = null;
  let bayProg: WebGLProgram | null = null;
  let bayVao: WebGLVertexArrayObject | null = null;
  let bayBuffer: WebGLBuffer | null = null;
  let bayProj: WebGLUniformLocation | null = null;
  let bayEye: WebGLUniformLocation | null = null;
  let backdrop: WebGLUniformLocation | null = null;
  let solidEye: WebGLUniformLocation | null = null;
  let storeyHeight: WebGLUniformLocation | null = null;
  let uGlow: WebGLUniformLocation | null = null;
  const light = glow<string>(() => mapRef?.triggerRepaint());
  const setHover = (id?: string) => light.set(id && MODEL_NAMES.get(id));
  let floorLights: WebGLUniformLocation | null = null;
  const towers = new Map<string, { height: number; lights: Float32Array }>();
  function setFloors(sites: Site[], active?: string) {
    towers.clear();
    for (const site of sites) {
      const tower = OFFICE_TOWERS.get(site.id);
      if (!tower || !site.tenants.some(t => t.floors.length)) continue;
      const lights = tenantLights(site, active);
      towers.set(tower.name, { height: tower.occupiedHeight / site.floors, lights });
    }
    mapRef?.triggerRepaint();
  }
  const unit = MC.fromLngLat(LANDMARK_ORIGIN).meterInMercatorCoordinateUnits();
  function meters(point: Point): Point {
    const [x, y] = builder.merc(...point, 0);
    return [x / unit, -y / unit];
  }
  let solidVao: WebGLVertexArrayObject | null = null;
  let solidBuf: WebGLBuffer | null = null;
  let uSolidProj: WebGLUniformLocation | null = null;
  let uSolidColorMix: WebGLUniformLocation | null = null;

  let lineProg: WebGLProgram | null = null;
  let lineVao: WebGLVertexArrayObject | null = null;
  let lineBuf: WebGLBuffer | null = null;
  let uLineProj: WebGLUniformLocation | null = null;
  let uLineColorMix: WebGLUniformLocation | null = null;

  const sun: Sunlight = {
    landmark: () => ({
      vao: solidVao,
      count: solidCount,
      ranges: grounds,
      origin: builder.origin,
      scale: 1 / unit,
    }),
  };
  const layer: CustomLayerInterface = {
    id: "sf-3d-landmarks",
    type: "custom",
    renderingMode: "3d",

    onAdd(map, glRaw) {
      mapRef = map;
      const gl = glRaw as WebGL2RenderingContext;

      bayProg = createProgram(gl, bayVertex, bayFragment);
      gl.useProgram(bayProg);
      bayVao = gl.createVertexArray();
      gl.bindVertexArray(bayVao);
      bayBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bayBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bay), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      bayProj = gl.getUniformLocation(bayProg, "projection");
      bayEye = gl.getUniformLocation(bayProg, "eye");
      backdrop = gl.getUniformLocation(bayProg, "backdrop");
      gl.uniform1f(gl.getUniformLocation(bayProg, "unit"), unit);
      gl.uniform4f(gl.getUniformLocation(bayProg, "goldenGate"),
        ...meters(GG_SOUTH_TOWER), ...meters(GG_NORTH_TOWER));
      gl.uniform4f(gl.getUniformLocation(bayProg, "bayBridge"),
        ...meters(BAY_W2), ...meters(BAY_W6));

      solidProg = createProgram(gl, solidVert, solidFrag);
      gl.useProgram(solidProg);
      storeyHeight = gl.getUniformLocation(solidProg, "storeyHeight");
      uGlow = gl.getUniformLocation(solidProg, "glow");
      floorLights = gl.getUniformLocation(solidProg, "floorLights[0]");
      gl.uniform1f(gl.getUniformLocation(solidProg, "unit"), unit);
      clockMinute = -1;
      clockAngles = gl.getUniformLocation(solidProg, "clockAngles");
      solidEye = gl.getUniformLocation(solidProg, "eye");
      uSolidProj = gl.getUniformLocation(solidProg, "projection");
      uSolidColorMix = gl.getUniformLocation(solidProg, "uColorMix");

      solidVao = gl.createVertexArray();
      gl.bindVertexArray(solidVao);
      solidBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, solidBuf);
      gl.bufferData(gl.ARRAY_BUFFER, solidData, gl.STATIC_DRAW);
      const stride = 14 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 6 * 4);
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 10 * 4);
      solidLiftBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, solidLiftBuf);
      gl.bufferData(gl.ARRAY_BUFFER, solidLift, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(4);
      gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);

      lineProg = createProgram(gl, lineVert, lineFrag);
      uLineProj = gl.getUniformLocation(lineProg, "projection");
      uLineColorMix = gl.getUniformLocation(lineProg, "uColorMix");

      lineVao = gl.createVertexArray();
      gl.bindVertexArray(lineVao);
      lineBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
      gl.bufferData(gl.ARRAY_BUFFER, lineData, gl.STATIC_DRAW);
      const lStride = 7 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, lStride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, lStride, 3 * 4);
      lineLiftBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineLiftBuf);
      gl.bufferData(gl.ARRAY_BUFFER, lineLift, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      stopGround = onGroundChange(map, relift);
    },

    prerender(gl) {
      if (modelsDirty) {
        gl.bindBuffer(gl.ARRAY_BUFFER, solidBuf);
        gl.bufferData(gl.ARRAY_BUFFER, solidData, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
        gl.bufferData(gl.ARRAY_BUFFER, lineData, gl.STATIC_DRAW);
        modelsDirty = false;
      }
      if (liftDirty) {
        if (solidLiftBuf) {
          gl.bindBuffer(gl.ARRAY_BUFFER, solidLiftBuf);
          gl.bufferData(gl.ARRAY_BUFFER, solidLift, gl.DYNAMIC_DRAW);
        }
        if (lineLiftBuf) {
          gl.bindBuffer(gl.ARRAY_BUFFER, lineLiftBuf);
          gl.bufferData(gl.ARRAY_BUFFER, lineLift, gl.DYNAMIC_DRAW);
        }
        liftDirty = false;
      }
    },

    render(glRaw, args) {
      const gl = glRaw as WebGL2RenderingContext;
      // Fold the RTC origin into the float64 matrix before narrowing to
      // float32, so vertex precision stays millimetric at every zoom.
      const m = args.defaultProjectionData.mainMatrix;
      const { x: ox, y: oy } = builder.origin;
      matrix.set(m);
      for (let i = 0; i < 4; i++)
        matrix[12 + i] = m[12 + i] + ox * m[i] + oy * m[4 + i];

      for (const group of outskirts) {
        if (group.requested || !inFrame(matrix, group.min, group.max, 0)) continue;
        if (group.nearby && !group.nearby(mapRef!)) continue;
        group.requested = true;
        group.load().then(addModels, () => {
          // Retry on movement, without looping on an unavailable chunk.
          mapRef?.once("movestart", () => { group.requested = false; });
        });
      }
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);

      const camera = mapRef!.transform;
      const eye: Vec3 = [
        ...meters(camera.getCameraLngLat().toArray()),
        camera.getCameraAltitude(),
      ];
      if (bayProg) {
        gl.useProgram(bayProg);
        gl.depthMask(false);
        gl.uniformMatrix4fv(bayProj, false, matrix);
        gl.uniform3fv(bayEye, eye);
        gl.bindVertexArray(bayVao);
        // Draw behind the terrain and buildings at the far depth plane.
        if (camera.pitch > 60 && bay.length >= 6) {
          gl.uniform1i(backdrop, 1);
          gl.depthFunc(gl.LEQUAL);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.uniform1i(backdrop, 0);
        }
        // Sea level and the distant terrain otherwise share a depth bin.
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(-1, -2);
        gl.drawArrays(gl.TRIANGLES, 0, bay.length / 2);
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.depthMask(true);
      }

      if (solidProg && solidVao && solidCount > 0) {
        gl.useProgram(solidProg);
        sun.bind?.(solidProg, sun.landmark());
        gl.uniform3fv(solidEye, eye);
        const minute = Math.floor(Date.now() / 60000);
        if (clockMinute !== minute) {
          clockMinute = minute;
          const [h, m] = pacific.format().split(":").map(Number);
          gl.uniform2f(clockAngles, (h + m / 60) * Math.PI / 6, m * Math.PI / 30);
        }
        gl.uniformMatrix4fv(uSolidProj, false, matrix);
        gl.uniform1f(uSolidColorMix, colorMix);
        gl.bindVertexArray(solidVao);
        const lit = light.now();
        for (const range of grounds) {
          if (!inFrame(matrix, range.min, range.max, solidLift[range.start])) continue;
          if (reflect && range.name === "Palace of Fine Arts" && camera.zoom >= 15) {
            if (lagoon === undefined) lagoon = reflect(gl, solidProg, solidData, range) ?? null;
            if (lagoon) {
              lagoon.draw(matrix);
              continue;
            }
          }
          const tower = towers.get(range.name);
          if (tower) {
            gl.uniform1f(storeyHeight, tower.height);
            gl.uniform4fv(floorLights, tower.lights);
          }
          const under = lit.find((l) => l.on === range.name);
          if (under) gl.uniform1f(uGlow, under.level);
          gl.drawArrays(gl.TRIANGLES, range.start, range.end - range.start);
          if (under) gl.uniform1f(uGlow, 0);
          if (tower) gl.uniform1f(storeyHeight, 0);
        }
      }

      if (lineProg && lineVao && lineCount > 0) {
        gl.useProgram(lineProg);
        gl.uniformMatrix4fv(uLineProj, false, matrix);
        gl.uniform1f(uLineColorMix, colorMix);
        gl.bindVertexArray(lineVao);
        gl.drawArrays(gl.LINES, 0, lineCount);
      }

      gl.bindVertexArray(null);
    },

    onRemove(_map, glRaw) {
      const gl = glRaw as WebGL2RenderingContext;
      stopGround?.();
      lagoon?.destroy();
      lagoon = undefined;
      if (bayProg) gl.deleteProgram(bayProg);
      if (bayBuffer) gl.deleteBuffer(bayBuffer);
      if (bayVao) gl.deleteVertexArray(bayVao);
      if (solidLiftBuf) gl.deleteBuffer(solidLiftBuf);
      if (lineLiftBuf) gl.deleteBuffer(lineLiftBuf);
      if (solidBuf) gl.deleteBuffer(solidBuf);
      if (solidVao) gl.deleteVertexArray(solidVao);
      if (solidProg) gl.deleteProgram(solidProg);
      if (lineBuf) gl.deleteBuffer(lineBuf);
      if (lineVao) gl.deleteVertexArray(lineVao);
      if (lineProg) gl.deleteProgram(lineProg);
      mapRef = null;
    },
  };

  function setColorMode(inColor: boolean) {
    const next = inColor ? 1.0 : 0.0;
    if (colorMix === next) return;
    colorMix = next;
    mapRef?.triggerRepaint();
  }

  function towerRange(site: Site) {
    const tower = OFFICE_TOWERS.get(site.id);
    if (!tower) return;
    const range = ranges.find((r) => r.name === tower.name);
    if (!range) return;
    return {
      start: range.start,
      end: range.end,
      floors: site.floors,
      storey: tower.occupiedHeight / site.floors,
    };
  }

  return { layer, setColorMode, setFloors, setHover, sun, towerRange };
}
