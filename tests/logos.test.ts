import { existsSync } from "node:fs";
import * as icons from "simple-icons";
import { describe, expect, it } from "vitest";
import data from "../public/data/sf/orgs.json";
import { CHECKED_MARKS, iconSetMark } from "../scripts/pipeline/icon-marks";

const orgs = data.orgs as { id: string; name: string; domain?: string }[];
const slugs = new Set(Object.values(icons).flatMap((icon) => ("slug" in icon ? [icon.slug] : [])));
const inSet = (key: string) =>
  slugs.has(key) || existsSync("node_modules/@lobehub/icons-static-svg/icons/" + key + ".svg");

describe("logos from an icon set", () => {
  it("never match a company by name alone", () => {
    const sameName = orgs.filter((o) => inSet(o.id.replaceAll("-", "")) && !CHECKED_MARKS[o.id]);
    // Hive the AI company and Hive the thermostat share a name, and so do these pairs.
    expect(sameName.map((o) => o.id)).toEqual(expect.arrayContaining(["hive", "matrix", "affinity", "pocket", "helium"]));
    for (const o of sameName) expect(iconSetMark(o.id, o.domain), o.name).toBeUndefined();
  });

  it("need the website the mark was checked against", () => {
    expect(iconSetMark("stripe", "stripe.com")).toBeDefined();
    expect(iconSetMark("stripe", "stripe.example")).toBeUndefined();
    expect(iconSetMark("stripe")).toBeUndefined();
  });

  it("keep every checked entry true to the directory", () => {
    const byId = new Map(orgs.map((o) => [o.id, o]));
    for (const [id, [domain, icon]] of Object.entries(CHECKED_MARKS)) {
      expect(inSet(icon) || id === "y-combinator", id).toBe(true);
      const org = byId.get(id);
      if (org) expect(org.domain, id).toBe(domain);
    }
  });
});
