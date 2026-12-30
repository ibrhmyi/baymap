import type { Map as CityMap, MercatorCoordinate } from "maplibre-gl";
import earcut from "earcut";
import type { Point, Site } from "./catalog";
import { facadeGrid } from "./colors";
import { foundrySquare } from "./foundrySquare";
import type { officeGlass } from "./glass";
import type { oldFronts } from "./oldFronts";
import { roofMesh, roofParts } from "./roofs";
import type { RoofPlan } from "./rooftops";
import { OFFICE_TOWERS, SCULPTED_MONUMENT_BUILDING_IDS } from "./sculpted";
import { sidewalks } from "./sidewalks";
import {
  sunContactFragment,
  sunFragment,
  sunSoftFragment,
  type Sunlight,
  type SunMesh,
} from "./sun";
import { groundOf, polygonCentroid } from "./terrain";
import { thirdStreet } from "./thirdStreet";
import { DRESSED, isDrawn } from "./character";

export type BlockProgram = {
  p: WebGLProgram;
  m: WebGLUniformLocation | null;
  u: WebGLUniformLocation | null;
  o: WebGLUniformLocation | null;
  d: WebGLUniformLocation | null;
  l: WebGLUniformLocation | null;
  s: WebGLUniformLocation | null;
};

export function bindBlockProgram(gl: WebGL2RenderingContext, p: WebGLProgram): BlockProgram {
  return {
    p,
    m: gl.getUniformLocation(p, "projection"),
    u: gl.getUniformLocation(p, "unit"),
    o: gl.getUniformLocation(p, "opacity"),
    d: gl.getUniformLocation(p, "daylight"),
    l: gl.getUniformLocation(p, "floorLamps[0]"),
    s: gl.getUniformLocation(p, "storeys"),
  };
}

export type AddBucket = (x: number, y: number, fn: (v: number[]) => void) => void;

export function createCloseUp(
  gl: WebGL2RenderingContext,
  map: CityMap,
  origin: MercatorCoordinate,
  unit: number,
  sun: Sunlight,
  sites: Site[],
  plan: RoofPlan | undefined,
  local: (p: number[]) => Point,
  localXY: (lng: number, lat: number) => Point,
  blockVertex: string,
  compile: (
    gl: WebGL2RenderingContext,
    vs: string,
    fs: string,
    name: string,
  ) => WebGLProgram | undefined,
  onDirty: () => void,
  onShadowDirty: () => void,
) {
  const compiled = compile(gl, blockVertex, blockDetailFragment, "neighborhood");
  const prog = compiled ? bindBlockProgram(gl, compiled) : undefined;
  const pavement = sidewalks(onDirty);
  const meshes = new Map<Site, ReturnType<typeof roofMesh>>();
  let office: Site | undefined;
  let ready: Site | undefined;
  let detail: typeof import("./officeDetail") | undefined;
  let glass: ReturnType<typeof officeGlass>;
  let old: ReturnType<typeof oldFronts>;
  let loading = false;
  let oldLoading = false;
  let disposed = false;
  let shadowTimer: ReturnType<typeof setTimeout> | undefined;
  let lastDress:
    | { centerX: number; centerY: number; coverage: number; quiet: Set<string> }
    | undefined;

  const scheduleShadow = () => {
    if (disposed || shadowTimer) return;
    shadowTimer = setTimeout(() => {
      shadowTimer = undefined;
      if (!disposed) onShadowDirty();
    }, 240);
  };

  function loadOffice() {
    if (!office || loading || detail || disposed) return;
    loading = true;
    import("./officeDetail").then(
      (module) => {
        if (disposed) return;
        detail = module;
        if (office) onDirty();
      },
      () => {
        loading = false;
        if (!disposed) map.once("moveend", loadOffice);
      },
    );
  }

  function dress(
    ground: ReturnType<typeof groundOf>,
    centerX: number,
    centerY: number,
    coverage: number,
    quiet: Set<string>,
  ) {
    lastDress = { centerX, centerY, coverage, quiet };
    const reach = Math.min(coverage, 420);
    const near = sites.filter((site) => {
      if (!DRESSED.has(site.id) || quiet.has(site.id)) return false;
      if (site === office && isDrawn(site.id)) return false;
      const [x, y] = localXY(site.center[0], site.center[1]);
      return (
        site === office ||
        (Math.abs(x - centerX) < reach && Math.abs(y - centerY) < reach)
      );
    });
    if (old) {
      old.place(
        near.map((site) => {
          const ring =
            site.massing?.reduce((a, b) => (b.top > a.top ? b : a)).polygon ??
            (site.footprint.type === "Polygon"
              ? site.footprint.coordinates
              : site.footprint.coordinates[0]);
          return {
            site,
            lift: ground?.(...polygonCentroid(ring)) ?? 0,
            open: site === office,
          };
        }),
      );
    } else if (near.length && !oldLoading) {
      oldLoading = true;
      import("./oldFronts").then(
        (module) => {
          if (disposed) return;
          old = module.oldFronts(
            gl,
            origin,
            unit,
            local,
            compile,
            scheduleShadow,
            () => !disposed && map.triggerRepaint(),
          );
          if (lastDress && map.getZoom() > 16) {
            // Dress directly without forcing a full blocks.ts VBO rebuild.
            dress(
              groundOf(map),
              lastDress.centerX,
              lastDress.centerY,
              lastDress.coverage,
              lastDress.quiet,
            );
            map.triggerRepaint();
          }
        },
        () => {
          oldLoading = false;
        },
      );
    }
  }

  return {
    tri: earcut,
    prog,
    get reflections() {
      return ready && ready === office ? glass : undefined;
    },
    oldMeshes(): SunMesh[] {
      return old ? old.meshes() : [];
    },
    setOffice(site: Site | undefined) {
      office = site;
      loadOffice();
    },
    beginRebuild(ground: ReturnType<typeof groundOf>) {
      if (office && detail) {
        glass ??= detail.officeGlass(gl, sun, sites, compile);
        glass?.begin(office, local, ground);
      }
    },
    addGlass(ring: Point[], bottom: number, top: number) {
      if (office) glass?.add(ring, bottom, top);
    },
    append(
      addShellBucket: AddBucket,
      addDetailBucket: AddBucket,
      paveVerts: number[],
      centerX: number,
      centerY: number,
      coverage: number,
      ground: ReturnType<typeof groundOf>,
      terrain: (x: number, y: number) => number,
      quiet: Set<string>,
    ) {
      const stand = (vertices: number[], mesh: number[], lift: number, near = 0) => {
        for (let i = 0; i < mesh.length; i += 8) {
          vertices.push(
            mesh[i], mesh[i + 1], mesh[i + 2] + lift,
            mesh[i + 3], mesh[i + 4],
            mesh[i + 5], mesh[i + 6], mesh[i + 7] + near,
          );
        }
      };
      const campus =
        office && [foundrySquare, thirdStreet].find((group) => group.has(office!.id));
      const reach = Math.min(coverage, 420);
      for (const site of sites) {
        if (
          site === office ||
          campus?.has(site.id) ||
          !site.tenants.length ||
          quiet.has(site.id) ||
          SCULPTED_MONUMENT_BUILDING_IDS.has(site.id)
        ) continue;
        const [x, y] = localXY(site.center[0], site.center[1]);
        if (Math.abs(x - centerX) >= reach || Math.abs(y - centerY) >= reach) continue;
        let mesh = meshes.get(site);
        if (!mesh) {
          mesh = roofMesh(site, roofParts(site, local), plan?.roofs[site.id]?.marks ?? []);
          meshes.set(site, mesh);
        }
        for (const part of mesh) {
          const lift = ground?.(...part.at) ?? 0;
          if (part.light.length) addShellBucket(x, y, (v) => stand(v, part.light, lift));
          if (part.solid.length) addDetailBucket(x, y, (v) => stand(v, part.solid, lift));
        }
      }
      pavement.draw(paveVerts, centerX, centerY, coverage, terrain);
      if (office && detail) {
        const [ox, oy] = localXY(office.center[0], office.center[1]);
        if (!OFFICE_TOWERS.has(office.id)) {
          addDetailBucket(ox, oy, (v) => detail!.addOfficeDetail(v, office!, local, ground));
        }
        if (
          !OFFICE_TOWERS.has(office.id) &&
          !SCULPTED_MONUMENT_BUILDING_IDS.has(office.id) &&
          !isDrawn(office.id)
        ) {
          for (const { solid, at } of roofMesh(
            office,
            roofParts(office, local),
            plan?.roofs[office.id]?.marks ?? [],
            true,
          )) {
            if (solid.length) {
              const lift = ground?.(...at) ?? 0;
              addDetailBucket(ox, oy, (v) => stand(v, solid, lift, 1));
            }
          }
        }
        if (campus) {
          for (const neighbor of sites) {
            if (neighbor !== office && campus.has(neighbor.id)) {
              const [nx, ny] = localXY(neighbor.center[0], neighbor.center[1]);
              addDetailBucket(nx, ny, (v) => detail!.addOfficeDetail(v, neighbor, local, ground, false));
            }
          }
        }
      }
    },
    finishRebuild(
      ground: ReturnType<typeof groundOf>,
      centerX: number,
      centerY: number,
      coverage: number,
      quiet: Set<string>,
    ) {
      if (office) glass?.finish();
      dress(ground, centerX, centerY, coverage, quiet);
      ready = office;
    },
    clearReady() {
      ready = undefined;
    },
    drawDetail(drawFn: () => void, lamps?: Float32Array) {
      if (!prog) return;
      const grid = lamps && ready && facadeGrid(ready);
      if (grid) gl.uniform4fv(prog.l, lamps);
      gl.uniform2f(prog.s, grid ? grid.storey : 0, grid ? grid.floors : 0);
      gl.depthMask(true);
      drawFn();
      gl.depthMask(false);
    },
    drawOld(matrix: Float32Array, zoom: number, focused: boolean) {
      if (!old) return;
      const camera = map.transform;
      old.draw(
        matrix,
        [...local(camera.getCameraLngLat().toArray()), camera.getCameraAltitude()],
        Math.min(1, (zoom - 16) * 2),
        focused ? 0.18 : 1,
        sun,
      );
    },
    destroy() {
      clearTimeout(shadowTimer);
      disposed = true;
      map.off("moveend", loadOffice);
      old?.destroy();
      pavement.destroy();
      glass?.destroy();
      if (prog) gl.deleteProgram(prog.p);
    },
  };
}

export const blockDetailFragment = `#version 300 es
precision highp float;
${sunFragment}
${sunSoftFragment}
${sunContactFragment}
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
    float px = fwidth(uv.y);
    if (wall && style.z <= 0.) {
      float rim = (1. - smoothstep(.2, .2 + max(px, .12), uv.y)) * (1. - smoothstep(1.2, 6.5, px));
      if (rim <= .001) discard;
      color = vec4(vec3(1., .95, .89) * (rim * .12 * opacity), 0.);
      return;
    }
    vec2 reach = abs(ray.xy - .5);
    float far = max(reach.x, reach.y);
    if (far >= .5 && !wall) discard;
    float shadow = far < .5 ? softShade() : 0.;
    if (ground) {
      if (shadow <= .001) discard;
      color = vec4(0., 0., 0., .68 * shadow * opacity);
      return;
    }
    float dark = wall
      ? .62 * shadow * smoothstep(0., .25, style.z)
      : 1. - contact() * (1. - .66 * shadow);
    // A roof edge catches the last light: a hairline that stays crisp at city scale too.
    float rim = wall ? (1. - smoothstep(.2, .2 + max(px, .12), uv.y)) * (1. - smoothstep(1.2, 6.5, px)) : 0.;
    // Low sun on whatever faces it, fading out with the shadow map's edge.
    float sun = daylight * (1. - shadow) * (1. - smoothstep(.32, .5, far));
    float lit = sun * (wall ? .21 * style.z : .11);
    lit += rim * (.12 + .18 * style.z * sun);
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
