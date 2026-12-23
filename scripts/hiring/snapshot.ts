import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { Hiring, type Org, type RoleItem } from "../../src/lib/schema";
import {
  feed,
  boardUrl,
  matchesEmployer,
  type Board,
  type Read,
  type Job,
} from "./boards";
import { classifyEmpType, classifyWorkplace, family, inSF, onlySF } from "./classify";

const week = 7 * 86400000;

// A place that says only how the job is worked, not where ("Hybrid").
const modeOnly = (p: string) =>
  !p.trim() || /^(?:hybrid|on-?site|in[- ]?person|in[- ]office)$/i.test(p.trim());

/**
 * Hired in San Francisco and nowhere else: every place the posting names
 * is San Francisco, and it is not open to remote work. A posting for
 * "San Francisco or New York" is a New York job too, so it is left out.
 */
export function sfOnly(job: Job, employer = "") {
  const places = job.places.filter((p) => !modeOnly(p));
  return (
    !job.remote &&
    places.length > 0 &&
    places.every((p) => onlySF(p, employer))
  );
}

function summarize(jobs: Job[], now: number, employer = "") {
  const unique = [...new Map(jobs.map((job) => [job.url, job])).values()];
  const sf = unique.filter((j) => sfOnly(j, employer));
  const roles: RoleItem[] = sf
    .map((j) => ({
      title: j.title,
      url: j.url,
      family: family(j.title),
      dept: j.dept,
      empType: classifyEmpType(j.title, j.empType),
      workplace: classifyWorkplace(j.places, j.workplaceType, j.remote),
      salary: j.salary,
      location: j.places.find(inSF) || "San Francisco, CA",
      postedAt:
        j.postedAt && Number.isFinite(Date.parse(j.postedAt))
          ? new Date(j.postedAt).toISOString()
          : undefined,
    }))
    .sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? ""));

  const families: Hiring["families"] = {};
  const jobTypes: Hiring["jobTypes"] = {};
  const workplaces: Hiring["workplaces"] = {};
  for (const role of roles) {
    families[role.family] = (families[role.family] ?? 0) + 1;
    if (role.empType) jobTypes[role.empType] = (jobTypes[role.empType] ?? 0) + 1;
    if (role.workplace)
      workplaces[role.workplace] = (workplaces[role.workplace] ?? 0) + 1;
  }

  const recent = roles.filter(
    (r) =>
      r.postedAt &&
      Date.parse(r.postedAt) > now - week &&
      Date.parse(r.postedAt) <= now,
  );

  return {
    roles,
    summary: {
      status: sf.length ? ("hiring" as const) : ("no-sf-roles" as const),
      sfRoles: sf.length,
      totalRoles: unique.length,
      remoteRoles: unique.filter(
        (j) =>
          !j.places.some(inSF) &&
          (j.remote ||
            j.places.some(
              (p) =>
                /\bremote\b/i.test(p) && !/\b(?:no|non)[- ]remote/i.test(p),
            )),
      ).length,
      families,
      jobTypes,
      workplaces,
      new7d: recent.length || undefined,
      top: roles.slice(0, 6).map((r) => ({
        title: r.title,
        url: r.url,
        family: r.family,
        dept: r.dept,
        empType: r.empType,
        workplace: r.workplace,
        salary: r.salary,
        postedAt: r.postedAt,
      })),
      hasJobFile: roles.length > 0,
    },
  };
}

export async function snapshot(
  org: Org,
  board: Board | undefined,
  read: Read,
  now: number,
  previous?: Hiring,
  writeJobFiles = false,
): Promise<Hiring> {
  const base = { orgId: org.id, checkedAt: new Date(now).toISOString() };
  if (board) {
    try {
      const result = await feed(board, read);
      if (
        result.jobs.length &&
        !board.linked &&
        !matchesEmployer(org, board, result) &&
        !org.links.careers?.startsWith(boardUrl(board) + "/")
      )
        throw Error("Employer mismatch");
      const { roles, summary } = summarize(result.jobs, now, org.name);
      const file = `public/data/sf/jobs/${org.id}.json`;
      // No San Francisco roles left: an old list must not outlive the count.
      if (writeJobFiles && !roles.length && existsSync(file)) rmSync(file);
      if (writeJobFiles && roles.length > 0) {
        mkdirSync("public/data/sf/jobs", { recursive: true });
        writeFileSync(
          file,
          JSON.stringify({
            orgId: org.id,
            source: board.provider,
            boardUrl: boardUrl(board),
            checkedAt: base.checkedAt,
            roles,
          }),
        );
      }
      return Hiring.parse({
        ...base,
        ...summary,
        source: board.provider,
        boardUrl: boardUrl(board),
      });
    } catch {
      console.warn("Board unavailable:", org.id);
    }
  }
  const valid =
    previous &&
    previous.orgId === org.id &&
    now - Date.parse(previous.checkedAt) < week &&
    previous.status !== "unknown";
  // YC's "is hiring" flag names no city, so it is no San Francisco signal.
  if (valid && previous.source !== "yc") return previous;
  return { ...base, status: "unknown" };
}
