import { mkdirSync, writeFileSync } from "node:fs";
import { catalog } from "../src/lib/static";
import { cardImage } from "../src/lib/card";

// The portfolio serves static files. Render the same API responses at export.
async function render() {
  const ids = {
    org: catalog.orgs.map((o) => o.id),
    building: catalog.sites.map((s) => s.id.slice(2)),
    district: catalog.districts.features.map((d) => d.properties.id),
  };
  for (const kind of ["org", "building", "district"] as const) {
    const dir = (process.env.OG_DIR ?? "site/og") + "/" + kind;
    mkdirSync(dir, { recursive: true });
    for (const id of ids[kind]) {
      const response = await cardImage(kind, id);
      writeFileSync(
        dir + "/" + id + ".png",
        new Uint8Array(await response.arrayBuffer()),
      );
    }
    console.log(kind, ids[kind].length, "cards");
  }
}
void render();
