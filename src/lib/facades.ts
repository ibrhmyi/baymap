import type { landmarks3d } from "./landmarks3d";
import { bindSunUniforms, drawRanges, sunVertex, sunFragment, type SunRange } from "./sun";
import type {
  CustomLayerInterface,
  Map as CityMap,
  MercatorCoordinate,
} from "maplibre-gl";
import type { Site } from "./catalog";
import type { createHalo } from "./halo";
import { foldingPanels, thirdStreet } from "./thirdStreet";
import { FACADE_ORIGIN, type RoofPlan } from "./rooftops";
import type { roofLogos } from "./roofLogos";
import type { neighborhood } from "./blocks";
import type { fronts } from "./fronts";
import { BATTERY_WORKS, PLOW_WORKS, MINNA, SECOND, MONADNOCK, PHELAN, windowBays } from "./officeFronts";
import {
  facadeBands,
  facadeGrid,
  siteBrandPalette,
  facadeGlassRgb,
} from "./colors";

// Buildings rendered as bespoke sculpted 3D monuments in landmarks3d.ts
import { SCULPTED_MONUMENT_BUILDING_IDS } from "./sculpted";
import { glow } from "./glow";
import { groundOf, mercXY, onGroundChange, polygonCentroid } from "./terrain";
export { SCULPTED_MONUMENT_BUILDING_IDS };

// Pass 1: Enhanced Architectural Dusk Glass Curtain Walls
const wallVertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec4 grid;   // bay, storey, total floors, wall angle
layout(location=2) in vec4 ink;    // rgb: brand glass color, a: intensity
layout(location=3) in vec2 meta;   // normal (0), selected (1), cutaway (2), lit office (3); total bays
layout(location=4) in float lift;  // ground under this building (terrain)
${sunVertex}
uniform mat4 projection;
uniform vec3 eye;
uniform vec3 glow[2];             // first and last vertex under the pointer, and how lit
out vec3 toEye;
flat out float vGlow;
out vec4 wall;
out vec4 tint;
out vec2 vMeta;
void main() {
  ray = projectSun(vec3(position.xy,position.z+lift));
  gl_Position = projection * vec4(position.xy, position.z + lift, 1.);
  gl_Position.z -= 0.000038 * gl_Position.w;
  wall = grid;
  toEye = eye - vec3(position.xy, position.z + lift);
  tint = ink;
  vMeta = meta;
  vGlow = 0.;
  for (int i = 0; i < 2; i++)
    if (float(gl_VertexID) >= glow[i].x && float(gl_VertexID) < glow[i].y) vGlow = glow[i].z;
}`;

const wallFragment = `#version 300 es
precision highp float;
${sunFragment}
in vec4 wall;
in vec3 toEye;
in vec4 tint;
in vec2 vMeta;
flat in float vGlow;
uniform vec4 floorLamps[64];
uniform float detailMix;
out vec4 color;

float rule(float coordinate, float width) {
  float pixel = max(fwidth(coordinate), 0.001);
  float distanceToLine = abs(fract(coordinate + 0.5) - 0.5);
  return (1. - smoothstep(0., width * pixel, distanceToLine))
       * (1. - smoothstep(0.28, 0.65, pixel));
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Trace the sight line through a two-bay office to its first interior
// surface. The partitions and ceiling fixtures move behind the mullions
// as the camera orbits. Room dimensions are in storeys.
float roomLight(vec2 grid, vec3 view, vec3 normal, float seed) {
  vec2 room = vec2(2.3, 1.);
  vec2 window = fract(grid * vec2(.5, 1.)) * room;
  vec2 travel = vec2(dot(view.xy, vec2(-normal.y, normal.x)), -view.z);
  vec2 edge = mix(vec2(0.), room, step(vec2(0.), travel));
  vec2 distanceToEdge = abs(edge-window) / max(abs(travel), vec2(.001));
  float depth = 1.35 + .45 * seed;
  float back = depth / max(.001, abs(dot(view,normal)));
  float hit = min(back,min(distanceToEdge.x,distanceToEdge.y));
  vec2 surface = window+travel*hit;
  float z = hit * abs(dot(view,normal));
  float wall = .62+.3*surface.y;
  if (hit == distanceToEdge.y) {
    float strip = 1.-smoothstep(.06,.16,abs(fract(surface.x/1.15)-.5));
    float panel = smoothstep(.12,.36,z)*(1.-smoothstep(.95,1.24,z));
    return travel.y > 0. ? .85+.75*strip*panel : .40+.22*z;
  }
  if (hit == back) {
    float door = smoothstep(.15,.19,surface.x)*(1.-smoothstep(.46,.5,surface.x));
    wall -= .31 * door * (1.-smoothstep(.66,.72,surface.y));
  } else {
    wall *= .74;
  }
  return wall;
}

void main() {
  float storey = wall.y;
  float totalF = max(wall.z, 1.);
  float totalB = max(vMeta.y, 1.);
  float t = clamp(storey / totalF, 0., 1.);

  // At city scale individual panes are smaller than a pixel. Shade the
  // broad planes and bring window detail in as the user approaches.
  bool selected = vMeta.x > .5;
  vec3 normal = vec3(-sin(wall.w),cos(wall.w),0.);
  float face = .60 + .40 * abs(dot(normal.xy,vec2(.71,-.71)));
  vec3 plane = face * tint.rgb * (.8 + .3*t);
  float alpha = tint.a;
  plane += (plane * .3 + tint.rgb * .14) * vGlow;
  if (!selected && detailMix == 0.) {
    plane *= 1. - shade() * vec3(.42, .35, .27);
    color = vec4(plane * alpha, alpha);
    return;
  }

  float slab = rule(storey, 0.92);
  float course = rule(storey / 4., 1.35);
  float rib = rule(wall.x, 0.78);
  float roof = 1. - smoothstep(0., max(0.001, 2.3 * fwidth(storey)), totalF - storey);

  float edgeDist = min(wall.x, max(0., totalB - wall.x));
  float cornerPx = max(fwidth(wall.x), 0.002);
  float cornerEdge = (1. - smoothstep(0., 1.8 * cornerPx, edgeDist))
                   * (1. - smoothstep(0.35, 0.75, cornerPx));

  vec2 pane = floor(wall.xy);
  float facadeSeed = round(totalF)*.37 + round(wall.w*13.);
  float floorSeed = hash21(vec2(pane.y,facadeSeed));
  float suiteCluster = hash21(vec2(floor(pane.x*.5)+facadeSeed, pane.y));
  float paneJitter = hash21(pane);
  float paneVisible = 1.-smoothstep(.22,.55,max(fwidth(wall.x),fwidth(storey)));
  float fy = fract(storey);
  float fx = fract(wall.x);
  bool cutaway = vMeta.x > 1.5 && vMeta.x < 2.5;
  vec3 view = normalize(toEye);
  vec3 reflected = reflect(-view, normal);
  float sky = smoothstep(-.05,1.,t);
  float glint = pow(max(0.,dot(reflected,normalize(vec3(-.8,.55,-.35)))),18.);
  // The glass reflects the same neutral night sky as the rest of the map.
  vec3 horizon = mix(vec3(.09,.095,.11),vec3(.5,.53,.58),sky);
  horizon += vec3(.6,.5,.4)*glint*(.42+.58*sky);
  bool branded = !selected && alpha > .8;
  vec3 glass = mix(tint.rgb * (.44+.62*sky), horizon, branded ? .22 : .32);
  if (branded) glass *= 1.08;
  glass *= face * (.92 + .12*paneJitter*paneVisible);
  // The silhouette in the glass moves with the reflected view direction.
  float azimuth = atan(reflected.y,reflected.x)*6.3662;
  float ridge = hash21(vec2(floor(azimuth),facadeSeed));
  float skyline = smoothstep(.36,.41,fract(azimuth)) * .12 + .48 * ridge;
  glass *= .74+.26*smoothstep(skyline-.04,skyline+.04,t+.34*reflected.z);

  // Suites share a light and blind height across neighbouring windows.
  float blinds = .92-.38*step(.79,floorSeed);
  float opening = smoothstep(.11,.17,fy)*(1.-smoothstep(blinds-.08,blinds,fy));
  opening *= smoothstep(.01,.06,fx)*(1.-smoothstep(.94,.99,fx));
  // A few lit suites, warm-white and even: an occupied building, not a
  // checkerboard.
  float occupied = step(.7, suiteCluster*.68+floorSeed*.32);
  float lamp = opening * occupied * paneVisible * (.34+.16*paneJitter);
  // At skyline scale a single window is subpixel. Group suites together
  // so a distant tower still looks occupied without shimmering on a pan.
  vec2 suite = wall.xy / vec2(5.,3.);
  float litSuite = step(.71,hash21(floor(suite)+facadeSeed));
  float diffuse = smoothstep(.0,.28,fract(suite.y)) *
                  (1.-smoothstep(.72,1.,fract(suite.y)));
  lamp += .22*litSuite*diffuse*(1.-paneVisible)*(1.-smoothstep(.35,.8,fwidth(suite.y)));
  vec3 interior = mix(vec3(1.,.90,.78),vec3(.93,.95,.99),smoothstep(.45,.92,floorSeed));
  float detail = 1.-smoothstep(.07,.19,fwidth(storey));
  if (lamp > 0. && detail > 0.) {
    interior *= mix(1.,roomLight(wall.xy,view,normal,suiteCluster),detail);
  }
  lamp *= .57+.43*abs(dot(normal,view));
  glass *= 1.-shade()*vec3(.42,.35,.27);
  glass = mix(glass,interior,lamp);
  glass += vec3(.18,.19,.21)*pow(1.-min(1.,abs(dot(normal,view))),4.);
  float mullion = rule(wall.x*3.,.57);
  float trim = max(roof,max(cornerEdge*.75,max(slab*.54,rib*.36)));
  vec3 frame = mix(tint.rgb,vec3(.88,.89,.91),.55)*face;
  vec3 finalRgb = mix(glass,frame,max(trim,max(.22*mullion,.26*course)));
  finalRgb += roof*.15 + (selected ? .12 : 0.);
  finalRgb *= mix(.52,1.,smoothstep(0.,.23,t));
  if (!selected) {
    // Resolve broad reflections before individual window panes are visible.
    finalRgb = mix(plane, finalRgb, detailMix * .92);
  }
  if (vMeta.x > 2.5) {
    // In the full-screen view light the glass itself, including setbacks.
    vec4 level = floorLamps[clamp(int(storey), 0, 63)];
    float mask = (1. - .72*slab) * (1. - .30*rib);
    vec3 glow = mix(level.rgb, vec3(1.), .16)*(.72+.28*opening);
    finalRgb = mix(finalRgb*.88, glow, max(level.a,0.)*mask);
  }
  // Under the pointer the lights come up behind the glass.
  finalRgb += (finalRgb * .3 + tint.rgb * .14 + interior * opening * paneVisible * .1) * vGlow;
  if (cutaway) {
    finalRgb = frame;
    alpha *= .34*trim;
  }
  color = vec4(finalRgb * alpha, alpha);
}`;

type GL = WebGL2RenderingContext;

function createProgram(gl: GL, vert: string, frag: string, label: string) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(
      "BayMap shader unavailable:",
      label,
      gl.getProgramInfoLog(program),
    );
    gl.deleteProgram(program);
    return undefined;
  }
  bindSunUniforms(gl, program);
  return program;
}

export function facades(
  sites: Site[],
  Mercator: typeof MercatorCoordinate,
  { sun, towerRange }: ReturnType<typeof landmarks3d>,
  plan: RoofPlan | undefined,
) {
  const origin = Mercator.fromLngLat(FACADE_ORIGIN);
  const unit = origin.meterInMercatorCoordinateUnits();

  // --- Pass 1 geometry: enhanced anodized dusk glass walls ---
  const wallVerts: number[] = [];
  const wallBays: number[] = [];
  /** Vertex runs that stand on one patch of ground, and where it is. */
  const wallGround: { start: number; end: number; at: [number, number]; cell: number }[] = [];
  type WallCell = SunRange & { baseMinZ: number; baseMaxZ: number };
  const wallCells: WallCell[] = [];
  const siteRanges: {
    site: Site;
    start: number;
    end: number;
    glowHex: string;
    bands: {
      start: number;
      end: number;
      rgb: [number, number, number];
    }[];
  }[] = [];

  function addWalls(
    rings: number[][][],
    base: number,
    top: number,
    storey: number,
    displayFloors: number,
    cellIndex: number,
    siteId?: string,
  ) {
    const north = siteId ? thirdStreet.get(siteId)?.north : undefined;
    // The rounded GeoJSON shell can protrude through a long factory
    // window. Set the sash out from the shell, behind the concrete piers.
    const sash = siteId === BATTERY_WORKS || siteId === PLOW_WORKS ||
      siteId === SECOND || siteId === MINNA || siteId === PHELAN || siteId === MONADNOCK ? 0.19 * unit : 0;
    const from = wallVerts.length / 7;
    const ring = rings[0].map(([lng, lat]) => {
      const [x, y] = mercXY(lng, lat);
      return { x, y };
    });
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1],
        b = ring[i];
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const length = Math.hypot(dx, dy);
      if (!length) continue;
      const bays = windowBays(length / unit, siteId);
      const angle = Math.atan2(dy, dx);
      const pushCorner = (
        pt: { x: number; y: number },
        col: number,
        z: number,
        heading = angle,
      ) => {
        wallVerts.push(
          pt.x - origin.x - (dy * sash) / length,
          pt.y - origin.y + (dx * sash) / length,
          z * unit,
          col,
          z / storey,
          displayFloors,
          heading,
        );
        wallBays.push(bays);
      };
      pushCorner(a, 0, base);
      pushCorner(b, bays, base);
      pushCorner(b, bays, top);
      pushCorner(b, bays, top);
      pushCorner(a, 0, top);
      pushCorner(a, 0, base);
      if (north === undefined || top < storey * 2) continue;
      const span = length / unit;
      const point = (u: number, v: number) => ({
        x: a.x + (dx * u - dy * v) / span,
        y: a.y + (dy * u + dx * v) / span,
      });
      foldingPanels(north, angle, span, bays, displayFloors, (floor, start, width, depth) => {
        const lo = Math.max(base, floor * storey);
        const hi = Math.min(top, (floor + 1) * storey);
        if (hi <= lo) return;
        const hinge = point(start + width, depth);
        for (const sign of [-1, 1]) {
          const end = start + (1 + sign) * width;
          const jamb = point(end, 0);
          const heading = angle - sign * Math.atan2(depth, width);
          const mid = ((start + width) * bays) / span;
          const edge = (end * bays) / span;
          pushCorner(jamb, edge, lo, heading);
          pushCorner(hinge, mid, lo, heading);
          pushCorner(hinge, mid, hi, heading);
          pushCorner(hinge, mid, hi, heading);
          pushCorner(jamb, edge, hi, heading);
          pushCorner(jamb, edge, lo, heading);
        }
      });
    }
    wallGround.push({
      start: from,
      end: wallVerts.length / 7,
      at: polygonCentroid(rings),
      cell: cellIndex,
    });
  }

  // Sort sites into ~200 m spatial cells so facades, fronts, and shadowMap
  // can frustum-cull and shadow-cull contiguous vertex runs.
  const cellKeyOf = (s: Site) =>
    Math.floor((s.center[1] + 90) / 0.0018) * 100000 + Math.floor((s.center[0] + 180) / 0.0022);
  const orderedSites = sites
    .filter((s) => s.tenants.length > 0 && !SCULPTED_MONUMENT_BUILDING_IDS.has(s.id))
    .sort((a, b) => cellKeyOf(a) - cellKeyOf(b));

  let activeCellKey = -1;
  let activeCell: WallCell | undefined;

  for (const site of orderedSites) {
    const key = cellKeyOf(site);
    if (key !== activeCellKey) {
      activeCellKey = key;
      const start = wallVerts.length / 7;
      activeCell = {
        start,
        end: start,
        min: [Infinity, Infinity, Infinity],
        max: [-Infinity, -Infinity, -Infinity],
        lift: 0,
        baseMinZ: Infinity,
        baseMaxZ: -Infinity,
      };
      wallCells.push(activeCell);
    }
    const cellIdx = wallCells.length - 1;
    const start = wallVerts.length / 7;
    const polygons =
      site.footprint.type === "Polygon"
        ? [site.footprint.coordinates]
        : site.footprint.coordinates;
    const { height, storey, floors: displayFloors } = facadeGrid(site);
    const pal = siteBrandPalette(site);
    const bands: {
      start: number;
      end: number;
      rgb: [number, number, number];
    }[] = [];

    // A building with real massing gets walls for each OSM part (podium,
    // setbacks, tower) instead of one prism; storeys stay on one grid.
    const pieces = site.massing
      ? site.massing.map((p) => ({
          polygons: [p.polygon],
          base: p.base,
          top: Math.max(p.top, p.base + 3),
        }))
      : [{ polygons, base: 0, top: height }];
    const pushWalls = (lo: number, hi: number) => {
      for (const piece of pieces) {
        const base = Math.max(piece.base, lo);
        const top = Math.min(piece.top, hi);
        if (top - base < 0.05) continue;
        for (const rings of piece.polygons) {
          addWalls(rings, base, top, storey, displayFloors, cellIdx, site.id);
          if (site.id === PHELAN || site.id === MONADNOCK) {
            for (const court of rings.slice(1))
              addWalls([court], base, top, storey, displayFloors, cellIdx, site.id);
          }
        }
      }
    };

    // A shared building wears every company's glass, stacked in whole
    // storeys with the most important company on top (where its logo is).
    const split = facadeBands(site);
    if (split.length < 2) {
      pushWalls(-Infinity, Infinity);
      // Park Tower's walls take twice the room once carved: see carve.ts.
      if (site.id === "b-250-howard-st") pushWalls(0, 0.06);
      bands.push({
        start,
        end: wallVerts.length / 7,
        rgb: facadeGlassRgb(pal),
      });
    } else {
      for (const { lo, hi, pal: glass } of split) {
        const from = wallVerts.length / 7;
        pushWalls(lo, hi);
        bands.push({
          start: from,
          end: wallVerts.length / 7,
          rgb: facadeGlassRgb(glass),
        });
      }
    }
    const end = wallVerts.length / 7;
    if (activeCell && end > start) {
      activeCell.end = end;
      const mn = activeCell.min;
      const mx = activeCell.max;
      for (let i = start * 7; i < end * 7; i += 7) {
        const vx = wallVerts[i], vy = wallVerts[i + 1], vz = wallVerts[i + 2];
        if (vx < mn[0]) mn[0] = vx;
        if (vx > mx[0]) mx[0] = vx;
        if (vy < mn[1]) mn[1] = vy;
        if (vy > mx[1]) mx[1] = vy;
        if (vz < activeCell.baseMinZ) activeCell.baseMinZ = vz;
        if (vz > activeCell.baseMaxZ) activeCell.baseMaxZ = vz;
      }
      mn[2] = activeCell.baseMinZ;
      mx[2] = activeCell.baseMaxZ;
    }
    siteRanges.push({
      site,
      start,
      end,
      glowHex: pal.glowHex,
      bands,
    });
  }

  // Only companies' buildings get facades. The rest of the city is a quiet
  // grey extrusion: windows on every wall made it read as a game, pulled the
  // eye from the offices, and cost a textured pass over most of the screen.
  const wallMesh = new Float32Array(wallVerts);
  const wallVertCount = wallMesh.length / 7;
  const wallColors = new Uint8Array(4 * wallVertCount);
  const wallMeta = new Float32Array(2 * wallVertCount);
  for (let i = 0; i < wallVertCount; i++) {
    wallMeta[2 * i + 1] = wallBays[i];
  }

  const wallLift = new Float32Array(wallVertCount);
  let liftDirty = false;
  const cellMinLift = new Float32Array(wallCells.length);
  const cellMaxLift = new Float32Array(wallCells.length);
  /** Stand every wall and logo on the ground under its building. */
  function relift() {
    const ground = map && groundOf(map);
    cellMinLift.fill(Infinity);
    cellMaxLift.fill(-Infinity);
    let changed = false;
    for (const { start, end, at, cell } of wallGround) {
      const val = ground ? ground(at[0], at[1]) * unit : 0;
      if (val < cellMinLift[cell]) cellMinLift[cell] = val;
      if (val > cellMaxLift[cell]) cellMaxLift[cell] = val;
      if (end > start && Math.abs(wallLift[start] - val) > 1e-9) {
        wallLift.fill(val, start, end);
        changed = true;
      }
    }
    for (let i = 0; i < wallCells.length; i++) {
      const c = wallCells[i];
      if (cellMinLift[i] < Infinity) {
        c.min[2] = c.baseMinZ + cellMinLift[i];
        c.max[2] = c.baseMaxZ + cellMaxLift[i];
      }
    }
    logos?.relift();
    if (changed) {
      liftDirty = true;
      map?.triggerRepaint();
    }
  }
  let stopGround: (() => void) | undefined;
  let wallLiftBuf: WebGLBuffer | null = null;

  let colDirtyMin = Infinity;
  let colDirtyMax = -1;
  let metaDirtyMin = Infinity;
  let metaDirtyMax = -1;
  let logos: ReturnType<typeof roofLogos>;
  /** How strongly a building's roof logos show. */
  let weigh: (site: Site) => number = () => 0.98;
  let showLogos = true;
  let focused = false;
  let quiet = new Set<string>();
  function update(
    selected: Set<string>,
    dimmed: Set<string>,
    hiring: Set<string>,
    landmarkView = false,
  ) {
    // The map uses the atlas for wayfinding. In the viewer, the company
    // travels with the caption so its roof stays clear throughout an orbit.
    showLogos = !landmarkView;
    focused = landmarkView || selected.size > 0;
    blocks?.setFocused(focused);
    blocks?.setQuiet((quiet = dimmed));
    chosen = siteRanges.filter(({ site }) => selected.has(site.id));
    for (const { site, bands } of siteRanges) {
      const isSelected = selected.has(site.id);
      const isDim = dimmed.has(site.id);
      const isHiring = hiring.has(site.id);

      const hasLevels = isSelected && site.tenants.some(t => t.floors.length);
      const litOffice = landmarkView && isSelected;
      const cutaway = hasLevels && site.tenants.length > 1;
      const stateVal = litOffice ? 3 : cutaway ? 2 : isSelected ? 1 : 0;
      for (const band of bands) {
        let rgb = band.rgb;
        let alpha = 232;
        if ((landmarkView || selected.size) && !isSelected) {
          rgb = [92, 94, 99];
          alpha = 116;
        } else if (litOffice) {
          rgb = [150, 156, 164];
          alpha = 255;
        } else if (isSelected) {
          alpha = 252;
        } else if (isDim) {
          rgb = [70, 72, 76];
          alpha = 46;
        } else if (isHiring) {
          rgb = [
            Math.round(rgb[0] * 0.65 + 48 * 0.35),
            Math.round(rgb[1] * 0.65 + 225 * 0.35),
            Math.round(rgb[2] * 0.65 + 110 * 0.35),
          ];
          alpha = 244;
        }
        const s = band.start;
        const e = band.end;
        if (e <= s) continue;
        if (
          wallColors[4 * s] !== rgb[0] ||
          wallColors[4 * s + 1] !== rgb[1] ||
          wallColors[4 * s + 2] !== rgb[2] ||
          wallColors[4 * s + 3] !== alpha
        ) {
          for (let i = s; i < e; i++) {
            wallColors[4 * i] = rgb[0];
            wallColors[4 * i + 1] = rgb[1];
            wallColors[4 * i + 2] = rgb[2];
            wallColors[4 * i + 3] = alpha;
          }
          if (s < colDirtyMin) colDirtyMin = s;
          if (e > colDirtyMax) colDirtyMax = e;
        }
        if (wallMeta[2 * s] !== stateVal) {
          for (let i = s; i < e; i++) wallMeta[2 * i] = stateVal;
          if (s < metaDirtyMin) metaDirtyMin = s;
          if (e > metaDirtyMax) metaDirtyMax = e;
        }
      }
    }

    weigh = ({ id }) =>
      selected.has(id) ? 1.45 : dimmed.has(id) || landmarkView || selected.size ? 0 : 0.84;
    logos?.weigh(weigh);
  }

  let wallProg: WebGLProgram | undefined;
  let wallVao: WebGLVertexArrayObject | null = null;
  let wallGeoBuf: WebGLBuffer | null = null;
  let wallColBuf: WebGLBuffer | null = null;
  let wallMetaBuf: WebGLBuffer | null = null;
  let wallProjLoc: WebGLUniformLocation | null = null;
  let wallDetail: WebGLUniformLocation | null = null;
  let wallEye: WebGLUniformLocation | null = null;
  let wallLamps: WebGLUniformLocation | null = null;
  let wallGlow: WebGLUniformLocation | null = null;
  let halo: ReturnType<typeof createHalo>;
  let haloLoading = false;
  let glRef: GL | undefined;
  const ensureHalo = () => {
    if (halo || haloLoading || !glRef) return;
    haloLoading = true;
    const gl = glRef;
    import("./halo").then(({ createHalo }) => {
      if (glRef !== gl) return;
      halo = createHalo(gl, origin, unit, createProgram);
      map?.triggerRepaint();
    }, () => {
      haloLoading = false;
    });
  };
  const light = glow<(typeof siteRanges)[number]>(() => map?.triggerRepaint());
  const setHover = (id?: string) => {
    const found = siteRanges.find((range) => range.site.id === id);
    if (found) ensureHalo();
    light.set(found);
  };
  let lamps: Float32Array | undefined;
  let floorSeq = 0;
  let office: Site | undefined;
  let officeRange: (typeof siteRanges)[number] | undefined;
  let tower: ReturnType<typeof towerRange>;
  function updateOffice() {
    tower = office && towerRange(office);
    officeRange = siteRanges.find((range) => range.site === office);
    blocks?.setOffice(tower ? office : officeRange?.site);
  }
  function setFloors(site?: Site, active?: string) {
    if (site !== office) {
      office = site;
      updateOffice();
    }
    const seq = ++floorSeq;
    if (!site) {
      lamps = undefined;
      map?.triggerRepaint();
      return;
    }
    import("./xray").then(({ floorLights }) => {
      if (seq !== floorSeq) return;
      lamps = floorLights(site, active);
      map?.triggerRepaint();
    }, () => {});
  }

  let map: CityMap;
  let blocks: ReturnType<typeof neighborhood>;
  let real: ReturnType<typeof fronts>;
  let realSince = 0;
  /** Walls drawn floor by floor: the chosen building's. */
  let chosen: typeof siteRanges = [];
  let stopNeighborhood: (() => void) | undefined;
  const frameMatrix = new Float32Array(16);
  const litGlow = new Float32Array(6);
  const eyeVec = [0, 0, 0];

  function loadNeighborhood(city: CityMap, gl: GL) {
    const controller = new AbortController();
    const { signal } = controller;
    // From the neighbourhood down, offices wear their real walls.
    const loadFronts = () => {
      if (city.getZoom() < 14.35) return;
      city.off("zoom", loadFronts);
      Promise.all([import("./fronts"), import("./roofLogos")]).then(([{ fronts, tuckBodies }, { roofLogos }]) => {
        if (signal.aborted) return;
        logos = roofLogos(gl, city, sites, plan, unit, createProgram);
        logos?.weigh(weigh);
        real = fronts(gl, siteRanges, { grid: wallMesh, meta: wallMeta, metres: 1 / unit },
          [wallGeoBuf, wallColBuf, wallMetaBuf, wallLiftBuf], sun, createProgram);
        if (real) tuckBodies(city);
        realSince = performance.now();
        city.triggerRepaint();
      }).catch(() => {
        if (!signal.aborted) city.on("zoom", loadFronts);
      });
    };
    city.on("zoom", loadFronts);
    loadFronts();
    let blocksLoading = false;
    const loadBlocks = () => {
      if (blocksLoading || city.getZoom() < 11.5) return;
      blocksLoading = true;
      city.off("zoomend", loadBlocks);
      city.off("idle", loadBlocks);
      import("./blocks").then(({ neighborhood }) => {
        if (signal.aborted) return;
        blocks = neighborhood(
          gl, city, Mercator, origin, sun, sites, plan, createProgram,
        );
        blocks?.setFocused(focused);
        blocks?.setQuiet(quiet);
        updateOffice();
        city.triggerRepaint();
      }).catch(() => {
        blocksLoading = false;
        if (!signal.aborted) city.on("zoomend", loadBlocks);
      });
    };
    city.on("zoomend", loadBlocks);
    if (city.getZoom() >= 15.8) loadBlocks();
    else city.once("idle", loadBlocks);
    return () => {
      controller.abort();
      city.off("zoomend", loadBlocks);
      city.off("idle", loadBlocks);
      city.off("zoom", loadFronts);
      blocks?.destroy();
      real?.destroy();
      logos?.destroy();
      blocks = real = logos = undefined;
    };
  }

  const walls = () => ({ vao: wallVao, origin, scale: 1 / unit, count: wallVertCount, ranges: wallCells });
  const layer: CustomLayerInterface = {
    id: "facades",
    type: "custom",
    renderingMode: "3d",
    onAdd(city, gl) {
      map = city;
      if (!("createVertexArray" in gl)) return;
      glRef = gl;
      halo = undefined;
      haloLoading = false;
      stopNeighborhood?.();
      stopNeighborhood = loadNeighborhood(city, gl);

      wallProg = createProgram(gl, wallVertex, wallFragment, "facades");
      if (wallProg) {
        wallProjLoc = gl.getUniformLocation(wallProg, "projection");
        wallDetail = gl.getUniformLocation(wallProg, "detailMix");
        wallEye = gl.getUniformLocation(wallProg, "eye");
        wallLamps = gl.getUniformLocation(wallProg, "floorLamps[0]");
        wallGlow = gl.getUniformLocation(wallProg, "glow[0]");
        wallVao = gl.createVertexArray();
        gl.bindVertexArray(wallVao);
        wallGeoBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, wallGeoBuf);
        gl.bufferData(gl.ARRAY_BUFFER, wallMesh, gl.STATIC_DRAW);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12);
        gl.enableVertexAttribArray(0);
        gl.enableVertexAttribArray(1);

        wallColBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, wallColBuf);
        gl.bufferData(gl.ARRAY_BUFFER, wallColors, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.enableVertexAttribArray(2);

        wallMetaBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, wallMetaBuf);
        gl.bufferData(gl.ARRAY_BUFFER, wallMeta, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(3);

        wallLiftBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, wallLiftBuf);
        gl.bufferData(gl.ARRAY_BUFFER, wallLift, gl.DYNAMIC_DRAW);
        gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(4);
        gl.bindVertexArray(null);
      }

      colDirtyMin = Infinity;
      colDirtyMax = -1;
      metaDirtyMin = Infinity;
      metaDirtyMax = -1;
      stopGround = onGroundChange(city, relift);
    },

    prerender(gl) {
      if (liftDirty) {
        if (wallLiftBuf) {
          gl.bindBuffer(gl.ARRAY_BUFFER, wallLiftBuf);
          gl.bufferData(gl.ARRAY_BUFFER, wallLift, gl.DYNAMIC_DRAW);
        }
        liftDirty = false;
      }

      blocks?.prepare(walls());
    },
    render(gl, { defaultProjectionData }) {
      if (!("bindVertexArray" in gl)) return;
      const zoom = map.getZoom();
      const pitch = map.getPitch();

      const m = defaultProjectionData.mainMatrix;
      frameMatrix.set(m);
      for (let i = 0; i < 4; i++)
        frameMatrix[12 + i] = m[12 + i] + origin.x * m[i] + origin.y * m[4 + i];

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // Test against the buildings' depth without writing it: a facade sits
      // exactly on its own extrusion's wall (the offset lets it win there),
      // but any nearer building hides it. Without this, back walls and whole
      // buildings behind drew through a tower in front, like a glass box.
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(false);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(-2, -2);
      const hoverItems = light.now();
      if (chosen.length || hoverItems.length) {
        if (halo) halo.draw(frameMatrix, map.transform.pixelsPerMeter, wallLift, chosen, hoverItems);
        else ensureHalo();
      }
      blocks?.draw(frameMatrix, lamps);

      if (wallProg && wallVao && pitch > 0) {
        if (colDirtyMax > colDirtyMin) {
          gl.bindBuffer(gl.ARRAY_BUFFER, wallColBuf);
          gl.bufferSubData(
            gl.ARRAY_BUFFER,
            colDirtyMin * 4,
            wallColors.subarray(colDirtyMin * 4, colDirtyMax * 4),
          );
          colDirtyMin = Infinity;
          colDirtyMax = -1;
        }
        if (metaDirtyMax > metaDirtyMin) {
          gl.bindBuffer(gl.ARRAY_BUFFER, wallMetaBuf);
          gl.bufferSubData(
            gl.ARRAY_BUFFER,
            metaDirtyMin * 8,
            wallMeta.subarray(metaDirtyMin * 2, metaDirtyMax * 2),
          );
          metaDirtyMin = Infinity;
          metaDirtyMax = -1;
        }
        gl.useProgram(wallProg);
        const wallSunMesh = walls();
        sun.bind?.(wallProg, wallSunMesh);
        gl.uniformMatrix4fv(wallProjLoc, false, frameMatrix);
        const camLl = map.transform.getCameraLngLat();
        const [ex, ey] = mercXY(camLl.lng, camLl.lat);
        eyeVec[0] = ex - origin.x;
        eyeVec[1] = ey - origin.y;
        eyeVec[2] = map.transform.getCameraAltitude() * unit;
        gl.uniform1f(wallDetail, Math.min(1, Math.max(0, (zoom - 12.1) / 1.7)));
        if (lamps) gl.uniform4fv(wallLamps, lamps);
        litGlow.fill(0);
        for (let i = 0; i < hoverItems.length && i < 2; i++) {
          const { on, level } = hoverItems[i];
          litGlow[3 * i] = on.start;
          litGlow[3 * i + 1] = on.end;
          litGlow[3 * i + 2] = level;
        }
        gl.uniform3fv(wallGlow, litGlow);
        gl.uniform3f(wallEye, eyeVec[0], eyeVec[1], eyeVec[2]);
        gl.bindVertexArray(wallVao);
        const glass = blocks?.reflections;
        const range = tower ?? officeRange;
        const inspected = range && lamps && glass && zoom > 16;
        // Eased in by zoom, and by time when they arrive mid-flight.
        const arrived = real ? Math.min(1, (performance.now() - realSince) / 400) : 0;
        const fade = arrived * Math.min(1, Math.max(0, (zoom - 14.5) / 0.9));
        if (real && arrived < 1) map?.triggerRepaint();
        // Replace just the inspected wall range. The office mesh still
        // shares its terrain, depth and floor grid with the skyline.
        const skip = inspected ? officeRange : undefined;
        if (fade === 1) {
          for (const { start, end } of chosen)
            if (end > start && (!skip || start !== skip.start))
              gl.drawArrays(gl.TRIANGLES, start, end - start);
        } else {
          drawRanges(gl, frameMatrix, wallCells, 1, skip);
        }
        if (fade) real!.draw(frameMatrix, wallSunMesh, eyeVec, litGlow, fade);
        if (inspected) glass.draw(frameMatrix, wallSunMesh, range, eyeVec, lamps!);
        gl.bindVertexArray(null);
      }

      if (showLogos) logos?.draw(frameMatrix, zoom);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.depthMask(true);
    },

    onRemove(_, gl) {
      glRef = undefined;
      halo?.destroy();
      halo = undefined;
      stopNeighborhood?.();
      stopNeighborhood = undefined;
      stopGround?.();
      if ("deleteBuffer" in gl) {
        if (wallLiftBuf) gl.deleteBuffer(wallLiftBuf);
      }
      if (!("deleteVertexArray" in gl)) return;
      if (wallColBuf) gl.deleteBuffer(wallColBuf);
      if (wallMetaBuf) gl.deleteBuffer(wallMetaBuf);
      if (wallGeoBuf) gl.deleteBuffer(wallGeoBuf);
      if (wallVao) gl.deleteVertexArray(wallVao);
      if (wallProg) gl.deleteProgram(wallProg);
    },
  };

  return { layer, update, setFloors, setHover };
}
