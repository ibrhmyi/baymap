import { TOWNSEND } from "./townsend";
import { BATTERY_WORKS, MONADNOCK, PHELAN, SECOND } from "./officeFronts";
import { foundrySquare } from "./foundrySquare";
import { SCULPTED_MONUMENT_BUILDING_IDS } from "./sculpted";
import { sunVertex, sunFragment, type Sunlight, type SunMesh } from "./sun";
import type { Point, Site } from "./catalog";
import { facadeGrid } from "./colors";
import { character, curtains, isDrawn, rhythms } from "./character";
import { polygonCentroid } from "./terrain";

// Each pair of uniform vectors describes a vertical rectangle. The first
// contains the start and unit tangent, the second the span, base, top and
// glazing seed. Leave room for the tenant lights on WebGL2's minimum of
// 224 fragment uniform vectors.
const capacity = 60;
type Plane = {
  distance: number;
  data: number[];
};

// Both VAOs use slots 0 and 4 for position and terrain lift. For a
// sculpted tower, derive the window grid from the tapered surface and
// transform it into the same local frame as its reflected neighbors.
const glassVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 grid;
layout(location=3) in vec4 localMeta;
layout(location=4) in float lift;
${sunVertex}
uniform mat4 projection;
uniform vec3 eye;
uniform float meters;
uniform vec4 tower; // xy: origin delta, z: storey height, w: floor count
out vec3 toEye;
out vec4 wall;
flat out float quartz;
void main() {
  vec3 p = position + vec3(tower.xy,lift);
  ray = projectSun(p);
  toEye = eye - p;
  gl_Position = projection * vec4(p,1.);
  wall = grid;
  quartz = 0.;
  if (tower.z > 0.) {
    // Leave the steel frame, podium and crown to the landmark material.
    if (localMeta.w != 3. && localMeta.w != 11.) {
      gl_Position = vec4(2.,2.,2.,1.);
      return;
    }
    quartz = step(10.,localMeta.w);
    vec2 tangent = normalize(vec2(grid.y,grid.x));
    float along = dot(position.xy*meters,tangent);
    wall = vec4(along/mix(4.8,5.85,quartz),localMeta.z/tower.z,
                tower.w,atan(tangent.y,tangent.x));
    gl_Position.z -= .000043*gl_Position.w;
  } else {
    gl_Position.z -= .000038*gl_Position.w;
  }
}`;

const glassFragment = `#version 300 es
precision highp float;
${sunFragment}
in vec4 wall;
in vec3 toEye;
flat in float quartz;
uniform vec3 eye;
uniform float meters;
uniform vec4 segments[${capacity * 2}];
uniform int count;
uniform bool doubleSkin;
uniform bool brickOffice;
uniform vec2 secondCourt;
uniform bool factorySash;
uniform bool market;
uniform float panes; // to a bay
uniform vec4 tone;   // of the glass, and 1 for windows in a solid wall
uniform vec4 floorLamps[64];
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}

float cross2(vec2 a, vec2 b) {return a.x*b.y-a.y*b.x;}

float rect(vec2 p, vec2 halfSize, float aa) {
  vec2 d = abs(p) - halfSize;
  return 1.-smoothstep(-aa,aa,max(d.x,d.y));
}

// Recessed two-bay architectural suites. Four distinct interior typologies
// (timber-baffle studio, glass-walled boardroom, open architectural studio,
// and warm sheer roller-shade bay) with soft depth occlusion and natural
// Kelvin lighting — replacing flat 2D desk/chair/cyan-monitor cutouts.
vec3 room(vec2 uv, vec3 view, vec3 normal, float seed, float aa, vec3 lamp) {
  vec2 p = vec2(fract(uv.x*.5)*2.,fract(uv.y));
  vec2 slope = vec2(dot(view.xy,vec2(-normal.y,normal.x)), -view.z)
             / max(.08,abs(dot(view,normal)));
  vec2 size = vec2(2.,1.);
  vec2 towards = mix(p,size-p,step(vec2(0.),slope));
  vec2 bounds = towards / max(abs(slope), vec2(.0001));
  float layoutSeed = hash(vec2(seed,7.));
  float styleSeed = hash(vec2(seed,19.));
  float farWall = 1.05 + .55*seed;
  float depth = min(farWall,min(bounds.x,bounds.y));
  vec2 hit = p+slope*depth;
  float side = float(bounds.x == depth);
  float ceilHit = float(bounds.y == depth && slope.y > 0.);
  float floorHit = float(bounds.y == depth && slope.y < 0.);

  // Soft architectural corner & depth ambient occlusion
  float cornerAO = smoothstep(0.,.18,hit.y)*smoothstep(0.,.16,1.-hit.y)
                 * smoothstep(0.,.14,min(hit.x,2.-hit.x));
  float depthFalloff = exp(-depth*.34);
  float wallGrad = (.42 + .50*smoothstep(.05,.92,hit.y)) * (1. - .26*side) * (.68 + .32*cornerAO);
  vec3 wallTint = mix(vec3(.92,.90,.87), vec3(.84,.78,.72), step(.55,styleSeed));
  vec3 surface = lamp * wallTint * wallGrad * depthFalloff;

  // Ceiling treatment: acoustic timber slats or recessed coffer grid
  if (ceilHit > .5) {
    float zCoord = depth * 3.4;
    if (layoutSeed < .45) {
      float slat = .78 + .22*sin(hit.x*22.);
      surface = lamp * vec3(.86,.74,.60) * slat * (.52 + .35*depthFalloff);
    } else {
      float coffer = smoothstep(.04,.12,abs(fract(zCoord*.5)-.5))
                   * smoothstep(.04,.12,abs(fract(hit.x)-.5));
      surface = lamp * (.58 + .34*coffer) * (.60 + .35*depthFalloff);
    }
    // Recessed architectural linear LED cove strips
    float strip = exp(-14.*abs(fract(zCoord*.55)-.5)) * smoothstep(.18,.35,min(hit.x,2.-hit.x));
    surface += lamp * (.55 * strip);
  } else if (floorHit > .5) {
    // Muted architectural concrete / oak floor with soft light pool
    float pool = .34 + .28*exp(-1.2*abs(hit.x-1.))*depthFalloff;
    surface = lamp * vec3(.72,.68,.64) * pool;
  } else if (depth == farWall) {
    // Architectural back-wall wash: timber acoustic ribbing, gallery wall, or glass partition
    float wallWash = exp(-3.4*abs(hit.y-.84));
    surface += lamp * .36 * wallWash;
    if (layoutSeed < .33) {
      // Warm architectural wood slats & subtle shelving shadow
      float rib = .84 + .16*sin(hit.x*28.);
      float shelf = rect(hit-vec2(1.,.36),vec2(.82,.018),aa)
                  + rect(hit-vec2(1.,.56),vec2(.82,.018),aa);
      surface *= rib * (1. - .28*min(1.,shelf));
    } else if (layoutSeed < .66) {
      // Framed glass conference partition + subtle frosted privacy band
      float mullion = rect(vec2(fract(hit.x*1.5)-.5,0.),vec2(.022,1.),aa);
      float frost = smoothstep(.26,.31,hit.y)*(1.-smoothstep(.66,.71,hit.y));
      surface = mix(surface*(.86+.18*frost), surface*.38, mullion*.75);
    } else {
      // Minimalist gallery / plaster back wall with subtle framed artwork niche
      float art = rect(hit-vec2(1.,.54),vec2(.36,.19),aa);
      vec3 artTone = mix(vec3(.24,.26,.30), vec3(.42,.36,.32), styleSeed);
      surface = mix(surface, lamp*artTone, art*.55);
    }
  }

  // Suspended linear architectural luminaire (soft warm glow, zero harsh pixels)
  vec2 fixture = p + .54*slope - vec2(1.,.82);
  float line = rect(fixture,vec2(.72,.016),aa*1.2);
  float bloom = exp(-11.*length(max(abs(fixture)-vec2(.70,.016),vec2(0.))));
  surface += step(.54,depth)*lamp*(.72*line + .42*bloom);

  // Mid-depth architectural interior column / subtle work-plane silhouette (no cartoon furniture)
  float midDepth = .34 + .22*styleSeed;
  if (depth > midDepth && layoutSeed >= .28) {
    vec2 mid = p + midDepth*slope;
    float column = rect(vec2(fract(mid.x*.5 + .25*layoutSeed)-.5, 0.), vec2(.045, 1.), aa*1.4);
    surface *= 1. - .42*column*step(.58, styleSeed);
    // Low architectural credenza / work-surface shadow band along the lower sill
    float lowBand = (1. - smoothstep(.16,.24+aa,mid.y)) * smoothstep(.04,.12,abs(fract(mid.x*.85)-.5));
    surface *= 1. - .34*lowBand;
    // Soft warm desk task-lamp pool (warm 2900K, never neon cyan!)
    vec2 task = mid - vec2(.55 + .85*layoutSeed, .29);
    float taskGlow = exp(-26.*dot(task,task)) * step(.45, hash(vec2(seed, 31.)));
    surface += vec3(1.,.82,.58) * taskGlow * .38;
  }

  // Soft translucent architectural roller shade / sheer louver diffusion on ~24% of suites
  if (styleSeed > .76) {
    float louver = .88 + .12*sin(p.x*38.);
    vec3 sheer = lamp * (.58 + .26*p.y) * louver;
    surface = mix(surface, sheer, .62);
  }
  return surface;
}

// Intersect the reflected ray with the nearby facades in metres. A hit
// retains the actual height and distance of the opposite building.
vec3 city(vec3 point, vec3 ray) {
  float travel = 260.;
  vec4 hit = vec4(0.);
  for (int i = 0; i < count; ++i) {
    vec4 edge = segments[i*2];
    vec4 building = segments[i*2+1];
    vec2 dir = edge.zw;
    float denom = cross2(ray.xy,dir);
    if (abs(denom) < .001) continue;
    vec2 delta = edge.xy-point.xy;
    float d = cross2(delta,dir)/denom;
    if (d <= .45 || d >= travel) continue;
    float across = cross2(delta,ray.xy)/denom;
    float height = point.z+d*ray.z-building.y;
    if (across < 0. || across > building.x || height < 0. || height > building.z-building.y) continue;
    travel = d;
    hit = vec4(across,height,building.z-building.y,building.w);
  }
  float horizon = max(0.,dot(ray.xy,vec2(-.8,.6))/max(.001,length(ray.xy)));
  // Low rays catch the warm strip along the horizon. Steeper reflected
  // rays see cool pavement and the specular streaks of the street lamps.
  float sunset = pow(horizon,8.);
  vec3 sky = mix(vec3(.36,.38,.42),vec3(.78,.66,.52),sunset);
  if (hit.z == 0.) {
    float low = smoothstep(-.82,.045,ray.z);
    vec3 pavement = vec3(.068,.07,.078);
    float strip = exp(-8.*abs(ray.z))*(.25+.75*sunset);
    return mix(pavement,sky,low) + vec3(1.,.72,.52)*strip*.54;
  }
  vec2 uv = hit.xy/vec2(3.6,3.5);
  vec2 cell = floor(uv);
  vec2 sash = abs(fract(uv)-.5);
  float pane = 1.-smoothstep(.33,.43,max(sash.x,sash.y));
  float light = hash(vec2(floor(cell.x*.5)+hit.w*23.,cell.y));
  vec3 reflected = mix(vec3(.07,.078,.092),vec3(.28,.31,.36),hit.y/hit.z);
  reflected += vec3(.10,.09,.08)*(1.-pane);
  reflected += vec3(.98,.84,.66)*smoothstep(.77,.82,light)*pane*.76;
  return mix(reflected,sky,smoothstep(45.,240.,travel)*.75);
}

void main() {
  vec3 point = (eye-toEye)*meters;
  vec3 view = normalize(toEye);
  vec3 normal = vec3(-sin(wall.w),cos(wall.w),0.);
  vec2 window = vec2(wall.x*panes,wall.y);
  vec2 pane = floor(window);
  vec2 local = fract(window);
  vec2 edge = min(local,1.-local);
  vec2 pixel = clamp(fwidth(window),.004,.35);
  float seam = 1.-smoothstep(.006,.014+pixel.x*.6,edge.x);
  float sill = 1.-smoothstep(.026,.038+pixel.y*.65,edge.y);
  float flare = pow(max(0.,1.-abs(dot(view,normal))),3.);
  float altitude = clamp(wall.y/wall.z,0.,1.);
  float variance = hash(pane)-.5;
  // Slight bowing in each insulated glass panel breaks the reflected
  // skyline at the spacers, while adjacent panes still line up.
  vec3 reflected = reflect(-view,normal);
  reflected.xy += vec2(normal.y,-normal.x)*(.019*variance+.009*sin(local.x*6.28));
  reflected.z += .013*cos(local.y*4.)+.014*variance;
  vec3 image = city(point, reflected);
  float shadow = shade();
  vec3 glass = mix(vec3(.055,.10,.16),vec3(.23,.38,.54),altitude)*tone.rgb;
  glass = mix(glass,image*mix(vec3(1.),tone.rgb,.4),.59+.25*flare-.2*tone.a);
  glass *= (.83+.26*altitude+.12*variance)*(1.-.26*shadow);
  float seed = hash(vec2(floor(wall.x*.5)+round(wall.w*17.),pane.y));
  float suite = hash(vec2(floor(wall.x),pane.y));
  float lobby = 1.-smoothstep(.7,1.1,wall.y);
  float occupied = smoothstep(.52,.62,.74*seed+.26*suite+.26*lobby);
  float detail = 1.-smoothstep(.09,.27,max(pixel.x,pixel.y));
  float blind = .94-.44*step(.78,suite);
  float opening = smoothstep(.1,.18,local.y)*(1.-smoothstep(blind-.04,blind,local.y));
  float stripe = .6+.4*cos(local.y*102.)*(1.-smoothstep(.013,.04,pixel.y));
  // Broad double-height lobby and warm light spilling from the brick bays.
  if (brickOffice) {
    lobby = 1.-smoothstep(1.8,2.,wall.y);
    occupied = max(occupied, .14+.74*lobby+.27*suite);
    blind = max(blind,.94);
    opening = smoothstep(.04,.1,local.y)*(1.-smoothstep(.87,.96,local.y));
  }
  // The glass return facing the court is the six-storey stair hall.
  // Its first two levels share a lobby with the arcaded wing.
  bool second = secondCourt.x != 0.;
  bool stair = second && distance(point.xy,secondCourt)<10.
                       && cos(wall.w) > .64 && sin(wall.w) < -.64;
  bool hall = second && (stair || wall.y < 2.);
  if (hall) {
    opening = 1.;
    occupied = stair ? .58 : .78;
  }
  vec4 level = floorLamps[clamp(int(wall.y),0,63)];
  // A company is open and this is not its floor: hardly anyone is in.
  if (level.a != 0. && level.a < .5) occupied *= .2;
  level.a = max(level.a,0.);
  occupied = max(occupied,level.a);
  // Edge on, glass mirrors the street and hides the room. It also keeps the
  // light in where this wall just clears the hand-drawn one before it.
  float facing = smoothstep(.09,.3,abs(dot(view,normal)));
  level.a *= facing;
  occupied *= facing;
  // Calibrated architectural interior Kelvin range (2800K warm ivory to 4000K neutral white)
  vec3 lamp = mix(vec3(1.,.82,.62), vec3(.94,.95,.98), smoothstep(.35,.95,seed));
  if (brickOffice) lamp = vec3(1.,.82,.60)*(1.18+.28*lobby);
  lamp *= 1.14+.18*lobby;
  lamp = mix(lamp,vec3(.92,.95,1.),level.a*.62);
  vec3 interior = lamp*(.48+.44*local.y);
  if (hall) {
    vec2 offset = vec2(dot(view.xy,vec2(normal.y,-normal.x)),-view.z);
    vec2 back = wall.xy + .74 * offset / max(.31,abs(dot(view,normal)));
    float trim = smoothstep(.02,.08,abs(fract(back.x * 2.)-.5));
    float strip = smoothstep(.81,.98,fract(back.y));
    interior = lamp * (.31 + .17 * trim + .23 * strip);
    if (stair) {
      float run = clamp((back.x-.24)*.66,0.,1.);
      float tread = floor(run * 24.) / 24.;
      float rise = fract(back.y - tread + .08);
      float rail = fract(back.y - run + .08);
      interior *= .49 + .34 * smoothstep(.22,.57,rise);
      interior += vec3(.8,.66,.44) * (1.-smoothstep(.025,.054,abs(rise-.08)));
      interior *= 1.-.43*(1.-smoothstep(.02,.06,abs(rail-.17)));
      interior += vec3(.44,.36,.29) * (1.-smoothstep(.012,.028,abs(rail-.32)));
    }
  } else if (opening*occupied*detail > .01) {
    vec3 suiteColor = room(wall.xy,view,normal,seed,max(pixel.y,pixel.x*.33),lamp);
    interior = mix(interior,suiteColor,detail);
  }
  glass = mix(glass,interior,occupied*opening*(.72+.16*variance));
  glass += vec3(.12,.12,.11)*stripe*step(blind,local.y);
  // Keep the interior and reflected skyline behind a lit floor. A narrow
  // strip beneath the ceiling traces the entire selected storey.
  // Market Street's deep stone lintels conceal the top of each window.
  float cove = 1.-smoothstep(.018,.042+pixel.y,abs(local.y-(market ? .775 : .87)));
  vec3 light = mix(level.rgb,vec3(1.),.14);
  vec3 glow = light*(.19+.16*opening+.08*variance);
  glass += level.a*(glow+.59*cove*light);
  if (market) {
    float sash = 1.-smoothstep(.006,.011+pixel.y,abs(local.y-.54));
    glass = mix(glass,vec3(.14,.11,.08),.85*sash*detail);
    glass += level.a*level.a*light*(.17+.19*cove);
    glass += vec3(.43,.27,.12)*lobby*opening;
  }
  vec3 trim = mix(vec3(.085,.13,.19),vec3(.51,.63,.75),.22+.52*altitude);
  trim = mix(trim,vec3(.10,.095,.09),tone.a)*(1.-.41*shadow);
  glass = mix(glass,trim,max(seam*.79*detail,sill*.88));
  glass += vec3(.085,.095,.105)*smoothstep(.88,1.,local.x)*(1.-seam);
  if (factorySash) {
    // Restored steel sash at 888 Brannan. Resolve the narrow muntins
    // through pixel coverage to avoid a crawling grid as the view rotates.
    vec2 grid = wall.xy*vec2(12.,7.);
    vec2 pitch = max(fwidth(grid),.001);
    vec2 edge = abs(fract(grid+.5)-.5);
    vec2 muntin = 1.-smoothstep(vec2(0.),pitch*.52+.042,edge);
    muntin *= 1.-smoothstep(.13,.76,pitch);
    glass = mix(glass,vec3(.055,.067,.081),max(muntin.x,muntin.y)*.92);
  }
  if (doubleSkin) {
    // The outer skin is suspended clear of the wall. The stainless clips
    // and splices slide across the interior mullions as the eye moves.
    float distance = max(abs(dot(view,normal)),.25);
    vec2 parallax = vec2(dot(view.xy,vec2(normal.y,-normal.x)),view.z);
    vec2 grid = window + parallax * vec2(.62,.22)/distance;
    vec2 joint = abs(fract(grid+.5)-.5);
    vec2 aa = max(fwidth(grid),.003);
    vec2 bar = 1.-smoothstep(vec2(0.),vec2(.016,.009)+aa*.5,joint);
    float clip = rect(joint,vec2(.064,.018),aa.y);
    vec3 green = image*vec3(.45,.93,.87)+vec3(.02,.16,.13);
    glass = mix(glass,green,(.28+.22*flare)*(1.-level.a));
    glass = mix(glass,vec3(.68,.81,.84),max(clip,.28*max(bar.x,bar.y))*detail);
  }
  if (quartz > .5) {
    vec2 reveal = edge-vec2(.22,.205);
    float surround = 1.-smoothstep(-pixel.y,pixel.y,min(reveal.x,reveal.y));
    glass *= .58+.42*smoothstep(0.,.06+pixel.y,min(reveal.x,reveal.y));
    glass = mix(glass,vec3(.82,.81,.78)*(.82-.25*shadow),surround);
  }
  // Gentle filmic shoulder rolloff prevents clipped orange/white highlights
  glass = mix(glass, (glass*(2.51*glass+.03))/(glass*(2.43*glass+.59)+.14), .35);
  color = vec4(glass,1.);
}`;

export function officeGlass(
  gl: WebGL2RenderingContext,
  sun: Sunlight,
  sites: Site[],
  compile: (
    gl: WebGL2RenderingContext,
    vs: string,
    fs: string,
    name: string,
  ) => WebGLProgram | undefined,
) {
  const program = compile(gl, glassVertex, glassFragment, "office reflections");
  if (!program) return;
  const location = (name: string) => gl.getUniformLocation(program, name);
  const projection = location("projection");
  const meters = location("meters");
  const eye = location("eye");
  const planes = location("segments[0]");
  const count = location("count");
  const tower = location("tower");
  const doubleSkin = location("doubleSkin");
  const brickOffice = location("brickOffice");
  const factorySash = location("factorySash");
  const market = location("market");
  const panes = location("panes");
  const tone = location("tone");
  let perBay = 3;
  let glazing = [1, 1, 1, 0];
  const secondCourt = location("secondCourt");
  let court: Point = [0, 0];
  let isMarket = false;
  let industrial = false;
  let isBrickOffice = false;
  let foundry = false;
  const levels = location("floorLamps[0]");
  const candidates = new Map<string, Plane>();
  let center: Point;
  let segments = new Float32Array();

  function add(ring: Point[], base: number, top: number) {
    if (top - base < 3) return;
    for (let i = 1; i < ring.length; i++) {
      const [x, y] = ring[i - 1];
      const dx = ring[i][0] - x;
      const dy = ring[i][1] - y;
      const length = Math.hypot(dx, dy);
      if (length < 3) continue;
      const u = dx / length;
      const v = dy / length;
      const ax = center[0] - x;
      const ay = center[1] - y;
      // A wall facing the office subtends a larger angle than a narrow
      // return. Favor broad, nearby walls when budgeting the ray tests.
      const t = Math.max(0, Math.min(length, ax * u + ay * v));
      const d = Math.hypot(ax - t * u, ay - t * v);
      if (d > 200) continue;
      const front = Math.abs(ax * v - ay * u) / Math.max(1, d);
      // Buffered city tiles can both include the same edge at a seam.
      const key = [x, y, dx, dy, base, top].map(Math.round).join(",");
      candidates.set(key, {
        distance: d / (0.2 + front) + 140 / length,
        data: [
          x,
          y,
          u,
          v,
          length,
          base,
          top,
          Math.abs(Math.sin(x * 0.41 + y * 0.37)),
        ],
      });
    }
  }

  return {
    add,
    begin(
      site: Site,
      local: (p: number[]) => Point,
      ground?: (lng: number, lat: number) => number,
    ) {
      foundry = foundrySquare.has(site.id);
      court = site.id === SECOND ? local([-122.397272, 37.78621]) : [0, 0];
      isBrickOffice = site.id === TOWNSEND || site.id === SECOND;
      industrial = site.id === BATTERY_WORKS;
      perBay = 3;
      glazing = [1, 1, 1, 0];
      if (!isDrawn(site.id) && !SCULPTED_MONUMENT_BUILDING_IDS.has(site.id)) {
        const { kind, glass } = character(site);
        perBay = rhythms[kind].per;
        industrial = kind === "loft";
        glazing = [
          (glass >> 16) / 107, ((glass >> 8) & 255) / 153, (glass & 255) / 192,
          curtains.has(kind) ? 0 : 1,
        ];
      }
      isMarket = site.id === PHELAN || site.id === MONADNOCK;
      center = local(site.center);
      candidates.clear();
      for (const neighbor of sites) {
        if (neighbor === site) continue;
        const [x, y] = local(neighbor.center);
        if (Math.hypot(center[0] - x, center[1] - y) > 300) continue;
        const polygons =
          neighbor.footprint.type === "Polygon"
            ? [neighbor.footprint.coordinates]
            : neighbor.footprint.coordinates;
        const parts =
          neighbor.massing ??
          polygons.map((polygon) => ({
            polygon,
            base: 0,
            top: facadeGrid(neighbor).height,
          }));
        for (const part of parts) {
          const height = ground?.(...polygonCentroid(part.polygon)) ?? 0;
          add(
            part.polygon[0].map(local),
            height + part.base,
            height + part.top,
          );
        }
      }
    },
    finish() {
      const nearby = [...candidates.values()].sort(
        (a, b) => a.distance - b.distance,
      );
      segments = new Float32Array(
        nearby.slice(0, capacity).flatMap((p) => p.data),
      );
      candidates.clear();
    },
    draw(
      matrix: Float32Array,
      mesh: SunMesh,
      range: {
        start: number;
        end: number;
        storey?: number;
        floors?: number;
      },
      camera: number[],
      lamps: Float32Array,
    ) {
      gl.useProgram(program);
      sun.bind?.(program, mesh);
      const source = range.storey ? sun.landmark() : mesh;
      gl.bindVertexArray(source.vao);
      gl.uniform4f(
        tower,
        source.origin.x - mesh.origin.x,
        source.origin.y - mesh.origin.y,
        range.storey ?? 0,
        range.floors ?? 0,
      );
      gl.uniformMatrix4fv(projection, false, matrix);
      gl.uniform1f(meters, mesh.scale);
      gl.uniform3fv(eye, camera);
      gl.uniform1i(count, segments.length / 8);
      if (segments.length) gl.uniform4fv(planes, segments);
      gl.uniform1i(doubleSkin, Number(foundry));
      gl.uniform1i(brickOffice, Number(isBrickOffice));
      gl.uniform2fv(secondCourt, court);
      gl.uniform1i(factorySash, Number(industrial));
      gl.uniform1i(market, Number(isMarket));
      gl.uniform1f(panes, perBay);
      gl.uniform4fv(tone, glazing);
      gl.uniform4fv(levels, lamps);
      gl.depthMask(true);
      gl.drawArrays(gl.TRIANGLES, range.start, range.end - range.start);
      gl.depthMask(false);
    },
    destroy() {
      gl.deleteProgram(program);
    },
  };
}
