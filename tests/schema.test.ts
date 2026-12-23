import { describe, it, expect } from "vitest";
import { validate } from "../src/lib/schema";
import { compile, floorInfo } from "../scripts/pipeline/04-validate";
import { districts } from "../scripts/pipeline/02-geocode";
import blocked from "../data/sf/maildrops.json";

describe("Map integrity", () => {
  const source = compile();
  const ids = districts.features.map((f) => f.properties.id);
  it.each([
    "orphan",
    "duplicate primary",
    "invalid polygon",
    "mailbox",
    "residential registration",
    "duplicate name",
    "legal suffix",
    "long description",
    "missing source",
    "broken reference",
  ])("rejects %s", (cause) => {
    const data = structuredClone(source);
    const o = data.orgs[0];
    const t = data.tenancies.find((t) => t.confidence === "registered")!;
    const b = data.buildings.find((b) => b.id === t.buildingId)!;
    switch (cause) {
      case "orphan":
        data.tenancies = data.tenancies.filter((t) => t.orgId !== o.id);
        break;
      case "duplicate primary":
        data.tenancies.find((t) => !t.primary)!.primary = true;
        break;
      case "invalid polygon":
        b.footprint.coordinates = [];
        break;
      case "mailbox":
        b.addresses.push("548 Market Street Suite 300");
        break;
      case "residential registration":
        b.commercial = false;
        break;
      case "duplicate name":
        o.name = data.orgs[1].name;
        break;
      case "legal suffix":
        o.name += " Inc.";
        break;
      case "long description":
        o.oneLiner = "x".repeat(96);
        break;
      case "missing source":
        o.sources = [];
        break;
      case "broken reference":
        t.buildingId = "b-missing";
        break;
    }
    expect(() => validate(data, blocked, ids)).toThrow();
  });
  it("separates reported floors and suite inferences", () => {
    expect(floorInfo("Suite 1450", 32, true)).toMatchObject({
      floors: [14],
      floorsSource: "suite-heuristic",
    });
    expect(floorInfo("Suite 5000", 5, true).floors).toEqual([]);
    expect(floorInfo("Fl 8", 11, false).floors).toEqual([8]);
    expect(floorInfo("171 2nd St 6th Flr", 6, true)).toMatchObject({
      floors: [6],
      floorsSource: "registration",
    });
    expect(floorInfo("235 Montgomery St #1000", 32, true)).toMatchObject({
      floors: [10],
      floorsSource: "suite-heuristic",
    });
  });
});
