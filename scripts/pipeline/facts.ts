/**
 * When each mapped building went up and what it is built of, from the San
 * Francisco Assessor's secured property roll. The map draws brick, stone,
 * concrete and glass from it. A building is recorded only when a parcel's own
 * point falls inside its footprint; the largest such improvement wins.
 *
 *   npx tsx scripts/pipeline/facts.ts         → data/sf/building-facts.json
 *   npx tsx scripts/pipeline/facts.ts --new   the same, asking only about buildings not yet in it
 *
 * Each entry is [year built, construction type]. Types are the assessor's:
 * A fireproofed steel, B reinforced concrete, C brick or block, D wood,
 * S light steel; "" where the roll does not say.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { bbox } from "@turf/bbox";
import type { Feature, Polygon, MultiPolygon, Point } from "geojson";

const ROLL = "https://data.sf.gov/resource/wv5m-vpq2.json";
const YEAR = "2023";
type Parcel = {
  year_property_built?: string;
  construction_type?: string;
  property_area?: string;
  the_geom?: Point;
};

async function main() {
  const { features } = JSON.parse(
    readFileSync("public/data/sf/buildings.geojson", "utf8"),
  ) as { features: Feature<Polygon | MultiPolygon, { id: string }>[] };
  const facts: Record<string, [number, string]> = process.argv.includes("--new")
    ? JSON.parse(readFileSync("data/sf/building-facts.json", "utf8"))
    : {};
  const queue = features.filter((f) => !facts[f.properties.id]);
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      for (let f = queue.pop(); f; f = queue.pop()) {
        const [w, s, e, n] = bbox(f);
        const query = new URLSearchParams({
          $select: "year_property_built,construction_type,property_area,the_geom",
          $where: `within_box(the_geom,${n},${w},${s},${e}) and closed_roll_year='${YEAR}'`,
          $limit: "1000",
        });
        const answer = await fetch(`${ROLL}?${query}`);
        if (!answer.ok) throw Error(`${f.properties.id}: ${answer.status}`);
        const [best] = ((await answer.json()) as Parcel[])
          .filter(
            (p) =>
              Number(p.year_property_built) > 1800 &&
              // 1900 with no construction type is the roll's way to say it does not know.
              !(Number(p.year_property_built) === 1900 && !p.construction_type?.trim()) &&
              p.the_geom &&
              booleanPointInPolygon(p.the_geom, f),
          )
          .sort((a, b) => Number(b.property_area) - Number(a.property_area));
        if (best)
          facts[f.properties.id] = [
            Number(best.year_property_built),
            /^[ABCDS]$/.test(best.construction_type ?? "") ? best.construction_type! : "",
          ];
      }
    }),
  );
  const rows = Object.entries(facts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, fact]) => `  ${JSON.stringify(id)}: ${JSON.stringify(fact)}`);
  writeFileSync("data/sf/building-facts.json", `{\n${rows.join(",\n")}\n}\n`);
  console.log(rows.length, "of", features.length, "buildings dated");
}
void main();
