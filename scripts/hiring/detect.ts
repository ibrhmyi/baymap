import { readFileSync, writeFileSync } from "node:fs";
import { Board, hosts, feed, matchesEmployer } from "./boards";
import { client, pool } from "./network";
import { orgs } from "../../public/data/sf/orgs.json";
import type { Org } from "../../src/lib/schema";

// Explicit corporate/alias ATS board mappings (including cursor -> anysphere!)
const providers = {
  greenhouse:
    "figma cloudflare databricks pinterest unity affirm discord hashicorp asana runway:runwayml planetscale lyft chime block datadog udemy eventbrite planet-labs:planet fastly mongodb hubspot anthropic vercel new-relic:newrelic gong:gongio sentry nextdoor pagerduty envoy glean:gleanwork nebius airtable twilio samsara thumbtack sofi retool checkr flexport reddit doordash:doordashusa dropbox instacart coinbase webflow bitmovin scale-ai:scaleai airbnb benchling astranis gusto together-ai:togetherai stripe brex postman lattice mixpanel",
  ashby:
    "cursor:anysphere notion browserbase cognition harvey mercor braintrust inngest physical-intelligence:physicalintelligence ramp patreon elevenlabs airwallex openai sierra decagon langchain perplexity baseten superhuman endeavor-ai:endeavor abridge cartesia chalk clay hayden-ai:haydenai lambda recall-ai:recall thinking-machines-lab:thinkingmachines reflection-ai:reflection bedrock-robotics:bedrockrobotics flux hex persona:withpersona fal distyl-ai:distyl rad-ai:radai zyphra unlearn-ai:unlearn crusoe resolve-ai:resolve medra greenlite-ai:greenlite evenup tenderly posthog airweave ironclad middesk infisical front substack giga salient truewind exa linear vanta supabase fireworks-ai:fireworks-ai deepgram rippling",
  lever: "workos plaid kong hive:thehive minted captivateiq",
  workable: "",
  smartrecruiters: "visa:Visa servicenow:ServiceNow",
};

const candidates = new Map<string, Board>();
for (const [provider, items] of Object.entries(providers)) {
  for (const item of items.split(" ").filter(Boolean)) {
    const [id, slug = id] = item.split(":");
    candidates.set(id, Board.parse({ provider, slug }));
  }
}

function linkedBoard(link?: string) {
  if (!link) return;
  try {
    const { hostname, pathname } = new URL(link);
    for (const [provider, host] of Object.entries(hosts)) {
      if (
        host === hostname ||
        (provider === "greenhouse" && hostname === "boards.greenhouse.io")
      ) {
        const slug = pathname.split("/")[1];
        if (slug) return Board.parse({ provider, slug });
      }
    }
  } catch {
    return;
  }
}

async function detect() {
  const found: Record<string, Board> = {};
  const read = client(AbortSignal.timeout(180000));
  await pool(orgs as Org[], async (org) => {
    const linked = linkedBoard(org.links.careers);
    const board = linked ?? candidates.get(org.id);
    if (!board) return;
    try {
      const result = await feed(board, read);
      if (linked || matchesEmployer(org, board, result)) found[org.id] = board;
      else console.log(org.id, "identity", result.identity, result.jobs.length);
    } catch (error) {
      console.log(org.id, String(error).slice(0, 75));
    }
  });
  console.log(Object.keys(found).length, "verified boards");
  // Keep boards found by discover.ts for orgs this list does not name.
  const previous: Record<string, Board> = JSON.parse(
    readFileSync("data/sf/ats.json", "utf8"),
  );
  const live = new Set((orgs as Org[]).map((o) => o.id));
  const merged = { ...previous, ...found };
  const ids = Object.keys(merged)
    .filter((id) => live.has(id))
    .sort();
  writeFileSync(
    "data/sf/ats.json",
    JSON.stringify(
      Object.fromEntries(ids.map((id) => [id, merged[id]])),
      null,
      2,
    ) + "\n",
  );
}
void detect();
