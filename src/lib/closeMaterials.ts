/**
 * The rest of the landmark shader (solidFrag in landmarks3d.ts): materials
 * that only models near street level wear. They load with the first of those
 * models, so the opening view neither downloads nor compiles them.
 */
export const helpers = `// glsl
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
`;

/** The surf round Alcatraz, which is drawn before any light is worked out. */
export const surf = `// glsl
  if (mat == 52) {
    // Between the pickets there is nothing, until they are too fine to tell.
    float blur = fwidth(pos.x);
    if (abs(fract(pos.x/.3)-.5) < .37*(1.-smoothstep(.06,.26,blur))) discard;
  } else if (mat == 53) {
    // The mesh up close; further off, a share of the pixels stands for it.
    vec2 gap = abs(fract(pos.xy/.5)-.5);
    float blur = max(fwidth(pos.x),fwidth(pos.y));
    vec2 at = floor(gl_FragCoord.xy);
    if (blur < .1 ? max(gap.x,gap.y) < .43 : mod(at.x+2.*at.y,5.) > .5) discard;
  }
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
`;

export const close = `// glsl
  if (mat == 10 && pos.y > 18.4 && abs(pos.x+1.1) < 3.6 && pos.z > 284. && N.z < .5) {
    // Salesforce Tower's vertical facet, nine storeys cut upright into the
    // leaning crown. Follow the eye through the opening to the wall behind.
    vec3 ray = -vec3(mat2(.766,-.6428,.6428,.766)*viewDir.xy,viewDir.z);
    vec3 at = vec3(pos.x+1.1,pos.y-18.3,pos.z-284.);
    float back = at.y/max(-ray.y,.02);
    float side = (3.3-at.x*sign(ray.x))/max(abs(ray.x),.001);
    float sill = ray.z<0. ? -at.z/ray.z : 1e5;
    float far = min(back,min(side,sill));
    vec3 hit = at+far*ray;
    // Light rises from the sill and leaves the reveals darker than the back.
    float glowing = .2+.3*exp(-hit.z*.05);
    // The crown's own colours, warm low and blue high, tint the glass.
    vec3 warm = mix(vec3(.78,.83,.92),mix(vec3(1.,.7,.54),vec3(.66,.7,.95),smoothstep(4.,38.,hit.z)),uColorMix);
    float storey = seam(hit.z/4.667,.035);
    if (far==side) lit = warm*glowing*(.3+.25*exp(-hit.y));
    else if (far==sill) lit = warm*.5;
    else lit = warm*glowing*(1.-.4*max(storey,seam(hit.x/1.65,.03)));
    // A pale frame holds the edge of the cut.
    lit = mix(lit,vec3(.4,.41,.43),step(3.3,abs(at.x)));
  } else if (mat == 47) {
    // The Golden Gate at night: six lanes under amber lamps on both kerbs,
    // a pair every 45.72 m where goldenGate.ts stands its posts.
    float y = pos.y/3.1+3.;
    float footprint = length(fwidth(pos.xy));
    lit = vec3(.09,.1,.118)+vec3(.3)*seam(y,.028)*seam(pos.x/12.,.16);
    float mast = length(vec2((fract(pos.x/45.72)-.5)*45.72,abs(pos.y)-6.6));
    lit += vec3(1.,.55,.2)*(.06+.62*exp(-mast*.15));
    lit = mix(lit,vec3(.62,.3,.12),smoothstep(3.,15.,footprint));
  } else if (mat == 52 || mat == 53) {
    lit = albedo*(.36+.5*diffKey+.24*diffFill);
  } else if (mat == 41) {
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
  } else if (mat == 12) {
    // The Ferry Building's four dials run from 0 to 7 m along their wall; the highest are 33 New Montgomery's.
    bool ferry = pos.y>0. && pos.z<90.;
    vec2 clock = ferry ? vec2(38.,3.5) : pos.z>90. ? vec2(102.55,2.7) : pos.z>36. ? vec2(40.,2.4) :
      pos.z>20. ? vec2(29.6,1.22) : vec2(10.7,.457);
    vec2 dial = vec2(ferry ? pos.x-3.5 : pos.x,pos.z-clock.x)/clock.y;
    float radius = length(dial);
    if(radius > 1.) discard;
    float tick = seam(atan(dial.x,dial.y)*1.90986,.065)*smoothstep(.65,.72,radius);
    float ink = max(max(hand(dial,clockAngles.x,.5),hand(dial,clockAngles.y,.76)),
                    max(tick,smoothstep(.87,.94,radius)));
    lit = mix(albedo,vec3(.11,.09,.075),ink);
  } else if (mat == 31) {
    // Shielded floodlights at the base of the granite columns.
    float falloff = exp(-max(0.,pos.z-8.)*.10);
    vec3 amber = mix(vec3(.57,.63,.72),vec3(1.,.74,.39),uColorMix);
    lit = albedo*(.46+.46*diffKey+.24*diffFill-.13*seam(pos.z,.036));
    lit += amber*(.14+.36*falloff)*sideFactor;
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
  } else if (mat == 23) {
    // Native grasses darken in the valleys beneath the two large hills.
    float hill = smoothstep(11.6,21.4,wallV);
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
    // Glass given a warm colour belongs to a lobby, which has one light in it.
    room = mix(room,.8+.2*room,step(.85,vColor.r));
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
  } else if (mat == 50) {
    // Mosaic: the tones of single tiles up close, of patches further off.
    vec2 tile = vec2(wallU,pos.z)*39.37;
    float far = max(fwidth(tile.x),fwidth(tile.y)), tone = 0.;
    for (int i = 0; i < 5; i++) {
      float size = float(1 << (2*i));
      float seen = 1.-smoothstep(.35,1.1,far/size);
      tone += (hash21(floor(tile/size)+float(i)*17.)-.5)*seen*(i == 0 ? .8 : .34/float(i*i));
    }
    float grout = max(seam(tile.x,.1),seam(tile.y,.1))*(1.-smoothstep(.15,.5,far));
    vec3 hue = mix(vec3(.86,1.,1.1),vec3(1.12,1.02,.86),hash21(floor(tile/4.)+3.)*(1.-smoothstep(.35,1.1,far/4.))+.25);
    lit = albedo*hue*max(.25,1.+tone)*(.42+.62*diffKey+.26*diffFill)*(1.-.35*grout);
    lit += vec3(.16,.19,.23)*pow(fresnel,2.)*.5;
  } else if (mat == 51) {
    // 450 Sutter's terra cotta: stepped lozenges round the middle of each
    // storey's spandrel, every other one turned inside out, between two fillets. x runs from the
    // middle of the face; what lies higher on the cast catches the light.
    float storey = 96.3/26., level = floor(pos.z/storey+.5);
    vec2 cell = vec2(abs(pos.x),pos.z-level*storey-.025)/.145;
    float far = max(fwidth(cell.x),fwidth(cell.y)), raised[2];
    for (int i = 0; i < 2; i++) {
      vec2 at = floor(cell+vec2(.5,.5+float(i)*.36));
      float ring = mod(at.x+abs(at.y)+2.*mod(level,2.),4.);
      raised[i] = abs(abs(at.y)-5.) < .5 ? 1. : step(ring,1.5);
    }
    float seen = 1.-smoothstep(.4,1.3,far);
    float relief = mix(.9,mix(.77,1.03,raised[0])+.2*(raised[0]-raised[1]),seen);
    float joint = seam(pos.x/1.16+.5,.012)*(1.-smoothstep(.1,.4,far));
    lit = albedo*relief*(1.-.3*joint)*(.42+.62*diffKey+.26*diffFill)*groundAO;
    lit += vec3(.12,.13,.15)*pow(fresnel,2.);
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
  } else `;
