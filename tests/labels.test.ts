import { describe, it, expect } from "vitest";
import { rank, type Lens } from "../src/lib/priority";
import type { Site } from "../src/lib/catalog";
import type { Org } from "../src/lib/schema";
import { facadeBands, orgBrandPalette } from "../src/lib/colors";

const org = (id: string, tier: Org["tier"]) =>
  ({ id, name: id, tier, kind: "company" }) as Org;
const site = (...orgs: Org[]) =>
  ({
    id: "b1",
    tenants: orgs.map((o, i) => ({ orgId: o.id, org: o, rank: i, floors: [] })),
  }) as unknown as Site;
const lens = (extra: Partial<Lens> = {}) =>
  ({ mode: "All", hiring: false, query: false, ...extra }) as Lens;

describe("Map label candidates for a shared building", () => {
  it("lists every tenant, best first, so the label can fall back", () => {
    const r = rank(site(org("c", "C"), org("s", "S"), org("b", "B")), lens());
    expect(r.org?.id).toBe("s");
    expect(r.orgs.map((o) => o.id)).toEqual(["s", "b", "c"]);
  });

  it("only offers tenants the current tab shows", () => {
    const r = rank(
      site(org("s", "S"), org("b", "B")),
      lens({ visible: new Set(["b"]) }),
    );
    expect(r.orgs.map((o) => o.id)).toEqual(["b"]);
  });
});

describe("A shared building's facade colors", () => {
  // Tenants in order of importance; floors[i] are tenant i's known floors.
  const tower = (floors: number[][], storeys = 10) =>
    ({
      id: "b1",
      tenants: floors.map((f, i) => ({
        orgId: `o${i}`,
        org: org(`o${i}`, "B"),
        rank: i,
        floors: f,
      })),
      floors: storeys,
      heightM: storeys * 3.8,
      displayHeightM: storeys * 3.8,
    }) as unknown as Site;
  const who = (site: Site) =>
    facadeBands(site).map((b) => b.pal.hex);
  const hex = (i: number) => orgBrandPalette(org(`o${i}`, "B")).hex;

  it("colors a company only on the floors it is known to hold", () => {
    const bands = facadeBands(tower([[], [3, 4]]));
    // Top: lead above floor 4; floors 3-4: second company; below: lead.
    expect(bands.map((b) => b.pal.hex)).toEqual([hex(0), hex(1), hex(0)]);
    expect(bands[0].lo).toBeCloseTo(4 * 3.8);
    expect(bands[1].lo).toBeCloseTo(2 * 3.8);
    expect(bands[0].hi).toBe(Infinity);
    expect(bands[2].lo).toBe(-Infinity);
  });

  it("stays one color when no other company's floor is known", () => {
    expect(who(tower([[], [], []]))).toEqual([hex(0)]);
    expect(who(tower([[2], []]))).toEqual([hex(0)]);
  });

  it("gives a shared floor to the more important company", () => {
    expect(who(tower([[], [5], [5]]))).toEqual([hex(0), hex(1), hex(0)]);
  });
});
