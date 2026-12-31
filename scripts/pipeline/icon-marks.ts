import * as icons from "simple-icons";
import { existsSync, readFileSync } from "node:fs";

const marks = new Map(
  Object.values(icons)
    .filter((icon) => "slug" in icon)
    .map((icon) => [icon.slug, icon]),
);

// Companies whose logo may come from an icon set: our id, the website the mark was compared
// with, and the icon's name in the set. An icon set only knows names, and Hive the AI company
// is not Hive the thermostat, so an id gets a mark only after someone has looked at the two
// side by side. A company that is not here gets the icon of its own website, or its initials.
export const CHECKED_MARKS: Record<string, readonly [domain: string, icon: string]> = {
  accenture: ["accenture.com", "accenture"],
  adobe: ["adobe.com", "adobe"],
  adyen: ["adyen.com", "adyen"],
  afterpay: ["afterpay.com", "afterpay"],
  airbnb: ["airbnb.com", "airbnb"],
  airbyte: ["airbyte.com", "airbyte"],
  aircall: ["aircall.io", "aircall"],
  airtable: ["airtable.com", "airtable"],
  alltrails: ["alltrails.com", "alltrails"],
  amazon: ["amazon.com", "amazon"],
  "amazon-web-services": ["aws.amazon.com", "amazonwebservices"],
  anthropic: ["anthropic.com", "anthropic"],
  anyscale: ["anyscale.com", "anyscale"],
  "apollo-graphql": ["apollographql.com", "apollographql"],
  apple: ["apple.com", "apple"],
  asana: ["asana.com", "asana"],
  assemblyai: ["assemblyai.com", "assemblyai"],
  atlassian: ["atlassian.com", "atlassian"],
  autodesk: ["autodesk.com", "autodesk"],
  automattic: ["automattic.com", "automattic"],
  backbone: ["playbackbone.com", "backbone"],
  "bank-of-america": ["bankofamerica.com", "bankofamerica"],
  baseten: ["baseten.co", "baseten"],
  block: ["block.xyz", "square"],
  box: ["box.com", "box"],
  brex: ["brex.com", "brex"],
  bugcrowd: ["bugcrowd.com", "bugcrowd"],
  bytedance: ["bytedance.com", "bytedance"],
  calendly: ["calendly.com", "calendly"],
  chatwoot: ["chatwoot.com", "chatwoot"],
  circleci: ["circleci.com", "circleci"],
  cisco: ["cisco.com", "cisco"],
  cline: ["cline.bot", "cline"],
  cloudflare: ["cloudflare.com", "cloudflare"],
  codeium: ["windsurf.com", "windsurf"],
  codesandbox: ["codesandbox.io", "codesandbox"],
  codesignal: ["codesignal.com", "codesignal"],
  coinbase: ["coinbase.com", "coinbase"],
  contentful: ["contentful.com", "contentful"],
  contentstack: ["contentstack.com", "contentstack"],
  crunchyroll: ["crunchyroll.com", "crunchyroll"],
  crusoe: ["crusoe.ai", "crusoe"],
  cursor: ["cursor.com", "cursor"],
  databricks: ["databricks.com", "databricks"],
  datadog: ["datadoghq.com", "datadog"],
  deepai: ["deepai.org", "deepai"],
  deepgram: ["deepgram.com", "deepgram"],
  discord: ["discord.com", "discord"],
  dolby: ["dolby.com", "dolby"],
  doordash: ["doordash.com", "doordash"],
  dovetail: ["dovetail.com", "dovetail"],
  dropbox: ["dropbox.com", "dropbox"],
  elastic: ["elastic.co", "elastic"],
  elevenlabs: ["elevenlabs.io", "elevenlabs"],
  "epic-games": ["epicgames.com", "epicgames"],
  ericsson: ["ericsson.com", "ericsson"],
  eventbrite: ["eventbrite.com", "eventbrite"],
  exa: ["exa.ai", "exa"],
  expedia: ["expedia.com", "expedia"],
  expensify: ["expensify.com", "expensify"],
  fal: ["fal.ai", "fal"],
  fandom: ["fandom.com", "fandom"],
  fastly: ["fastly.com", "fastly"],
  figma: ["figma.com", "figma"],
  fossa: ["fossa.com", "fossa"],
  foursquare: ["foursquare.com", "foursquare"],
  github: ["github.com", "github"],
  "goldman-sachs": ["goldmansachs.com", "goldmansachs"],
  google: ["google.com", "google"],
  greptile: ["greptile.com", "greptile"],
  gusto: ["gusto.com", "gusto"],
  handshake: ["joinhandshake.com", "handshake"],
  hashicorp: ["hashicorp.com", "hashicorp"],
  hasura: ["hasura.io", "hasura"],
  headspace: ["headspace.com", "headspace"],
  hubspot: ["hubspot.com", "hubspot"],
  hyperbolic: ["hyperbolic.xyz", "hyperbolic"],
  ibm: ["ibm.com", "ibm"],
  ign: ["ign.com", "ign"],
  indeed: ["indeed.com", "indeed"],
  instacart: ["instacart.com", "instacart"],
  intel: ["intel.com", "intel"],
  intercom: ["intercom.com", "intercom"],
  "internet-archive": ["archive.org", "internetarchive"],
  intuit: ["intuit.com", "intuit"],
  kong: ["konghq.com", "kong"],
  lambda: ["lambda.ai", "lambda"],
  langchain: ["langchain.com", "langchain"],
  llamaindex: ["llamaindex.ai", "llamaindex"],
  logitech: ["logitech.com", "logitech"],
  lyft: ["lyft.com", "lyft"],
  magic: ["magic.dev", "magic"],
  mapbox: ["mapbox.com", "mapbox"],
  mastercard: ["mastercard.com", "mastercard"],
  meta: ["meta.com", "meta"],
  microsoft: ["microsoft.com", "microsoft"],
  midjourney: ["midjourney.com", "midjourney"],
  mintlify: ["mintlify.com", "mintlify"],
  miro: ["miro.com", "miro"],
  mixpanel: ["mixpanel.com", "mixpanel"],
  modal: ["modal.com", "modal"],
  mongodb: ["mongodb.com", "mongodb"],
  monzo: ["monzo.com", "monzo"],
  mozilla: ["mozilla.org", "mozilla"],
  nebius: ["nebius.com", "nebius"],
  netapp: ["netapp.com", "netapp"],
  netlify: ["netlify.com", "netlify"],
  "new-relic": ["newrelic.com", "newrelic"],
  nextdoor: ["nextdoor.com", "nextdoor"],
  ngrok: ["ngrok.com", "ngrok"],
  notion: ["notion.com", "notion"],
  nutanix: ["nutanix.com", "nutanix"],
  nvidia: ["nvidia.com", "nvidia"],
  observable: ["observablehq.com", "observable"],
  okta: ["okta.com", "okta"],
  openai: ["openai.com", "openai"],
  pagerduty: ["pagerduty.com", "pagerduty"],
  patreon: ["patreon.com", "patreon"],
  paypal: ["paypal.com", "paypal"],
  perplexity: ["perplexity.ai", "perplexity"],
  pinterest: ["pinterest.com", "pinterest"],
  "planet-labs": ["planet.com", "planet"],
  planetscale: ["planetscale.com", "planetscale"],
  posthog: ["posthog.com", "posthog"],
  postman: ["postman.com", "postman"],
  quantcast: ["quantcast.com", "quantcast"],
  quizlet: ["quizlet.com", "quizlet"],
  rakuten: ["rakuten.com", "rakuten"],
  reddit: ["reddit.com", "reddit"],
  redis: ["redis.io", "redis"],
  render: ["render.com", "render"],
  replicate: ["replicate.com", "replicate"],
  retool: ["retool.com", "retool"],
  ripple: ["ripple.com", "ripple"],
  rive: ["rive.app", "rive"],
  runway: ["runway.com", "runway"],
  salesforce: ["salesforce.com", "salesforce"],
  sanity: ["sanity.io", "sanity"],
  sap: ["sap.com", "sap"],
  "sauce-labs": ["saucelabs.com", "saucelabs"],
  scribd: ["scribd.com", "scribd"],
  sentry: ["sentry.io", "sentry"],
  shopify: ["shopify.com", "shopify"],
  singlestore: ["singlestore.com", "singlestore"],
  sitecore: ["sitecore.com", "sitecore"],
  slack: ["slack.com", "slack"],
  snyk: ["snyk.io", "snyk"],
  splunk: ["splunk.com", "splunk"],
  strava: ["strava.com", "strava"],
  stripe: ["stripe.com", "stripe"],
  substack: ["substack.com", "substack"],
  tailscale: ["tailscale.com", "tailscale"],
  thumbtack: ["thumbtack.com", "thumbtack"],
  "together-ai": ["together.ai", "together"],
  tubi: ["tubitv.com", "tubi"],
  twilio: ["twilio.com", "twilio"],
  twitch: ["twitch.tv", "twitch"],
  uber: ["uber.com", "uber"],
  ubisoft: ["ubisoft.com", "ubisoft"],
  udacity: ["udacity.com", "udacity"],
  udemy: ["udemy.com", "udemy"],
  unity: ["unity.com", "unity"],
  uphold: ["uphold.com", "uphold"],
  vercel: ["vercel.com", "vercel"],
  visa: ["visa.com", "visa"],
  vivino: ["vivino.com", "vivino"],
  webflow: ["webflow.com", "webflow"],
  wix: ["wix.com", "wix"],
  xai: ["x.ai", "xai"],
  "y-combinator": ["ycombinator.com", "ycombinator"],
  yelp: ["yelp.com", "yelp"],
  zendesk: ["zendesk.com", "zendesk"],
  zillow: ["zillow.com", "zillow"],
};

export function iconSetMark(id: string, domain?: string): { svg: string; darkBg: boolean } | undefined {
  const checked = CHECKED_MARKS[id];
  if (!checked || checked[0] !== domain) return undefined;
  if (id === "y-combinator") {
    return {
      svg: '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" fill="#FF6600"/><text x="64" y="92" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-weight="800" font-size="84" fill="#FFFFFF">Y</text></svg>',
      darkBg: false,
    };
  }
  const key = checked[1];
  const lobeFile = "node_modules/@lobehub/icons-static-svg/icons/" + key + ".svg";
  if (existsSync(lobeFile)) {
    const raw = readFileSync(lobeFile, "utf8")
      .replaceAll("1em", "96")
      .replaceAll("currentColor", "#11151E");
    return { svg: raw, darkBg: false };
  }
  const icon = marks.get(key);
  if (icon) {
    const hexNum = parseInt(icon.hex, 16);
    const r = (hexNum >> 16) & 255;
    const g = (hexNum >> 8) & 255;
    const b = hexNum & 255;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const darkBg = lum > 0.72;
    const fill = darkBg ? "#" + icon.hex : lum < 0.08 ? "#11151E" : "#" + icon.hex;
    const svg = icon.svg.replace(
      "<svg",
      `<svg width="96" height="96" fill="${fill}"`,
    );
    return { svg, darkBg };
  }
  return undefined;
}
