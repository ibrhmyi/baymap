import { describe, it, expect } from "vitest";
import { rankTenants } from "../scripts/pipeline/lead";
import shipped from "../public/data/sf/orgs.json";
import type { Org, Tenancy } from "../src/lib/schema";

const src = { label: "test", url: "https://example.com", checkedAt: "2026-12-18" };
function tenancy(orgId: string, extra: Partial<Tenancy> = {}): Tenancy {
  return {
    orgId,
    buildingId: "b1",
    address: "1 Main St",
    role: "office",
    primary: true,
    floors: [],
    confidence: "registered",
    source: src,
    ...extra,
  };
}
const org = (id: string, extra: Partial<Org> = {}) =>
  ({ id, tier: "C", ...extra }) as Org;

describe("Rooftop and facade order", () => {
  it("puts a headquarters or run campus ahead of a higher tier", () => {
    const out = rankTenants(
      [tenancy("big"), tenancy("host", { role: "campus" })],
      [org("big", { tier: "A" }), org("host")],
    );
    expect(out.find((t) => t.rank === 0)!.orgId).toBe("host");
  });

  it("ranks by tier, then extra floors, then size", () => {
    const out = rankTenants(
      [
        tenancy("one-floor", { floors: [3] }),
        tenancy("public", {}),
        tenancy("three-floors", { floors: [4, 5, 6] }),
        tenancy("tier-b"),
      ],
      [
        org("one-floor", { teamSize: "11-50" }),
        org("public", { stage: "public" }),
        org("three-floors"),
        org("tier-b", { tier: "B" }),
      ],
    );
    const order = [...out].sort((a, b) => a.rank - b.rank).map((t) => t.orgId);
    expect(order).toEqual(["tier-b", "three-floors", "public", "one-floor"]);
  });

  it("ships ranks 0..n-1 in every building", () => {
    const byBuilding = new Map<string, number[]>();
    for (const t of shipped.tenancies as (Tenancy & { rank?: number })[])
      byBuilding.set(t.buildingId, [...(byBuilding.get(t.buildingId) ?? []), t.rank!]);
    for (const ranks of byBuilding.values())
      expect([...ranks].sort((a, b) => a - b)).toEqual(ranks.map((_, i) => i));
  });
});
