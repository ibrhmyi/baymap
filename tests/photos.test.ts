import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { officePhotos } from "../src/lib/officePhotos";
import { compile } from "../scripts/pipeline/04-validate";

it("shows an office photo only where that company is, with its credit", () => {
  const { tenancies } = compile();
  for (const [org, photo] of Object.entries(officePhotos)) {
    expect(existsSync(`public/offices/${org}.webp`), org).toBe(true);
    const here = tenancies.find((t) => t.orgId === org && t.buildingId === photo!.site);
    expect(here, `${org} at ${photo!.site}`).toBeDefined();
    expect(here!.role).not.toBe("former");
    expect(photo!.by).toBeTruthy();
    expect(photo!.license).toMatch(/^(CC0|CC BY(-SA)?) \d/);
    expect(photo!.terms).toMatch(/^https:\/\/creativecommons\.org\//);
  }
});
