import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { readData } from "@/lib/catalog";
import type { Hiring, RoleItem } from "@/lib/schema";
import { Age, families, jobTypeLabels, workplaceLabels } from "./HiringSummary";

const boards = {
  greenhouse: "Greenhouse",
  workday: "Workday",
  ashby: "Ashby",
  lever: "Lever",
  workable: "Workable",
  smartrecruiters: "SmartRecruiters",
  yc: "YC",
};

type JobFile = {
  orgId: string;
  roles: RoleItem[];
};

const PAGE = 20;

// Room for the largest count, so pills hold still as the numbers change.
const digits = (total = 0) => ({ minWidth: `${String(total).length}ch` });

type Facet = "family" | "empType" | "workplace";
type Picked = Partial<Record<Facet, string>>;
const matches = (role: RoleItem, picked: Picked) =>
  Object.entries(picked).every(
    ([facet, key]) => !key || role[facet as Facet] === key,
  );

export function HiringBlock({
  orgName,
  job,
  detail,
}: {
  orgName: string;
  job: Hiring;
  detail?: Hiring;
}) {
  const [fullRoles, setFullRoles] = useState<RoleItem[]>();
  const [picked, setPicked] = useState<Picked>({});
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const everything = useRef<HTMLButtonElement>(null);
  useEffect(() => setLimit(PAGE), [picked, query]);

  useEffect(() => {
    setPicked({});
    setQuery("");
    setFullRoles(undefined);

    if (!job.hasJobFile && !detail?.hasJobFile) return;
    const controller = new AbortController();
    readData<JobFile>(`jobs/${job.orgId}.json`, controller.signal)
      .then((file) => setFullRoles(file.roles))
      .catch(() => {
        /* fallback to detail.top */
      });
    return () => controller.abort();
  }, [job.orgId, job.hasJobFile, detail?.hasJobFile]);

  const allRoles = useMemo<RoleItem[]>(() => {
    if (fullRoles) return fullRoles;
    const top = detail?.top ?? job.top ?? [];
    return top.map((r) => ({
      title: r.title,
      url: r.url,
      family: (r.family as RoleItem["family"]) || "eng",
      dept: r.dept,
      empType: r.empType,
      workplace: r.workplace,
      salary: r.salary,
      postedAt: r.postedAt,
    }));
  }, [fullRoles, detail?.top, job.top]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allRoles.filter((r) => {
      if (!matches(r, picked)) return false;
      if (
        q &&
        !r.title.toLowerCase().includes(q) &&
        !(r.dept?.toLowerCase().includes(q) ?? false)
      )
        return false;
      return true;
    });
  }, [allRoles, picked, query]);

  // Boards often post one role several times (one per requisition); list it once.
  const postings = useMemo(() => {
    const groups = new Map<string, { role: RoleItem; openings: number }>();
    for (const role of filtered) {
      const key = [role.title, role.workplace, role.empType].join("|");
      const group = groups.get(key);
      if (group) group.openings++;
      else groups.set(key, { role, openings: 1 });
    }
    return [...groups.values()];
  }, [filtered]);

  if (!job.source || job.status === "unknown") return null;
  const yc = job.source === "yc";
  const active = job.status === "hiring";
  const rolesCount = fullRoles?.length ?? job.sfRoles ?? 0;

  // Counts follow the other filters, so a choice that would leave nothing
  // is dimmed. Until the full list arrives the summary's counts stand in.
  const count = (
    facet: Facet,
    key?: string,
    totals?: Partial<Record<string, number>>,
  ) =>
    fullRoles
      ? fullRoles.filter((r) => matches(r, { ...picked, [facet]: key })).length
      : key
        ? (totals?.[key] ?? 0)
        : rolesCount;
  const pills = (
    facet: Facet,
    labels: Record<string, string>,
    totals?: Partial<Record<string, number>>,
  ) =>
    Object.entries(labels)
      // A job type or work mode that every role shares filters nothing.
      .filter(([key]) => {
        const total = totals?.[key];
        return total && (facet === "family" || total < rolesCount);
      })
      .map(([key, label]) => {
        const on = picked[facet] === key;
        const n = count(facet, key, totals);
        return (
          <button
            key={key}
            type="button"
            className={
              (facet === "family" ? "fam-pill " : "jtype-pill ") +
              (on ? "seg-pill-active" : "")
            }
            aria-pressed={on}
            disabled={!n}
            onClick={() =>
              setPicked({ ...picked, [facet]: on ? undefined : key })
            }
          >
            {label} {facet === "family" && (
              <span style={digits(totals?.[key])}>{n}</span>
            )}
          </button>
        );
      });
  const modes = [
    ...pills("empType", jobTypeLabels, job.jobTypes),
    ...pills("workplace", workplaceLabels, job.workplaces),
  ];
  const chosen = [
    families[picked.family as keyof typeof families],
    jobTypeLabels[picked.empType as keyof typeof jobTypeLabels],
    workplaceLabels[picked.workplace as keyof typeof workplaceLabels],
  ].filter(Boolean);

  return (
    <section className="jobs" aria-label="Open SF roles">
      <div className="jobs-header">
        <strong className={active ? "positive" : ""}>
          {active && <span className="hiring-dot" aria-hidden="true" />}
          {yc
            ? active
              ? "Hiring (via YC)"
              : "No roles listed via YC"
            : active
              ? `Hiring in SF · ${rolesCount} ${rolesCount === 1 ? "role" : "roles"}`
              : "No SF roles listed"}
        </strong>
        {job.new7d ? (
          <span className="jobs-new">+{job.new7d} this week</span>
        ) : null}
      </div>

      {active && !yc && (
        <>
          {/* Clickable Discipline Filter Pills */}
          <div className="families" role="group" aria-label="Filter by discipline">
            <button
              ref={everything}
              type="button"
              className={
                "fam-pill " + (picked.family ? "" : "seg-pill-active")
              }
              aria-pressed={!picked.family}
              onClick={() => setPicked({ ...picked, family: undefined })}
            >
              All Roles <span style={digits(rolesCount)}>{count("family")}</span>
            </button>
            {pills("family", families, job.families)}
          </div>

          {/* Clickable Job Type & Work Mode Filters */}
          {modes.length > 0 && (
            <div
              className="job-types-row"
              role="group"
              aria-label="Filter by job type and work mode"
            >
              {modes}
            </div>
          )}

          {/* Inline Search inside large hiring boards */}
          {allRoles.length > 6 && (
            <div className="jobs-search">
              <Search />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${rolesCount} roles at ${orgName}…`}
                aria-label={`Search open roles at ${orgName}`}
              />
            </div>
          )}

          {postings.length === 0 ? (
            <div className="jobs-empty">
              <p role="status">
                No roles{query.trim() && <> for “{query.trim()}”</>}
                {chosen.length > 0 && <> under {chosen.join(" · ")}</>}
              </p>
              <button
                type="button"
                className="jtype-pill"
                onClick={() => {
                  setPicked({});
                  setQuery("");
                  everything.current?.focus();
                }}
              >
                Show all {rolesCount} roles
              </button>
            </div>
          ) : (
            <div className="jobs-list" role="list">
              {postings.slice(0, limit).map(({ role, openings }) => (
                <a
                  key={role.url}
                  role="listitem"
                  className="posting-row"
                  href={role.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <div className="posting-main">
                    <span className="posting-title">{role.title}</span>
                    <span className="posting-meta">
                      {role.salary && (
                        <>
                          <span className="posting-salary">{role.salary}</span>
                          {" · "}
                        </>
                      )}
                      {role.dept || families[role.family]}
                      {role.workplace
                        ? ` · ${workplaceLabels[role.workplace as keyof typeof workplaceLabels] ?? role.workplace}`
                        : ""}
                      {role.empType === "internship"
                        ? " · Intern / New Grad"
                        : role.empType === "contract"
                          ? " · Contract"
                          : ""}
                      {openings > 1 ? ` · ${openings} openings` : ""}
                    </span>
                  </div>
                  <span className="posting-apply">
                    Apply <ArrowUpRight />
                  </span>
                </a>
              ))}
            </div>
          )}
          {postings.length > limit && (
            <button
              type="button"
              className="jobs-more"
              onClick={() => setLimit(limit + PAGE * 5)}
            >
              Show {Math.min(PAGE * 5, postings.length - limit)} more ·{" "}
              {limit} of {postings.length} shown
            </button>
          )}
        </>
      )}

      <div className="board">
        <a href={job.boardUrl} target="_blank" rel="noreferrer">
          All roles on {boards[job.source]} <ArrowUpRight />
        </a>
        <span>
          Checked <Age date={job.checkedAt} />
        </span>
      </div>
    </section>
  );
}
