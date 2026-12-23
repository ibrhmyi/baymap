export function inSF(location: string) {
  return /\b(?:San Francisco|SF)\b(?!\s+(?:Bay(?:\s+Area)?|Peninsula|Metro|Area)\b)/i.test(
    location.replace(/\b(?:South|S\.?)\s+(?:San Francisco|SF)\b/gi, ""),
  );
}

// Words a San Francisco location may carry without naming another place:
// state and country, office names and codes, and how the office is worked.
const SF_FILLER =
  /\b(?:san francisco|sf\d*|sfo-?\w*|ca|calif|california|us|usa|u\.s\.a?|united states(?: of america)?|north america|americas|hq|headquarters?|main|offices?|campus|city|downtown|soma|mission bay|financial district|fidi|hybrid|on-?site|in-?person|in[- ]office|office[- ]based|based|locations?|only|work from office|wfo|st|street|ave|avenue|blvd|fremont|second|market|howard|mission|brannan|townsend|folsom|bryant|harrison|montgomery|california st)\b/gi;

/**
 * A role that is hired in San Francisco and nowhere else. A posting that
 * also names another city ("San Francisco, CA | New York City, NY") or
 * allows remote work is open elsewhere, so it is not a San Francisco role.
 * Office codes and street names in brackets ("SF Office (Fremont St)",
 * "San Francisco (US-SFO-MKT555)") and the employer's own name ("Strava
 * SF") are not other places.
 */
export function onlySF(location: string, employer = "") {
  if (!inSF(location)) return false;
  if (/\bremote\b/i.test(location) && !/\b(?:no|non)[- ]remote\b/i.test(location))
    return false;
  let rest = location.toLowerCase();
  for (const word of employer.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1))
    rest = rest.replace(new RegExp("\\b" + word + "\\b", "g"), " ");
  rest = rest.replace(/\(([^)]*)\)/g, (_, inner: string) =>
    /\b(?:st|street|ave|avenue|blvd|office|hq|hybrid|on-?site|in-?person|\w*\d\w*)\b/i.test(inner) ? " " : " " + inner + " ",
  );
  rest = rest.replace(SF_FILLER, " ").replace(/\b(?:no|non)[- ]remote\b/g, " ");
  // Anything left with letters in it is another place.
  return !/[a-z]{2,}/.test(rest.replace(/\b(?:and|or|the|of|in|at|-)\b/g, " "));
}

type Family = "gtm" | "ml" | "eng" | "product" | "design" | "ops";

// Checked in order. The role noun before the first comma or dash decides first
// ("Product Designer, Growth" is design, "Recruiter, Applied AI" is ops); the
// whole title is the fallback ("Director, Revenue Accounting").
const FAMILY_RULES: [Family, RegExp][] = [
  [
    "eng",
    /\b(?:chip|asic|rtl|fpga|silicon|design verification|physical design|mechanical|electrical|firmware|hardware|embedded|signal integrity|thermal)\b/i,
  ],
  [
    "ops",
    /\b(?:recruit\w*|sourcer|talent|people|hr|human resources|counsel|attorney|lawyer|paralegal|legal|contracts?|accountant|accounting|controller|tax|treasury|payroll|audit\w*|sox|fp&a|finance|financial|procurement|purchasing|workplace|facilities|office manager|executive assistant|administrative|chief of staff|ehs|compliance|policy|government|corporate development|investor relations|enforcement|threat (?:investigator|intelligence analyst)|trust (?:&|and) safety|it support|help ?desk|desktop support)\b/i,
  ],
  [
    "design",
    /\b(?:designers?|design (?:lead|manager|director|engineer|technologist)|head of design|ux|ui|user experience|user researcher|illustrator|art director|creative|video|producer|photograph\w*|motion|brand design|product design)\b/i,
  ],
  [
    "product",
    /\b(?:product managers?|product management|product lead|product owner|head of product(?! marketing)|product director|director,? product|vp,? product|technical program manager|tpm|pm)\b|^product$/i,
  ],
  [
    "gtm",
    /\b(?:gtm|go[- ]to[- ]market|account executive|account (?:manager|director|lead)|sales|seller|business development|bdr|sdr|partnerships?|partner (?:manager|sales|development|marketing)|marketing|marketer|brand|content|copywriter|social media|seo|community|communications|pr|(?<!\bav\s)events?|customer|client|ads|advertising|new business|support (?:specialist|associate|agent|representative)|solutions? (?:architect|engineer|consultant)|pre-?sales|applied ai architect|revenue|field (?:sales|marketing|engineer\w*|cto)|developer relations|devrel|developer advocate|evangelist|ai outcomes)\b/i,
  ],
  [
    "ml",
    /\b(?:ml|ai|mlops|machine learning|research|researchers?|scientists?|llms?|deep learning|inference|applied science|models?|robotics|computer vision|nlp|pretraining|post-training|reinforcement learning|rl|interpretability|alignment)\b/i,
  ],
  [
    "eng",
    /\b(?:engineering|engineers?|developers?|swe|sre|software|infrastructure|security|devops|front[- ]?end|back[- ]?end|full[- ]?stack|qa|architect|technical staff|programmer|technician)\b/i,
  ],
];

export function family(title: string): Family {
  const clean = title.replace(/^\s*\[[^\]]*\]\s*/, "");
  const head = clean.split(/\s*(?:,|\s[-–—|]\s|\(|:)\s*/)[0];
  for (const text of [head, clean])
    for (const [name, pattern] of FAMILY_RULES) if (pattern.test(text)) return name;
  return "ops";
}

export function classifyEmpType(
  title: string,
  rawType?: string | null,
): "full-time" | "internship" | "contract" {
  const combined = `${title} ${rawType ?? ""}`;
  if (
    /\b(?:intern|internship|new grad|university grad|campus|co-?op|fellowship|apprentice)\b/i.test(
      combined,
    )
  )
    return "internship";
  if (/\b(?:contract|contractor|freelance|temporary|part[- ]time|consultant)\b/i.test(combined))
    return "contract";
  return "full-time";
}

export function classifyWorkplace(
  places: string[],
  rawWorkplace?: string | null,
  remote?: boolean,
): "in-person" | "hybrid" | "remote" {
  const combined = `${places.join(" ")} ${rawWorkplace ?? ""}`;
  if (/\bhybrid\b/i.test(combined)) return "hybrid";
  if (/\b(?:on[- ]?site|in[- ]?person|in[- ]?office)\b/i.test(combined))
    return "in-person";
  if (remote || (/\bremote\b/i.test(combined) && !/\b(?:no|non)[- ]remote\b/i.test(combined)))
    return "hybrid";
  return "in-person";
}
