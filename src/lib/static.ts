import { readFileSync } from "node:fs";
import { buildCatalog, type Selection } from "./catalog";
import { details } from "./view";
function read(name: string) {
  return JSON.parse(readFileSync("public/data/sf/" + name, "utf8"));
}
const { orgs, tenancies } = read("orgs.json");
export const catalog = buildCatalog(
  orgs,
  tenancies,
  read("buildings.geojson"),
  read("districts.geojson"),
  [],
);
export type Params = { params: Promise<{ id: string }> };
export function route(kind: Selection["kind"], id: string) {
  return details(catalog, { kind, id: kind === "building" ? "b-" + id : id });
}
