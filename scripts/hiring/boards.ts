import { z } from "zod";
import type { Org } from "../../src/lib/schema";

export const Board = z.object({
  provider: z.enum([
    "greenhouse",
    "ashby",
    "lever",
    "workable",
    "smartrecruiters",
    "workday",
  ]),
  // Workday slugs are tenant.wdN.site, e.g. postman.wd108.careers.
  slug: z.string().regex(/^[\w.-]+$/),
  // The company's own site links this board, so its name need not match.
  linked: z.literal(true).optional(),
});
export type Board = z.infer<typeof Board>;
export const hosts = {
  greenhouse: "job-boards.greenhouse.io",
  ashby: "jobs.ashbyhq.com",
  lever: "jobs.lever.co",
  workable: "apply.workable.com",
  smartrecruiters: "careers.smartrecruiters.com",
  workday: "myworkdayjobs.com",
};
function workday(slug: string) {
  const [tenant, wd, ...site] = slug.split(".");
  const host = "https://" + tenant + "." + wd + ".myworkdayjobs.com";
  return { host, site: site.join("."), api: host + "/wday/cxs/" + tenant + "/" + site.join(".") };
}
export function boardUrl({ provider, slug }: Board) {
  if (provider === "workday") {
    const { host, site } = workday(slug);
    return host + "/" + site;
  }
  return "https://" + hosts[provider] + "/" + slug;
}
// Workday shows "Posted Today", "Posted 3 Days Ago" or "Posted 30+ Days Ago".
function postedOn(text: string | undefined, now = Date.now()) {
  if (!text) return undefined;
  if (/today/i.test(text)) return new Date(now).toISOString();
  if (/yesterday/i.test(text)) return new Date(now - 86400000).toISOString();
  const days = text.match(/(\d+)\s+days?\s+ago/i);
  if (days && !/\+/.test(text)) return new Date(now - +days[1] * 86400000).toISOString();
  return undefined;
}
const title = z.string().trim().min(1);
// Some boards (Block's) list http:// links; their sites serve the same page over https.
const url = z
  .string()
  .transform((u) => u.replace(/^http:\/\//, "https://"))
  .pipe(z.string().url().startsWith("https://"));
const date = z.string().nullish();
const name = z.string().optional();
export type Job = {
  title: string;
  url: string;
  places: string[];
  dept?: string;
  empType?: string;
  workplaceType?: string;
  salary?: string;
  remote?: boolean;
  postedAt?: string | null;
};
type Feed = { identity?: string; jobs: Job[] };
export type Read = (url: string, init?: RequestInit) => Promise<unknown>;

/** A range in one hand: whole thousands for a year's pay, or a wage with its period. */
function pay(min: number, max: number, period = "") {
  if (min >= 1000 && !period)
    return "$" + Math.round(min / 1000) + "K–$" + Math.round(max / 1000) + "K";
  const amount = (n: number) => "$" + n.toLocaleString("en-US");
  return amount(min) + "–" + amount(max) + (period && " per " + period);
}

export function formatSalary(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const clean = raw.replace(/\s+/g, " ").trim();
  const match = clean.match(/\$([\d,.]+)(k?)\s*[–—-]\s*\$([\d,.]+)(k?)(?:\s*(?:per|an?|\/)\s*(hour|hr|day|week|month))?/i);
  if (match) {
    const [, low, lowK, high, highK, per] = match;
    const [min, max] = [[low, lowK], [high, highK]].map(
      ([n, k]) => Number(n.replace(/,/g, "")) * (k ? 1000 : 1),
    );
    if (!min || !max) return undefined;
    return pay(min, max, per?.toLowerCase().replace("hr", "hour"));
  }
  return clean.length <= 36 && /\$/.test(clean) ? clean : undefined;
}

type Range = { min?: number; max?: number; currency?: string; interval?: string };

/** Lever sends bare numbers, for a year's salary and an hour's wage alike. */
export function leverPay({ min, max, currency = "USD", interval = "" }: Range = {}) {
  if (!min || !max) return undefined;
  if (min >= 10000) return pay(min, max);
  const hourly = interval ? interval.includes("hour") : max < 500;
  // A small figure of another kind, or in other money, says nothing for sure.
  if (!hourly || currency !== "USD") return undefined;
  return pay(min, max, "hour");
}

export async function feed(board: Board, read: Read): Promise<Feed> {
  const { slug, provider } = board;
  switch (provider) {
    case "greenhouse": {
      const data = z
        .object({
          jobs: z.array(
            z.object({
              id: z.number().optional(),
              title,
              absolute_url: url,
              location: z.object({ name: z.string() }),
              company_name: name,
              first_published: date,
              departments: z
                .array(z.object({ name: z.string() }))
                .optional(),
            }),
          ),
        })
        .parse(
          await read(
            "https://boards-api.greenhouse.io/v1/boards/" + slug + "/jobs",
          ),
        );
      // Some boards (Cloudflare) put only "Hybrid" in the location and keep
      // the city in the job's office; read offices and add them as places.
      const offices = new Map<number, string[]>();
      try {
        const listed = z
          .object({ offices: z.array(z.object({ name: z.string() }).passthrough()) })
          .parse(
            await read(
              "https://boards-api.greenhouse.io/v1/boards/" + slug + "/offices?render_as=list",
            ),
          );
        const collect = (node: unknown, office: string) => {
          if (!node || typeof node !== "object") return;
          if (Array.isArray(node)) return node.forEach((n) => collect(n, office));
          const record = node as Record<string, unknown>;
          if (Array.isArray(record.jobs))
            for (const job of record.jobs as { id?: number }[])
              if (typeof job.id === "number")
                offices.set(job.id, [...(offices.get(job.id) ?? []), office]);
          for (const key of ["departments", "children"]) collect(record[key], office);
        };
        for (const office of listed.offices) collect(office, office.name);
      } catch {
        // Offices are optional detail; the location field still stands.
      }
      return {
        identity: data.jobs[0]?.company_name,
        jobs: data.jobs.map((j) => ({
          title: j.title,
          url: j.absolute_url,
          places: [
            ...new Set([j.location.name, ...((j.id && offices.get(j.id)) || [])]),
          ],
          dept: j.departments?.[0]?.name || undefined,
          postedAt: j.first_published,
        })),
      };
    }
    case "ashby": {
      const data = z
        .object({
          jobs: z.array(
            z.object({
              title,
              jobUrl: url,
              location: z.string(),
              department: z.string().nullish(),
              team: z.string().nullish(),
              employmentType: z.string().nullish(),
              workplaceType: z.string().nullish(),
              compensation: z
                .object({
                  compensationTierSummary: z.string().nullish(),
                })
                .nullish(),
              isListed: z.boolean(),
              isRemote: z.boolean().nullish().transform(Boolean),
              secondaryLocations: z
                .array(z.object({ location: z.string() }))
                .optional(),
              publishedAt: date,
            }),
          ),
        })
        .parse(
          await read(
            "https://api.ashbyhq.com/posting-api/job-board/" +
              slug +
              "?includeCompensation=true",
          ),
        );
      return {
        jobs: data.jobs
          .filter((j) => j.isListed)
          .map((j) => ({
            title: j.title,
            url: j.jobUrl,
            places: [
              j.location,
              ...(j.secondaryLocations ?? []).map((p) => p.location),
            ],
            dept: j.department || j.team || undefined,
            empType: j.employmentType || undefined,
            workplaceType: j.workplaceType || undefined,
            salary: formatSalary(j.compensation?.compensationTierSummary),
            remote: j.isRemote,
            postedAt: j.publishedAt,
          })),
      };
    }
    case "lever": {
      const data = z
        .array(
          z.object({
            text: title,
            hostedUrl: url,
            categories: z.object({
              location: z.string().optional(),
              department: z.string().optional(),
              team: z.string().optional(),
              commitment: z.string().optional(),
              allLocations: z.string().array().optional(),
            }),
            salaryRange: z
              .object({
                min: z.number().optional(),
                max: z.number().optional(),
                currency: z.string().optional(),
                interval: z.string().optional(),
              })
              .optional(),
            workplaceType: name,
            createdAt: z.number().optional(),
          }),
        )
        .parse(
          await read("https://api.lever.co/v0/postings/" + slug + "?mode=json"),
        );
      return {
        jobs: data.map((j) => {
          return {
            title: j.text,
            url: j.hostedUrl,
            places: [
              ...(j.categories.location ? [j.categories.location] : []),
              ...(j.categories.allLocations ?? []),
            ],
            dept: j.categories.department || j.categories.team || undefined,
            empType: j.categories.commitment || undefined,
            workplaceType: j.workplaceType || undefined,
            salary: leverPay(j.salaryRange),
            remote: j.workplaceType === "remote",
            postedAt: j.createdAt
              ? new Date(j.createdAt).toISOString()
              : undefined,
          };
        }),
      };
    }
    case "workday": {
      const { host, site, api } = workday(slug);
      const Posting = z.object({
        title,
        externalPath: z.string().startsWith("/"),
        locationsText: z.string().optional(),
        postedOn: z.string().optional(),
      });
      const Detail = z.object({
        jobPostingInfo: z.object({
          location: z.string().optional(),
          additionalLocations: z.array(z.string()).optional(),
          remoteType: z.string().optional(),
          timeType: z.string().optional(),
        }),
      });
      const jobs: Job[] = [];
      let total = 0;
      // Workday only reports the total on the first page; it caps at 20 a page.
      for (let offset = 0; offset === 0 || (offset < total && offset < 600); offset += 20) {
        const page = z
          .object({ total: z.number().optional(), jobPostings: z.array(Posting) })
          .parse(
            await read(api + "/jobs", {
              method: "POST",
              headers: { "content-type": "application/json", accept: "application/json" },
              body: JSON.stringify({ appliedFacets: {}, limit: 20, offset, searchText: "San Francisco" }),
            }),
          );
        if (offset === 0) total = page.total ?? 0;
        if (!page.jobPostings.length) break;
        await Promise.all(
          page.jobPostings.map(async (p) => {
            let places = [p.locationsText ?? ""];
            let workplaceType: string | undefined;
            let empType: string | undefined;
            // "3 Locations" hides the list; the posting itself has it.
            if (/^\d+ Locations?$/i.test(p.locationsText ?? "")) {
              try {
                const info = Detail.parse(await read(api + p.externalPath)).jobPostingInfo;
                places = [info.location ?? "", ...(info.additionalLocations ?? [])];
                workplaceType = info.remoteType;
                empType = info.timeType;
              } catch {
                return;
              }
            }
            jobs.push({
              title: p.title,
              url: host + "/" + site + p.externalPath,
              places: places.filter(Boolean),
              workplaceType,
              empType,
              postedAt: postedOn(p.postedOn),
            });
          }),
        );
      }
      return { jobs };
    }
    case "workable": {
      const data = z
        .object({
          name: title,
          jobs: z.array(
            z.object({
              title,
              url,
              department: z.string().nullish(),
              employment_type: z.string().nullish(),
              city: z.string().nullish(),
              telecommuting: z.boolean().optional(),
              published: date,
            }),
          ),
        })
        .parse(
          await read(
            "https://www.workable.com/api/accounts/" + slug + "?details=true",
          ),
        );
      return {
        identity: data.name,
        jobs: data.jobs.map((j) => ({
          title: j.title,
          url: j.url,
          places: [j.city ?? ""],
          dept: j.department || undefined,
          empType: j.employment_type || undefined,
          remote: j.telecommuting,
          postedAt: j.published,
        })),
      };
    }
    case "smartrecruiters": {
      const jobs: Job[] = [];
      let identity: string | undefined;
      for (;;) {
        const page = z
          .object({
            totalFound: z.number().int().nonnegative(),
            content: z.array(
              z.object({
                id: title,
                name: title,
                company: z.object({ name: title }),
                department: z.object({ label: z.string().optional() }).optional(),
                typeOfEmployment: z.object({ label: z.string().optional() }).optional(),
                location: z.object({
                  city: name,
                  remote: z.boolean().optional(),
                }),
                releasedDate: date,
              }),
            ),
          })
          .parse(
            await read(
              "https://api.smartrecruiters.com/v1/companies/" +
                slug +
                "/postings?limit=100&offset=" +
                jobs.length,
            ),
          );
        identity ??= page.content[0]?.company.name;
        for (const j of page.content)
          jobs.push({
            title: j.name,
            url:
              "https://jobs.smartrecruiters.com/" +
              slug +
              "/" +
              encodeURIComponent(j.id),
            places: [j.location.city ?? ""],
            dept: j.department?.label || undefined,
            empType: j.typeOfEmployment?.label || undefined,
            remote: j.location.remote,
            postedAt: j.releasedDate,
          });
        if (jobs.length >= page.totalFound) return { jobs, identity };
        if (!page.content.length) throw Error("Partial job board");
      }
    }
  }
}

export function matchesEmployer(org: Org, board: Board, result: Feed) {
  function normalize(s: string) {
    return s.toLowerCase().replace(/[^a-z0-9]/g, "");
  }
  const legal: Record<string, string> = {
    doordash: "DoorDash USA",
    chime: "Chime Financial",
    cursor: "Anysphere",
  };
  const names = [
    org.name,
    org.id,
    legal[org.id],
    org.domain,
    org.domain?.split(".")[0],
    ...(org.aliases ?? []),
  ]
    .filter(Boolean)
    .map((n) => normalize(n!));
  if (result.identity)
    return names.includes(
      normalize(result.identity.replace(/,? (Inc\.?|LLC|Corporation)$/i, "")),
    );
  return (
    names.includes(normalize(board.slug)) &&
    result.jobs.some((j) =>
      j.url.toLowerCase().startsWith(boardUrl(board).toLowerCase() + "/"),
    )
  );
}
