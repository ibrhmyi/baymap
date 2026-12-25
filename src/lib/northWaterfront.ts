import type { GeoBuilder, RGB, Vec3 } from "./landmarks3d";
import {
  MAT_BEAUX_WIN,
  MAT_EMISSIVE,
  MAT_FLOODLIT,
  MAT_GLASS_MOD,
  MAT_PV,
  MAT_STEEL,
  MAT_STONE,
  MAT_WASH,
} from "./materials";
import { buildPioneerPark } from "./pioneerPark";

type Models = [string, (g: GeoBuilder) => void][];
export const coitTower: Models = [["Coit Tower", buildCoitTower], ["Pioneer Park", buildPioneerPark]];
export const exploratorium: Models = [["Exploratorium", buildExploratorium]];

// National Register 07001468, section 7 and exterior photographs.
// Two open galleries above a fluted shaft, viewed from Pioneer Park.
function buildCoitTower(g: GeoBuilder) {
  const f = g.frame(-122.40583, 37.80238, 9.2);
  const concrete: RGB = [.92, .9, .85];
  const reveal: RGB = [.59, .55, .48];
  const bronze: RGB = [.29, .25, .21];
  const glass: RGB = [.22, .3, .36];
  const light: RGB = [1, .77, .43];
  const tau = 2 * Math.PI;
  const point = (r: number, a: number, z: number): Vec3 =>
    [r * Math.cos(a), r * Math.sin(a), z];

  // Terrace, north stair and the three projecting window bays.
  const paving: RGB = [.52, .51, .49];
  g.cylinder(f, 0,0, 21,21,-6, 18,18,1.4, 64, [.22,.26,.24], MAT_STONE, paving);
  // A low parapet follows the terrace. Leave the path to the stairs open.
  g.arcBand(f, 0,0, 17.36,17.86, 1.93, tau+1.21, 1.4,2.15, 64, reveal, MAT_STONE, concrete);
  for (let i=0; i<12; i++) {
    if (i===3) continue;
    const [x,y] = point(17.6, i*tau/12, 0);
    g.cylinder(f,x,y,.41,.41,1.4,.41,.41,2.41,8,concrete);
    g.cylinder(f,x,y,.23,.23,2.41,.2,.2,2.77,8,light,MAT_EMISSIVE,light,MAT_EMISSIVE);
  }
  for (let i = 0; i < 9; i++) {
    const depth = (i + 1) * .38;
    g.box(f, 0, 11.81 + depth/2, 8, depth, 3 - i*.2, 3.2 - i*.2, concrete);
  }
  g.box(f, 0,0, 19,19, 1.4,11.16, concrete, MAT_FLOODLIT, reveal, MAT_FLOODLIT);
  g.box(f, 0,10.5, 10,2.65, 3.2,11.4, concrete, MAT_FLOODLIT, concrete, MAT_FLOODLIT);
  g.box(f, 0,11.88, 5,.45, 3.2,8.8, bronze, MAT_STEEL);
  for (const side of [-1,1]) {
    g.cylinder(f, 2.12*side,12, .35,.35,3.2, .35,.35,9, 12, concrete, MAT_WASH);
    g.box(f, .78*side,12.36, 1.32,.16, 3.22,7.8, light, MAT_EMISSIVE);
  }
  phoenix(g, f);
  // A plinth and a coping hold the plain walls of the base together.
  g.box(f, 0,0, 19.8,19.8, 1.4,1.95, concrete,MAT_FLOODLIT,concrete,MAT_FLOODLIT);
  g.box(f, 0,0, 19.7,19.7, 10.4,10.95, concrete,MAT_FLOODLIT,concrete,MAT_FLOODLIT);
  for (const a of [0, Math.PI, -Math.PI/2]) {
    const bay = (z: number, top: number, r: number, tint: RGB, material: number) =>
      g.arcBand(f, 0,0, 9.1,r, a-.55,a+.55, z,top, 12,tint,material,reveal,MAT_FLOODLIT);
    bay(1.4,3.4,11.9,concrete,MAT_FLOODLIT);
    bay(3.4,8.35,11.25,glass,MAT_GLASS_MOD);
    bay(8.35,10.72,11.9,concrete,MAT_FLOODLIT);
    for (let j=0; j<4; j++) {
      const [x,y] = point(11.63, a-.51+j*.34, 0);
      g.cylinder(f,x,y, .46,.46,3.4, .46,.46,8.35, 10, concrete, MAT_WASH);
    }
  }

  // Twenty-four concave flutes narrow by 18 inches in diameter.
  // Form the actual profile so the silhouette changes with the light.
  const flute = (step: number, z: number): Vec3 => {
    const groove = .23 * Math.sin(Math.PI * (step % 6) / 6);
    return point((z === 11.16 ? 6.23 : 6) - groove, step*tau/144, z);
  };
  for (let i=0; i<144; i++)
    g.panel(f, flute(i,11.16),flute(i+1,11.16),flute(i+1,51),flute(i,51), concrete,MAT_FLOODLIT);

  // Build the voussoirs as curved strips. The soffits can be seen
  // through the opposite openings when looking down into the lantern.
  function arcade(radius: number, base: number, spring: number, top: number, count: number) {
    const inner = radius - .63;
    const sector = tau/count;
    const half = .32*sector;
    const rise = radius*Math.sin(half);
    for (let i=0; i<count; i++) {
      const center = i*sector;
      g.arcBand(f,0,0, inner,radius, center+half,center+sector-half,
        base,top, 4,concrete,MAT_FLOODLIT,concrete,MAT_FLOODLIT,reveal);
      const arch = (j: number, r: number) => {
        const angle = Math.PI*j/12;
        return point(r,center-half*Math.cos(angle),spring+rise*Math.sin(angle));
      };
      for (let j=0; j<12; j++) {
        const a = arch(j,radius), b = arch(j+1,radius);
        const c = arch(j+1,inner), d = arch(j,inner);
        const cap = ([x,y]: Vec3): Vec3 => [x,y,top];
        g.panel(f,a,b,cap(b),cap(a),concrete,MAT_FLOODLIT);
        g.panel(f,c,d,cap(d),cap(c),reveal,MAT_FLOODLIT);
        g.panel(f,d,c,b,a,reveal,MAT_FLOODLIT);
        g.panel(f,cap(a),cap(b),cap(c),cap(d),concrete,MAT_FLOODLIT);
      }
    }
  }
  g.cylinder(f,0,0, 6,6,51, 6,6,51.55, 96, concrete,MAT_FLOODLIT,reveal);
  g.cylinder(f,0,0, 3,3,51.55, 3,3,59.2, 32, bronze,MAT_STEEL);
  arcade(6,51.55,56.3,58.35,8);
  for (let i=0; i<8; i++) {
    const a = i*tau/8;
    g.arcBand(f,0,0, 5.51,5.97,a-.222,a+.222,52.44,52.68,8,concrete,MAT_STONE);
    for (let j=-4; j<=4; j++) {
      const [x,y] = point(5.71, a+.054*j,0);
      g.cylinder(f,x,y, .085,.085,51.55, .085,.085,52.44, 6,concrete);
    }
    const [x,y] = point(3.19,a,0);
    g.cylinder(f,x,y, .22,.22,53, .22,.22,55.8, 8,light,MAT_EMISSIVE);
  }
  g.cylinder(f,0,0, 6,6,58.35, 6,6,60.85, 48, concrete,MAT_FLOODLIT,reveal);
  for (let i=0; i<8; i++)
    for (const offset of [-.155,0,.155]) {
      const a = i*tau/8+offset;
      g.arcBand(f,0,0, 5.75,6.19,a-.052,a+.052,59,60.18,2,bronze,MAT_STEEL);
    }
  arcade(5.08,60.85,63.4,64.94,12);
  g.arcBand(f,0,0, 4.28,5.21, 0,tau, 64.94,65.36, 72,concrete,MAT_FLOODLIT);
}

/**
 * Robert B. Howard's phoenix, cast in high relief above the door with its
 * wings spread (1933). The number and the lie of the feathers are guesses.
 */
function phoenix(g: GeoBuilder, f: ReturnType<GeoBuilder["frame"]>) {
  const light: RGB = [.95,.93,.88], shade: RGB = [.74,.71,.65];
  const wall = 11.83;
  /** One feather: a ridge that stands out from the wall and runs to a point. */
  const feather = (x: number, z: number, angle: number, long: number, wide: number, out: number) => {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const at = (along: number, over: number, deep: number): Vec3 => [x+along*c-over*s, wall+deep, z+along*s+over*c];
    for (const side of [-1,1]) {
      const root = at(0,side*wide*.35,.05), knee = at(long*.72,side*wide/2,.05), tip = at(long,0,.05);
      const near = at(0,0,out), high = at(long*.72,0,out*.8);
      const [a, b] = side > 0 ? [root, near] : [near, root], [u, v] = side > 0 ? [knee, high] : [high, knee];
      g.panel(f, a,u,v,b, side>0 ? light : shade, MAT_FLOODLIT);
      g.panel(f, side>0 ? knee : high,tip,tip,side>0 ? high : knee, side>0 ? light : shade, MAT_FLOODLIT);
    }
  };
  for (const side of [-1,1]) {
    const turn = (a: number) => side > 0 ? a : Math.PI-a;
    // Long pinions behind, a second row of coverts in front of them.
    for (let i=0; i<8; i++) feather(side*.3,10+.05*i, turn(-.5+.21*i), 1.95-.1*Math.abs(i-4), .4, .24);
    for (let i=0; i<6; i++) feather(side*.22,10.05+.05*i, turn(-.35+.24*i), 1.05, .32, .4);
    feather(side*.12,9.85, turn(-1.2), .95,.28,.26);
  }
  feather(0,9.85, -Math.PI/2, 1, .34,.32);
  feather(0,9.6, Math.PI/2, 1.12,.62,.55);
  feather(0,10.5, Math.PI/2-.35, .52,.3,.62);
}

// =========================================================================
// EXPLORATORIUM (PIER 15) — Exact DataSF 235m Waterfront Pier (+35.4° NE)
// =========================================================================
function buildExploratorium(g: GeoBuilder) {
  const f = g.frame(-122.39777, 37.8018, 35.4);
  const apron: RGB = [0.38, 0.4, 0.42];
  const ochre: RGB = [0.85, 0.68, 0.45];
  const steel: RGB = [0.51, 0.59, 0.66];
  const white: RGB = [0.85, 0.88, 0.88];
  const glass: RGB = [0.23, 0.58, 0.72];
  const solar: RGB = [0.06, 0.16, 0.29];

  g.box(f, 0, 0, 244, 60, .25, 2.2, apron);
  // Historic bulkhead with a projecting central entrance.
  g.box(f, -108, 0, 24, 54, 2.2, 16.5, ochre, MAT_BEAUX_WIN);
  g.gableRoof(f, -108, 0, 25, 55, 16.5, 3, [0.5, 0.31, 0.23], ochre, MAT_STONE, false);
  g.box(f, -120, 0, 4, 19, 2.2, 18, ochre);
  g.box(f, -120, 0, 5.6, 20, 18, 19.5, white);
  g.box(f, -122, 0, .85, 14, 2.4, 13, glass, MAT_GLASS_MOD);
  g.box(f, -123, 0, 5, 17, 7.1, 7.7, steel);
  for (let y = -24; y <= 24; y += 6)
    g.box(f, -120.4, y, 1.2, 1, 2.2, 16.85, white);

  // Daylight enters through the long clerestory between the PV arrays.
  g.box(f, -4.5, 0, 185, 44, 2.2, 12.5, steel, MAT_GLASS_MOD, white);
  g.box(f, -4, 0, 178, 12, 12.5, 16.6, glass, MAT_GLASS_MOD, steel);
  g.gableRoof(f, -4, 0, 181, 13, 16.6, 1.6, steel, white, MAT_STONE);
  for (const side of [-1, 1]) {
    for (let x = -88; x <= 80; x += 8) {
      g.box(f, x, side*22, .55, .98, 2.2, 13, white);
      g.box(f, x, side*6, .42, .86, 13, 16.9, white);
    }
    for (let x = -77; x <= 67; x += 36)
      g.box(f, x, side*14, 34.5, 13.6, 12.5, 13.25, steel, MAT_STEEL, solar, MAT_PV);
    g.box(f, -4, side*23, 180, 3.8, 8, 8.55, steel);
    g.box(f, 0, side*29.6, 241, .45, 2.2, 3.5, white, MAT_STEEL);
  }
  // Project the upper glass gallery beyond the narrow ground floor.
  g.box(f, 102, 0, 21, 29, 2.2, 9, steel, MAT_GLASS_MOD);
  g.box(f, 103, 0, 31, 40, 9, 9.8, white);
  g.box(f, 103, 0, 29, 37, 9.8, 18, glass, MAT_GLASS_MOD);
  g.box(f, 103, 0, 32, 41, 18, 18.8, white);
  g.box(f, 103, 0, 25, 34, 18.8, 19.2, steel, MAT_STEEL, solar, MAT_PV);
  for (let y = -18; y <= 18; y += 3)
    g.box(f, 117.55, y, .6, .3, 9.8, 18.24, white);
}
