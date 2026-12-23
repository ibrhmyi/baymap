import { existsSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { z } from "zod";
import { Hiring, type Org } from "../../src/lib/schema";
import { orgs } from "../../public/data/sf/orgs.json";
import ats from "../../data/sf/ats.json";
import { Board } from "./boards";
import { client, pool } from "./network";
import { snapshot } from "./snapshot";

async function refresh() {
  const start = Date.now();
  const read = client(AbortSignal.timeout(220000));
  const path = "public/data/sf/hiring.json";
  const previous = existsSync(path)
    ? Hiring.array().parse(JSON.parse(readFileSync(path, "utf8")))
    : [];
  const last = new Map(previous.map((job) => [job.orgId, job]));
  const boards = z.record(Board).parse(ats);
  const companies = (orgs as Org[]).filter((o) => o.kind === "company");
  const rows: Hiring[] = [];
  await pool(companies, async (o) => {
    rows.push(
      await snapshot(
        o,
        boards[o.id],
        read,
        start,
        last.get(o.id),
        true,
      ),
    );
  });
  const known = rows.filter((r) => r.status !== "unknown").length;
  console.log(
    known,
    "of",
    companies.length,
    "companies known,",
    rows.filter((r) => r.status === "hiring").length,
    "hiring,",
    Date.now() - start,
    "ms",
  );
  const json = JSON.stringify(
    rows.sort((a, b) => a.orgId.localeCompare(b.orgId)),
  );
  if (gzipSync(json).byteLength > 260000)
    throw Error("Hiring snapshot too large: " + gzipSync(json).byteLength);
  writeFileSync(path + ".tmp", json);
  renameSync(path + ".tmp", path);
}
void refresh();
