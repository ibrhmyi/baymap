import { californiaCenter } from "../src/lib/californiaCenter";
import { bayBridge } from "../src/lib/bayBridge";
import { rinconPark } from "../src/lib/rinconPark";
import { busBridge } from "../src/lib/busBridge";
import { financialDistrict } from "../src/lib/financialDistrict";
import { gianniniPlaza } from "../src/lib/gianniniPlaza";
import { glassOffices } from "../src/lib/glassOffices";
import { marathonPlaza } from "../src/lib/marathonPlaza";
import { pyramidPlaza } from "../src/lib/pyramidPlaza";
import { sunTerrace } from "../src/lib/sunTerrace";
import { greenHouse } from "../src/lib/greenHouse";
import { layersTerraces } from "../src/lib/layersTerraces";
import { canyon } from "../src/lib/canyon";
import { verde } from "../src/lib/verde";
import { chinaBasinPark } from "../src/lib/chinaBasinPark";
import { walruses } from "../src/lib/walruses";
import { washingtonTower } from "../src/lib/washingtonTower";
import { kqed } from "../src/lib/kqed";
import { newMontgomery33 } from "../src/lib/newMontgomery33";
import { natoma415 } from "../src/lib/natoma415";
import { sutter450 } from "../src/lib/sutter450";
import { museumTower } from "../src/lib/museumTower";
import { market388 } from "../src/lib/market388";
import { hooperAlley } from "../src/lib/hooperAlley";
import { crownZellerbach } from "../src/lib/crownZellerbach";
import { dolby } from "../src/lib/dolby";
import { visaTerraces } from "../src/lib/visaTerraces";
import { maritimePlaza } from "../src/lib/maritimePlaza";
import { oneMontgomery } from "../src/lib/oneMontgomery";
import { gapBase } from "../src/lib/gapBase";
import { foundryTerraces } from "../src/lib/foundryTerraces";
import { fremont199 } from "../src/lib/fremont199";
import { newMontgomery90 } from "../src/lib/newMontgomery90";
import { standardOil } from "../src/lib/standardOil";
import { main221 } from "../src/lib/main221";
import { hammsBuilding } from "../src/lib/hammsBuilding";
import { mission201 } from "../src/lib/mission201";
import { folsom680 } from "../src/lib/folsom680";
import { mission350 } from "../src/lib/mission350";
import { montgomery101 } from "../src/lib/montgomery101";
import { parkTower } from "../src/lib/parkTower";
import { genentechHall } from "../src/lib/genentechHall";
import { fremont181 } from "../src/lib/fremont181";
import { piers } from "../src/lib/harbor";
import { MAT_FOLIAGE, MAT_STONE } from "../src/lib/materials";
import { expect, test } from "vitest";
import type { MercatorCoordinate } from "maplibre-gl";
import { islandLandmarks } from "../src/lib/alcatraz";
import { goldenGate } from "../src/lib/goldenGate";
import { ballpark } from "../src/lib/ballpark";
import { civicCenter } from "../src/lib/civicCenter";
import { ferryBuilding } from "../src/lib/ferryBuilding";
import { coitTower, exploratorium } from "../src/lib/northWaterfront";
import { redwoodPark } from "../src/lib/redwoodPark";
import { transamericaPlaza } from "../src/lib/transamericaPlaza";
import { salesforcePark } from "../src/lib/salesforcePark";
import { salesforceTower } from "../src/lib/salesforceTower";
import { willieMaysPlaza } from "../src/lib/willieMaysPlaza";
import { bascule } from "../src/lib/bascule";
import { southBeachHarbor } from "../src/lib/southBeachHarbor";
import { dragonGate } from "../src/lib/dragonGate";
import { unionSquare } from "../src/lib/unionSquare";
import { jewishMuseum } from "../src/lib/jewishMuseum";
import { oldMint } from "../src/lib/oldMint";
import { emporium } from "../src/lib/emporium";
import { hyattRegency } from "../src/lib/hyattRegency";
import { federalBuilding } from "../src/lib/federalBuilding";
import { courthouse } from "../src/lib/courthouse";
import { cableCars } from "../src/lib/cableCars";
import { ferryGates } from "../src/lib/ferryGates";
import { graceCathedral } from "../src/lib/graceCathedral";
import { nobHill } from "../src/lib/nobHill";
import { ghirardelli } from "../src/lib/ghirardelli";
import { pier39 } from "../src/lib/pier39";
import { palaceHotel } from "../src/lib/palaceHotel";
import { sentinelBuilding } from "../src/lib/sentinelBuilding";
import { marketMonuments } from "../src/lib/marketMonuments";
import { oldSaintMarys } from "../src/lib/oldSaintMarys";
import { fortMason } from "../src/lib/fortMason";
import { assumptionCathedral } from "../src/lib/assumptionCathedral";
import { peterAndPaul } from "../src/lib/peterAndPaul";
import { flowerConservatory } from "../src/lib/flowerConservatory";
import { warMemorial } from "../src/lib/warMemorial";
import { lombardStreet } from "../src/lib/lombardStreet";
import { missionDolores } from "../src/lib/missionDolores";
import { symphonyHall } from "../src/lib/symphonyHall";
import { aquaticPark } from "../src/lib/aquaticPark";
import { castroTheatre } from "../src/lib/castroTheatre";
import { legionOfHonor } from "../src/lib/legionOfHonor";
import { civicAuditorium } from "../src/lib/civicAuditorium";
import { templeOfMusic } from "../src/lib/templeOfMusic";
import { pacificUnion } from "../src/lib/pacificUnion";
import { bankOfCalifornia } from "../src/lib/bankOfCalifornia";
import { hiberniaBank } from "../src/lib/hiberniaBank";
import { saintIgnatius } from "../src/lib/saintIgnatius";
import { templeEmanuEl } from "../src/lib/templeEmanuEl";
import { columbarium } from "../src/lib/columbarium";
import { beachChalet } from "../src/lib/beachChalet";
import { montgomeryBarracks } from "../src/lib/montgomeryBarracks";
import { chinatownPagodas } from "../src/lib/chinatownPagodas";
import { cliffHouse } from "../src/lib/cliffHouse";
import { haasLilienthal } from "../src/lib/haasLilienthal";
import { teaGarden } from "../src/lib/teaGarden";
import { windmills } from "../src/lib/windmills";
import { peacePagoda } from "../src/lib/peacePagoda";
import { levisPlaza } from "../src/lib/levisPlaza";
import { letterman } from "../src/lib/letterman";
import { yerbaBuena } from "../src/lib/yerbaBuena";
import { bayfrontPark } from "../src/lib/bayfrontPark";
import { sfmoma } from "../src/lib/sfmoma";
import { thriveCity } from "../src/lib/thriveCity";
import { paintedLadies } from "../src/lib/steiner";
import { westernLandmarks } from "../src/lib/westernLandmarks";
import { LANDMARK_BUILDERS, buildLandmarkGeometry } from "../src/lib/landmarks3d";

// Minimal MercatorCoordinate stand-in (same maths as MapLibre) so the meshes
// can be built without a browser.
const R = 6371008.8;
const circumference = (lat: number) =>
  2 * Math.PI * R * Math.cos((lat * Math.PI) / 180);
const MC = {
  fromLngLat([lng, lat]: [number, number], alt = 0) {
    const y =
      (180 -
        (180 / Math.PI) *
          Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))) /
      360;
    return { x: (180 + lng) / 360, y, z: alt / circumference(lat) };
  },
} as unknown as typeof MercatorCoordinate;

type Tri = { p: number[][]; n: number[]; d: number; lm: string; idx: number };

/** Signed-area polygon clip of two convex 2D polygons (CCW) → overlap area */
function overlap(a: number[][], b: number[][]) {
  let out = a;
  for (let i = 0; i < b.length && out.length; i++) {
    const A = b[i];
    const B = b[(i + 1) % b.length];
    const side = (P: number[]) =>
      (B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0]);
    const cut = (P: number[], Q: number[]) => {
      const t = side(P) / (side(P) - side(Q));
      return [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
    };
    const inp = out;
    out = [];
    for (let k = 0; k < inp.length; k++) {
      const P = inp[k];
      const Q = inp[(k + 1) % inp.length];
      if (side(Q) > 1e-9) {
        if (side(P) <= 1e-9) out.push(cut(P, Q));
        out.push(Q);
      } else if (side(P) > 1e-9) out.push(cut(P, Q));
    }
  }
  let area = 0;
  for (let k = 0; k < out.length; k++) {
    const P = out[k];
    const Q = out[(k + 1) % out.length];
    area += P[0] * Q[1] - Q[0] * P[1];
  }
  return Math.abs(area) / 2;
}

test.each([
  { name: "downtown", models: [...LANDMARK_BUILDERS, ...ferryBuilding, ...coitTower, ...exploratorium, ...gianniniPlaza, ...californiaCenter, ...civicCenter, ...sfmoma, ...redwoodPark, ...transamericaPlaza, ...salesforcePark, ...busBridge, ...salesforceTower, ...financialDistrict] },
  { name: "city icons", models: [...haasLilienthal, ...templeEmanuEl, ...columbarium, ...beachChalet, ...montgomeryBarracks, ...chinatownPagodas, ...cliffHouse, ...yerbaBuena, ...unionSquare, ...dragonGate, ...jewishMuseum, ...oldMint, ...emporium, ...hyattRegency, ...federalBuilding, ...courthouse, ...cableCars, ...ferryGates, ...graceCathedral, ...nobHill, ...ghirardelli, ...pier39, ...palaceHotel, ...sentinelBuilding, ...marketMonuments, ...oldSaintMarys, ...letterman, ...levisPlaza, ...fortMason, ...assumptionCathedral, ...peterAndPaul, ...flowerConservatory, ...warMemorial, ...missionDolores, ...symphonyHall, ...peacePagoda, ...legionOfHonor, ...castroTheatre, ...aquaticPark, ...lombardStreet, ...windmills, ...teaGarden, ...civicAuditorium, ...saintIgnatius, ...hiberniaBank, ...templeOfMusic, ...pacificUnion] },
  { name: "181 Fremont up close", models: fremont181 },
  { name: "Mission Bay and SoMa arenas", models: [...ballpark, ...thriveCity, ...bascule, ...willieMaysPlaza, ...southBeachHarbor, ...bayfrontPark] },
  { name: "glass offices", models: [...glassOffices, ...marathonPlaza, ...pyramidPlaza, ...sunTerrace, ...greenHouse, ...genentechHall, ...visaTerraces, ...layersTerraces, ...canyon, ...verde, ...parkTower, ...maritimePlaza, ...chinaBasinPark, ...dolby, ...oneMontgomery, ...gapBase, ...crownZellerbach, ...hooperAlley, ...montgomery101, ...hammsBuilding, ...market388, ...museumTower, ...sutter450, ...mission201, ...mission350, ...folsom680, ...bankOfCalifornia, ...foundryTerraces, ...natoma415, ...fremont199, ...newMontgomery33, ...kqed, ...walruses, ...newMontgomery90, ...standardOil, ...main221, ...washingtonTower] },
  { name: "Golden Gate", models: goldenGate },
  { name: "Bay Bridge", models: [...bayBridge, ...rinconPark] },
  { name: "western neighborhoods", models: [...paintedLadies, ...westernLandmarks] },
  { name: "Alcatraz", models: islandLandmarks },
  { name: "harbor", models: piers },
])("$name meshes have no coplanar overlapping faces (z-fighting)", ({ models }) => {
  const { builder, ranges } = buildLandmarkGeometry(MC, models);
  const S = builder.solid;
  const unit = 1 / circumference(37.79);
  const tris: Tri[] = [];
  for (let v = 0; v < S.length / 14; v += 3) {
    const p = [0, 1, 2].map((k) => {
      const o = (v + k) * 14;
      return [S[o] / unit, -S[o + 1] / unit, S[o + 2] / unit];
    });
    const a = p[1].map((x, i) => x - p[0][i]);
    const b = p[2].map((x, i) => x - p[0][i]);
    let n = [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
    const len = Math.hypot(...n);
    if (len < 1e-4) continue;
    n = n.map((x) => x / len);
    const ax = [0, 1, 2].reduce((m, i) => (Math.abs(n[i]) > Math.abs(n[m]) ? i : m), 0);
    if (n[ax] < 0) n = n.map((x) => -x);
    const lm = ranges.find((r) => v >= r.start && v < r.end)!.name;
    tris.push({ p, n, d: n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2], lm, idx: v / 3 });
  }

  const TOL = 0.15; // metres: closer than this reads as coplanar on screen
  const buckets = new Map<string, Tri[]>();
  for (const t of tris) {
    const key = t.lm + "|" + t.n.map((x) => Math.round(x * 50)).join(",");
    (buckets.get(key) ?? buckets.set(key, []).get(key)!).push(t);
  }
  const flat = (t: Tri) => {
    const ax = [0, 1, 2].reduce((m, i) => (Math.abs(t.n[i]) > Math.abs(t.n[m]) ? i : m), 0);
    const [i, j] = [0, 1, 2].filter((k) => k !== ax);
    let pts = t.p.map((q) => [q[i], q[j]]);
    const s = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[2][0] - pts[0][0]) * (pts[1][1] - pts[0][1]);
    if (s < 0) pts = [pts[0], pts[2], pts[1]];
    const xs = pts.map(([x]) => x);
    const ys = pts.map(([, y]) => y);
    return {
      pts, scale: 1 / Math.abs(t.n[ax]),
      left: Math.min(...xs), right: Math.max(...xs),
      bottom: Math.min(...ys), top: Math.max(...ys),
    };
  };

  const offenders: string[] = [];
  for (const group of buckets.values()) {
    if (group.length < 2) continue;
    group.sort((x, y) => x.d - y.d);
    // Thousands of faces share the same plane on steps and waterfront
    // paths. Clip only pairs whose projected bounds overlap.
    const projected = group.map(flat);
    for (let i = 0; i < group.length; i++) {
      const A = group[i];
      const fa = projected[i];
      for (let j = i + 1; j < group.length && group[j].d - A.d < TOL + 0.5; j++) {
        const fb = projected[j];
        if (fa.right <= fb.left || fb.right <= fa.left ||
            fa.top <= fb.bottom || fb.top <= fa.bottom) continue;
        const B = group[j];
        // the two triangles of one quad share an edge, never an area
        if (Math.abs(B.idx - A.idx) === 1 && Math.floor(A.idx / 2) === Math.floor(B.idx / 2)) continue;
        const dist = Math.max(...B.p.map((q) => Math.abs(A.n[0] * q[0] + A.n[1] * q[1] + A.n[2] * q[2] - A.d)));
        if (dist > TOL) continue;
        const area = overlap(fa.pts, fb.pts) * fa.scale;
        if (area > 0.05) offenders.push(`${A.lm}: ${area.toFixed(2)} m²`);
      }
    }
  }
  expect(offenders).toEqual([]);
});

test("the Salesforce Park loop stays on the roof, including the diagonal west end", () => {
  const { builder, ranges } = buildLandmarkGeometry(MC);
  const { start, end } = ranges.find(r => r.name === "Salesforce Transit Center")!;
  const mesh = builder.solid;
  const roof: number[][][] = [];
  const path: number[][][] = [];
  for (let i = start * 14; i < end * 14; i += 42) {
    // Compare the local XY coordinates of the roof and the raised path.
    const triangle = [i, i + 14, i + 28];
    const face = () => triangle.map(j => [mesh[j + 10], mesh[j + 11]]);
    if (mesh[i + 13] === MAT_FOLIAGE && triangle.every(j => mesh[j + 12] === 21.5))
      roof.push(face());
    if (mesh[i + 13] === MAT_STONE && triangle.every(j => mesh[j + 12] === 21.72))
      path.push(face());
  }
  let total = 0;
  for (const triangle of path) {
    const area = overlap(triangle, triangle);
    const supported = roof.reduce((sum, piece) => sum + overlap(piece, triangle), 0);
    expect(supported).toBeCloseTo(area, 4);
    total += area;
  }
  expect(total).toBeGreaterThan(2700);
});
