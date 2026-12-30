import type { Site } from "./catalog";
import { carveWalls, notches } from "./carve";
import { character, curtains, isDrawn, rhythms, type Kind } from "./character";
import { joinCurves, joins, type Walls } from "./curves";
import { drawRanges, sunVertex, sunFragment, type SunMesh, type Sunlight } from "./sun";

const kinds = Object.keys(rhythms) as Kind[];
const is = (...names: Kind[]) =>
  "(" + names.map((name) => `kind == ${kinds.indexOf(name)}`).join(" || ") + ")";

// The offices' walls as they are built: brick, stone, precast concrete or
// glass, with the windows set back into them. Same mesh as the coloured city
// view (facades.ts), which it takes over from on the way down to the street.
const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 grid;   // bay, storey, total floors, wall angle
layout(location=2) in vec4 ink;
layout(location=3) in vec2 meta;   // state, total bays
layout(location=4) in float lift;
layout(location=5) in vec4 rhythm; // windows per bay, pier, sill, head
layout(location=6) in vec4 stone;  // rgb, kind
layout(location=7) in vec4 pane;   // rgb, depth in metres
layout(location=8) in vec4 plinth; // rgb, storeys
${sunVertex}
uniform mat4 projection;
uniform vec3 eye;
uniform vec3 glow[2];
out vec3 toEye;
out vec2 wall;
flat out vec4 frame;  // total floors, total bays, angle, how lit under the pointer
flat out vec4 look;
flat out vec3 skin;
flat out vec4 foot;
flat out vec4 tint;
flat out float quiet;
flat out int kind;
void main() {
  vec3 p = vec3(position.xy, position.z+lift);
  ray = projectSun(p);
  // The chosen building is drawn floor by floor elsewhere.
  gl_Position = meta.x > .5 ? vec4(2.,2.,2.,1.) : projection * vec4(p,1.);
  gl_Position.z -= .00004 * gl_Position.w;
  toEye = eye - p;
  wall = grid.xy;
  frame = vec4(grid.z, meta.y, grid.w, 0.);
  for (int i = 0; i < 2; i++)
    if (float(gl_VertexID) >= glow[i].x && float(gl_VertexID) < glow[i].y) frame.w = glow[i].z;
  look = rhythm;
  skin = stone.rgb*stone.rgb;
  foot = vec4(plinth.rgb*plinth.rgb, plinth.a*255.);
  kind = int(stone.a*255.+.5);
  tint = vec4(pane.rgb*pane.rgb, pane.a);
  quiet = 1.-step(.6,ink.a);
}`;

const fragment = `#version 300 es
precision highp float;
${sunFragment}
in vec3 toEye;
in vec2 wall;
flat in vec4 frame;
flat in vec4 look;
flat in vec3 skin;
flat in vec4 foot;
flat in vec4 tint;
flat in float quiet;
flat in int kind;
uniform float fade;
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(p.xyx*vec3(.1031,.103,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
// How much of a pixel w wide falls between a and b of each repeat. Exact at
// any distance, so a far wall settles to its true mix of stone and glass.
float covered(float x, float a, float b, float w) {
  if (b <= a) return 0.;
  float hi = x+.5*w, lo = x-.5*w;
  return clamp((floor(hi)*(b-a)+clamp(fract(hi),a,b)-floor(lo)*(b-a)-clamp(fract(lo),a,b))/w,0.,1.);
}
float line(float x, float width, float w) {
  return covered(x+width*.5,0.,width,w);
}

void main() {
  float floors = frame.x;
  vec3 body = wall.y < foot.w ? foot.rgb : skin;
  vec3 view = normalize(toEye);
  vec2 along = vec2(cos(frame.z),sin(frame.z));
  vec3 normal = vec3(-along.y,along.x,0.);
  if (dot(normal,view) < 0.) normal = -normal;
  float facing = max(dot(normal,view),.1);

  // Shops and lobbies: one tall opening to each bay at the street.
  bool bowed = ${is("bowed")};
  // The glazed stair halls that front Third Street.
  bool stairs = ${is("commons")} && normal.x < -.55;
  bool crate = ${is("crate")}, tilted = ${is("tilted")}, shingle = ${is("shingle")};
  // An arcade takes two storeys, and so do the Hartford's lobby and the
  // portals at 222 Second. The lobby at 350 Mission takes four.
  float rise = tilted ? 4. : bowed || crate || shingle ? 2. : 1.;
  bool street = wall.y < rise && floors > 2. && !${is("stucco")} && !stairs;
  if (!street) rise = 1.;
  float per = street ? 1. : look.x;
  vec2 low = street ? vec2(.09,.05) : vec2(look.y*.5,look.z);
  vec2 high = street ? vec2(.91,.86) : vec2(1.-look.y*.5,look.w);
  if (${is("commons")} && !stairs && !street) low.y = .17;
  if (street && tilted) high.y = .965;
  if (street && shingle) high.y = .8;
  bool grooved = ${is("grooved")}, basalt = ${is("basalt")};
  float depth = tint.a*(street ? 1.3 : 1.);
  vec2 size = vec2(4.2/per,3.8*rise);
  vec2 p = vec2(wall.x*per,wall.y/rise);
  vec2 w = clamp(fwidth(wall)*vec2(per,1./rise),.0005,1.);

  if (basalt && !street) {
    // Uprights that widen or narrow over each storey, by turns: a sawtooth.
    float tooth = (fract(p.y)-.5)*(1.-smoothstep(.3,.9,w.y));
    float leaning = mod(floor(p.x+.5),2.)*2.-1.;
    low.x += .16*tooth*leaning;
    high.x += .16*tooth*leaning;
  }

  // Follow the sight line in to the plane of the glass. What misses it hits
  // the side of the opening.
  vec2 slide = -vec2(dot(view.xy,along),view.z)/facing*depth/size;
  float open = covered(p.x,low.x,high.x,w.x)*covered(p.y,low.y,high.y,w.y);
  vec2 lo = clamp(low-slide,low,high), hi = clamp(high-slide,low,high);
  float seen = min(open,covered(p.x,lo.x,hi.x,w.x)*covered(p.y,lo.y,hi.y,w.y));
  float sill = slide.y < 0. ? covered(p.y,low.y,lo.y,w.y)*covered(p.x,low.x,high.x,w.x) : 0.;

  bool curtain = ${is(...curtains)};
  // A rounded corner, or a return too narrow for a window: plain wall.
  if (frame.y < .5 && !curtain) open = seen = sill = 0.;

  if (bowed) {
    float x = fract(p.x);
    if (street) {
      // Each opening ends in a round arch.
      vec2 up = vec2((x-.5)*4.2,max(0.,p.y-.63)*7.6);
      float arch = 1.-smoothstep(-.5,.5,(length(up)-1.72)/max(w.x*4.2,.02));
      open *= arch;
      seen *= arch;
    } else {
      // Round columns, and between them a window in three leaves that stands out.
      float half_ = look.y*.5;
      float turn = x < half_ ? x/half_ : x > 1.-half_ ? (x-1.)/half_ : 0.;
      float leaf = (x-half_)/(1.-look.y);
      if (turn == 0.) turn = leaf < .25 ? -.62 : leaf > .75 ? .62 : 0.;
      else turn = 1.5*turn/sqrt(1.15-turn*turn);
      turn *= 1.-smoothstep(.1,.3,w.x);
      normal = normalize(normal+vec3(along,0.)*turn);
    }
  }

  if (${is("serrated")} && frame.y > 1.5)
    // Long walls fold as the short ones of the outline do.
    normal = normalize(normal+vec3(along,0.)*(fract(p.x) < .5 ? -.55 : .55)*(1.-smoothstep(.2,.5,w.x)));
  // What stands out from the glass hides a strip of the pane beside it.
  float lean = 0., proud = 0.;
  if (tilted && !street) {
    // Panes tip up and down by turns, so each storey folds against the next.
    vec2 pane_ = floor(p);
    lean = (mod(pane_.x+pane_.y,2.)*2.-1.)*(1.-smoothstep(.35,.95,max(w.x,w.y)));
    float y = fract(p.y);
    proud = .6*max(0.,lean > 0. ? 1.-2.*y : 2.*y-1.);
    normal = normalize(normal+vec3(0.,0.,.16*lean));
  }
  // Each pane laps the one below, and leans out over it.
  if (shingle && !street)
    normal = normalize(normal+vec3(along*.09*(hash(floor(p))-.5),.5*(fract(p.y)-.4)*(1.-smoothstep(.3,.8,w.y))));
  if (${is("finned")} && !street && normal.x < -.3 && normal.y < -.3) proud = .75;
  float across = dot(view.xy,along)/facing;
  float strip = min(1.,proud*abs(across)/size.x);
  float flank = strip <= 0. ? 0. : across > 0. ? covered(p.x,1.-strip,1.,w.x) : covered(p.x,0.,strip,w.x);

  // Light: the low sun in the southwest, the sky, and the street below.
  float sunDot = max(0.,dot(normal.xy,vec2(-.786,.618)));
  float shadow = (sunDot > 0. || flank > 0.) ? shade() : 0.;
  float sun = sunDot*(1.-shadow);
  float height = clamp(wall.y/floors,0.,1.);
  vec3 sky = vec3(.235,.275,.35)*(.60+.40*height);
  vec3 light = sky+vec3(.90,.77,.62)*sun*.86+vec3(.05,.035,.02)*exp(-wall.y*1.6);

  // The wall itself.
  vec2 metres = vec2(wall.x*4.2,wall.y*3.8);
  float grain = noise(metres*vec2(.23,.11))*.6+noise(metres*1.7)*.4;
  vec3 stone = body*(.86+.28*grain);
  // Rain leaves a wall darker below its sills and its cornice.
  float streak = noise(vec2(metres.x*2.3,metres.y*.16));
  stone *= 1.-.16*smoothstep(.45,.9,streak);
  float near = 1.-smoothstep(.02,.09,w.y);
  bool old = ${is("loft", "palazzo")};
  if ((old || ${is("serrated")}) && body.r > body.b*1.9) {
    vec2 brick = metres/vec2(.42,.17);
    brick.x += .5*mod(floor(brick.y),2.);
    vec2 bw = max(fwidth(metres)/vec2(.42,.17),.001);
    float fine = 1.-smoothstep(.3,1.,max(bw.x,bw.y));
    float mortar = max(line(brick.x,.07,bw.x),line(brick.y,.16,bw.y));
    stone *= 1.+fine*(.34*hash(floor(brick))-.17);
    stone = mix(stone,vec3(.30,.27,.24),mortar*fine*.5);
  }
  if (${is("palazzo", "granite", "frame", "piers", "bowed", "serrated", "crate", "grooved")}) {
    // Joints between the blocks or panels, deeper on a rusticated base.
    float base = ${is("palazzo")} ? 1.-step(max(2.,foot.w),wall.y) : 0.;
    float course = line(wall.y*(base > 0. ? 5. : 1.),base > 0. ? .12 : .02,w.y*(base > 0. ? 5. : 1.));
    float joint = line(p.x,.025,w.x);
    stone *= 1.-(.18+.3*base)*course*(1.-smoothstep(.1,.5,w.y*5.))-.14*joint*near;
  }
  if (${is("piers", "fins")}) {
    // The uprights run clear to the top; the panels between them are set back.
    float upright = 1.-covered(p.x,low.x,high.x,w.x);
    stone *= mix(.56,1.06,upright);
  }
  if (grooved) {
    // Granite uprights, a deep groove down the middle of each.
    stone *= 1.-.62*line(p.x,.085,w.x)-.1*line(p.x,.2,w.x);
  }
  if (basalt && !street) {
    // Each has a face to either side of its nose, one of them in shade.
    float near_ = 1.-smoothstep(.2,.6,w.x), side_ = fract(p.x+.5)-.5;
    stone *= 1.+near_*(side_*normal.y > 0. ? .06 : -.2)*covered(p.y,0.,high.y,w.y);
  }
  if (${is("ribbon")}) stone *= 1.-.2*line(wall.x,.012,w.x/per)*near;
  vec3 wallLight = light;
  if (old) {
    // String courses over the base and under the top floors, then the cornice.
    float belt = foot.w > 0. ? foot.w : min(2.,floors-1.);
    float band = max(1.-smoothstep(.05,.07+w.y,abs(wall.y-belt-.02)),
                     ${is("palazzo")} ? 1.-smoothstep(.05,.07+w.y,abs(wall.y-floors+2.02)) : 0.);
    float top = floors-wall.y;
    float cornice = 1.-smoothstep(.17,.17+w.y,top);
    stone = mix(stone,min(body*1.25+.06,vec3(.9)),max(band,cornice)*.8);
    // Its shadow, and the ledges'.
    wallLight *= 1.-.52*smoothstep(.17,.2,top)*(1.-smoothstep(.2,.5,top));
    if (wall.y < 2. && wall.y > 1.) wallLight *= 1.-.3*smoothstep(.72,.93,fract(wall.y));
  }
  // Dentils and corners take a sharper edge.
  float corner = min(wall.x,frame.y-wall.x)*4.2;
  if (${is("palazzo", "loft")}) stone *= 1.+.10*(1.-smoothstep(.8,.9+w.x*4.2,corner));
  vec3 outside = stone*wallLight;

  // Glass: the sky and the block opposite, and the rooms behind it.
  vec2 q = p+slide;
  vec2 cell = floor(q);
  vec2 inside = clamp((fract(q)-low)/(high-low),0.,1.);
  float sharp = 1.-smoothstep(.16,.5,max(w.x,w.y));
  // A window that straddles two edges of a curve is one window.
  float seed = frame.x*.37+(fract(frame.y) > .05 ? floor(frame.y*97.) : floor(frame.z*13.+.5));
  float own = mix(.5,hash(cell+seed),sharp);
  vec3 mirror = reflect(-view,normal);
  mirror.xy += (own-.5)*.05*sharp;
  float up = smoothstep(-.35,.5,mirror.z+.55*height-.2);
  float azimuth = atan(mirror.y,mirror.x)*5.;
  float roofs = .16+.34*hash(vec2(floor(azimuth),seed));
  float block = smoothstep(roofs-.05,roofs+.05,height+.42*mirror.z+.08);
  float west = pow(max(0.,dot(normalize(mirror.xy+1e-4),vec2(-.786,.618))),6.);
  vec3 heaven = mix(vec3(.34,.36,.41),vec3(.13,.16,.22),smoothstep(.0,.8,mirror.z+.2));
  heaven += vec3(.62,.36,.16)*west*(1.-smoothstep(.05,.7,abs(mirror.z)));
  vec3 image = mix(vec3(.035,.04,.05)+.035*hash(vec2(floor(azimuth*3.),floor(height*floors*.7))),heaven,block*up);
  float fresnel = .16+.84*pow(1.-facing,4.);
  // The ones that look up hold the sky; the ones that look down, the street.
  image *= 1.+.36*lean;
  image += vec3(.07,.09,.118)*max(0.,lean)*(.5+.5*height);
  // A ripple of sky runs along the head of every storey.
  if (shingle && !street) image += vec3(.11,.13,.16)*smoothstep(.5,.95,fract(p.y))*(1.-smoothstep(.3,.8,w.y));
  vec3 glass = tint.rgb*(.10+.16*height)+image*mix(tint.rgb*1.6,vec3(1.),.45)*(curtain ? .5+.5*fresnel : .22+.7*fresnel);
  glass *= 1.-.3*shadow;

  // Suites light up together. At dusk a third of them are still in.
  float suite = hash(vec2(floor(cell.x*.34)+seed,cell.y));
  float in_ = smoothstep(.68,.76,suite*.72+own*.28);
  float shut = step(.74,hash(cell.yx+seed*3.1));
  float blind = 1.-.55*shut*hash(cell+7.);
  vec3 warm = mix(vec3(1.,.83,.64),vec3(.93,.95,.98),smoothstep(.42,.92,suite*7.-floor(suite*7.)));
  // Ceiling lights run back into the room, over a darker floor.
  float back = inside.y+.5*slide.y;
  float room = .34+.62*smoothstep(.1,.95,inside.y);
  float strips = covered(q.x*2.+slide.x*3.,.3,.7,max(w.x*2.,.02))*smoothstep(.70,.78,inside.y)*(1.-smoothstep(.93,.98,inside.y));
  float desks = step(inside.y,.24+.1*hash(vec2(floor(q.x*3.),cell.y)));
  vec3 lit = warm*(room+.7*strips*sharp)*(1.-.55*desks*sharp);
  vec3 dim = warm*.035;
  float on = mix(.17,in_,sharp);
  if (street) { on = .82; lit = vec3(1.,.72,.44)*(.42+.4*inside.y); }
  vec3 shade_ = mix(vec3(.30,.28,.25),vec3(.52,.44,.34),on)*(light*.8+.06);
  vec3 behind = mix(dim,lit*.86,on);
  behind = mix(shade_*.8,behind,1.-smoothstep(blind-.02,blind+.02,inside.y)*sharp*(street ? 0. : 1.));
  glass += behind*(1.-.55*fresnel);

  if (stairs) {
    // Clear glass, then flights of stairs, then the landings behind them.
    // Storeys here are 4.5 m. Follow the sight line in to each in turn.
    vec2 go = -vec2(dot(view.xy,along),view.z/4.5)/facing;
    vec2 at = vec2(wall.x*4.2,wall.y);
    vec2 px = clamp(fwidth(at),.001,2.);
    float fine = 1.-smoothstep(.12,.45,px.y);
    vec2 far = at+go*5.4;
    float level = fract(far.y);
    float panel = hash(vec2(floor(far.x/8.4),floor(far.y)+seed));
    // Light gathers under each ceiling and thins out toward the floor.
    vec3 hall = vec3(.98,.70,.43)*(.035+.30*level*level*level)*(.45+.75*panel);
    hall += vec3(1.,.82,.58)*.8*covered(far.y,.86,.90,px.y)*step(.25,panel);
    hall = mix(hall,vec3(.03,.032,.038),covered(far.y+.05,0.,.1,px.y));
    // People on the landings.
    vec2 near_ = at+go*3.4;
    float who = hash(vec2(floor(near_.x/1.7),floor(near_.y)*3.7+seed));
    vec2 body_ = vec2(fract(near_.x/1.7)*1.7-.4-who,fract(near_.y)*4.5);
    float person = step(.72,who)*(1.-smoothstep(.17,.24+px.x,abs(body_.x)))*(1.-smoothstep(1.45,1.7,body_.y));
    hall = mix(hall,vec3(.07,.065,.07),person*fine*.85);
    // One flight to a storey, back and forth, with a few left out.
    vec2 on_ = at+go*1.5;
    float run = on_.x/12.6;
    float turn_ = mod(floor(on_.y)+floor(run),2.);
    float x = clamp((fract(run)-.14)/.72,0.,1.);
    float climb = turn_ > .5 ? x : 1.-x;
    float there = step(.24,hash(vec2(floor(run)*5.+seed,floor(on_.y))))*step(1.,on_.y+.0)
      *step(.001,x)*step(x,.999)*step(on_.y,floors-1.);
    float over = fract(on_.y)-climb;
    float edge = max(px.y+px.x*.12,.004);
    float flight = 1.-smoothstep(.062,.062+edge,abs(over+.035));
    float guard = smoothstep(0.,edge,over)*(1.-smoothstep(.22,.22+edge,over));
    float rail = 1.-smoothstep(.008,.008+edge,abs(over-.225));
    hall = mix(hall,hall*.7+vec3(.03,.04,.045),guard*there);
    hall = mix(hall,body*vec3(1.5,1.35,1.2)*(.55+.5*smoothstep(-.03,.02,over)),max(flight,rail*.7*fine)*there);
    glass = hall*(1.-.5*fresnel)+tint.rgb*light*.06+image*(.3+.8*fresnel);
  }

  if (street && (tilted || shingle)) {
    // One tall room behind clear glass: follow the sight line to whatever it
    // meets first, the floor, the ceiling or the back wall.
    float top = 3.8*rise*high.y;
    vec2 at = vec2(wall.x*4.2,wall.y*3.8);
    vec2 go = -vec2(dot(view.xy,along),view.z)/facing;
    float far = tilted ? 10. : 7.;
    float t = far;
    if (go.y < 0.) t = min(t,at.y/-go.y);
    if (go.y > 0.) t = min(t,max(0.,top-at.y)/go.y);
    vec2 b = at+go*t;
    vec2 bw = max(fwidth(at),.01);
    vec3 hall;
    if (t < far && go.y < 0.) {
      hall = vec3(.44,.40,.35)*(.24+.22*t/far)*(1.-.2*line(b.x/1.5,.03,bw.x/1.5));
    } else if (t < far) {
      hall = vec3(.62,.5,.36)*(.55+.9*covered(b.x/2.1,.3,.7,bw.x)*step(.3,fract(t/2.6)));
    } else if (tilted) {
      hall = vec3(.42,.33,.24)*(.24+.44*b.y/top)*(1.-.22*line(b.x/2.4,.03,bw.x/2.4));
      // A video wall twelve metres wide plays slow drifts of colour to the street.
      vec2 screen = vec2(b.x-frame.y*2.1,b.y-top*.52);
      if (normal.x > .3) {
        float drift = noise(b*.32+3.*noise(b*.17+4.)+7.);
        float fleck = noise(b*1.3+5.*drift);
        vec3 art = mix(vec3(.16,.2,.34),vec3(.88,.62,.56),smoothstep(.25,.8,drift));
        art = mix(art,vec3(.93,.9,.88),smoothstep(.55,.95,fleck*drift*1.6));
        hall = mix(hall,art,step(abs(screen.x),6.1)*step(abs(screen.y),top*.32));
      }
      // The mezzanine crosses the room halfway up.
      hall = mix(hall,vec3(.62,.54,.42)*.62,step(abs(b.y-4.6),.25)*step(6.4,abs(screen.x)));
    } else {
      float board = hash(vec2(floor(b.x/.62),1.));
      hall = vec3(.60,.35,.17)*(.3+.2*board+.32*b.y/top);
    }
    // Columns, and people on their way through, stand nearer than the wall.
    vec2 c = at+go*min(t,far*.55);
    if (t >= far*.55 || go.y > 0.) {
      float x = abs(fract(c.x/8.4)-.5)*8.4;
      float column = 1.-smoothstep(.42,.42+bw.x,x);
      hall = mix(hall,vec3(.40,.37,.33)*(.4+.4*c.y/top)*(1.2-1.2*x),column);
    }
    vec2 d = at+go*far*.3;
    float who = hash(vec2(floor(d.x/2.3),seed+3.));
    float body_ = abs(fract(d.x/2.3)*2.3-.5-who*1.2);
    float person = step(.62,who)*step(0.,d.y)*max(
      (1.-smoothstep(.17,.17+bw.x,body_))*(1.-smoothstep(1.4,1.46+bw.y,d.y)),
      1.-smoothstep(.11,.11+bw.x,length(vec2(body_,d.y-1.6))));
    hall = mix(hall,vec3(.045,.045,.055),person*.9);
    glass = hall*(.85+.25*(1.-fresnel))+image*(.1+.8*fresnel);
  }

  // Sash and mullions.
  vec3 metal = curtain ? body*(light*.9+.03) : vec3(.05,.052,.055)*(light*2.+.3);
  vec2 iw = w/(high-low);
  float bars;
  if (street) bars = max(line(inside.x*3.,.07,iw.x*3.),line(inside.y+.24,.035,iw.y));
  else if (${is("loft")}) bars = max(line(inside.x*5.,.13,iw.x*5.),line(inside.y*4.,.10,iw.y*4.));
  else if (${is("palazzo", "stucco")}) { bars = max(line(inside.y+.48,.055,iw.y),line(inside.x,.07,iw.x)); metal *= ${is("stucco")} ? 7. : 2.2; }
  else if (bowed) bars = max(line(inside.x-.25,.045,iw.x),line(inside.x-.75,.045,iw.x));
  else bars = line(inside.x,.05,iw.x);
  glass = mix(glass,metal,clamp(bars,0.,1.)*.92);

  if (curtain) {
    // No wall at all: tinted panels hide the floors between thin fins.
    float fin = 1.-covered(p.x,low.x,high.x,w.x);
    vec3 panel = tint.rgb*(light*.34+.02)+image*(.24+.5*fresnel);
    outside = mix(panel,metal*1.15,fin);
    outside = mix(outside,metal,line(p.y-low.y,.03,w.y)*.7);
  }
  if (grooved && !street) {
    // Between them the floors are hidden behind dark green glass, trimmed in metal.
    vec3 panel = tint.rgb*(light*.17+.012)+image*(.1+.35*fresnel);
    panel = mix(panel,vec3(.34,.37,.38)*(light+.05),line(p.y-low.y,.035,w.y)*.85);
    outside = mix(outside,panel,covered(p.x,low.x,high.x,w.x));
  }
  vec3 side = (curtain ? metal : stone)*mix(light*.5,light*.94+.05,sill/max(open,.001));
  vec3 rgb = outside*(1.-open)+side*max(0.,open-seen)+glass*seen;

  if (shingle && !street) {
    // The lap: a bright lip, and the shadow under it on the pane below.
    float y = fract(p.y);
    rgb *= 1.-.75*(1.-smoothstep(.03,.12+w.y,1.-y))*(1.-smoothstep(.4,1.,w.y));
    rgb = mix(rgb,metal*1.5,line(p.y,.035,w.y)*.8);
  }
  if (flank > 0.) {
    float side_ = across > 0. ? 1. : -1.;
    vec3 fin = body*(sky*.95+vec3(.9,.77,.62)*max(0.,dot(along*side_,vec2(-.786,.618)))*(1.-shadow)*.8+.02);
    rgb = mix(rgb,fin,flank);
  }

  // The parapet, and the street's own shadow at the foot of the wall.
  rgb *= mix(.66,1.,smoothstep(0.,.9,wall.y));
  rgb += (rgb*.45+behind*seen*.5+.012)*frame.w;
  // Another building is the subject: keep the street, turn it down.
  if (quiet > 0.) rgb = mix(vec3(dot(rgb,vec3(.3,.5,.2))),rgb,.6)*.42;
  rgb = pow(max(rgb,0.),vec3(1./2.05));
  color = vec4(rgb,1.)*fade;
}`;

export { tuckBodies } from "./tuck";

type Range = { site: Site; start: number; end: number };

export function fronts(
  gl: WebGL2RenderingContext,
  ranges: Range[],
  mesh: Walls,
  /** The city view's buffers: walls, ink, state, terrain lift. */
  [geometry, ink, meta, lift]: (WebGLBuffer | null)[],
  sun: Sunlight,
  compile: (gl: WebGL2RenderingContext, vs: string, fs: string, name: string) => WebGLProgram | undefined,
) {
  const program = compile(gl, vertex, fragment, "fronts");
  if (!program) return;
  const count = mesh.meta.length / 2;
  const rhythm = new Float32Array(4 * count);
  const paint = new Uint8Array(12 * count);
  const mutated: [number, number][] = [];
  for (const { site, start, end } of ranges) {
    const { kind, wall, glass, base = [0, 0] } = character(site);
    const { per, pier, sill, head, depth } = rhythms[kind];
    const w0 = wall >> 16, w1 = (wall >> 8) & 255, w2 = wall & 255;
    const ki = kinds.indexOf(kind);
    const g0 = glass >> 16, g1 = (glass >> 8) & 255, g2 = glass & 255;
    const gd = Math.round(depth * 255);
    const b0 = base[0] >> 16, b1 = (base[0] >> 8) & 255, b2 = base[0] & 255, b3 = base[1];
    let dirty = false;
    if (joins(kind) && !isDrawn(site.id) && joinCurves(mesh, start, end)) {
      dirty = true;
    }
    if (notches[site.id]) {
      carveWalls(mesh, start, end, notches[site.id]);
      dirty = true;
    }
    if (dirty && end > start) {
      const prev = mutated[mutated.length - 1];
      if (prev && prev[1] === start) prev[1] = end;
      else mutated.push([start, end]);
    }
    for (let i = start; i < end; i++) {
      const r = 4 * i;
      rhythm[r] = per;
      rhythm[r + 1] = pier;
      rhythm[r + 2] = sill;
      rhythm[r + 3] = head;
      const p = 12 * i;
      paint[p] = w0;
      paint[p + 1] = w1;
      paint[p + 2] = w2;
      paint[p + 3] = ki;
      paint[p + 4] = g0;
      paint[p + 5] = g1;
      paint[p + 6] = g2;
      paint[p + 7] = gd;
      paint[p + 8] = b0;
      paint[p + 9] = b1;
      paint[p + 10] = b2;
      paint[p + 11] = b3;
    }
  }
  if (mutated.length) {
    // Patch only actually curved/notched ranges; coalesce to one bufferData if scattered.
    gl.bindBuffer(gl.ARRAY_BUFFER, geometry);
    if (mutated.length > 24) {
      gl.bufferData(gl.ARRAY_BUFFER, mesh.grid, gl.STATIC_DRAW);
    } else {
      for (const [s, e] of mutated)
        gl.bufferSubData(gl.ARRAY_BUFFER, s * 28, mesh.grid.subarray(s * 7, e * 7));
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, meta);
    if (mutated.length > 24) {
      gl.bufferData(gl.ARRAY_BUFFER, mesh.meta, gl.DYNAMIC_DRAW);
    } else {
      for (const [s, e] of mutated)
        gl.bufferSubData(gl.ARRAY_BUFFER, s * 8, mesh.meta.subarray(s * 2, e * 2));
    }
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const attribute = (
    slot: number, buffer: WebGLBuffer | null, size: number, type: number, stride = 0, offset = 0,
  ) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(slot, size, type, type === gl.UNSIGNED_BYTE, stride, offset);
    gl.enableVertexAttribArray(slot);
  };
  attribute(0, geometry, 3, gl.FLOAT, 28);
  attribute(1, geometry, 4, gl.FLOAT, 28, 12);
  attribute(2, ink, 4, gl.UNSIGNED_BYTE);
  attribute(3, meta, 2, gl.FLOAT);
  attribute(4, lift, 1, gl.FLOAT);
  const rhythmBuffer = gl.createBuffer();
  const paintBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, rhythmBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, rhythm, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, paintBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, paint, gl.STATIC_DRAW);
  attribute(5, rhythmBuffer, 4, gl.FLOAT);
  for (const k of [0, 1, 2]) attribute(6 + k, paintBuffer, 4, gl.UNSIGNED_BYTE, 12, 4 * k);
  gl.bindVertexArray(null);
  const at = Object.fromEntries(
    ["projection", "eye", "glow[0]", "fade"].map((name) => [name, gl.getUniformLocation(program, name)]),
  );
  return {
    draw(matrix: Float32Array, sunMesh: SunMesh, eye: number[], glow: Float32Array, fade: number) {
      gl.useProgram(program);
      sun.bind?.(program, sunMesh);
      gl.uniformMatrix4fv(at.projection, false, matrix);
      gl.uniform3fv(at.eye, eye);
      gl.uniform3fv(at["glow[0]"], glow);
      gl.uniform1f(at.fade, fade);
      gl.bindVertexArray(vao);
      if (sunMesh.ranges?.length) drawRanges(gl, matrix, sunMesh.ranges);
      else gl.drawArrays(gl.TRIANGLES, 0, count);
      gl.bindVertexArray(null);
    },
    destroy() {
      gl.deleteProgram(program);
      gl.deleteVertexArray(vao);
      gl.deleteBuffer(rhythmBuffer);
      gl.deleteBuffer(paintBuffer);
    },
  };
}
