const EMPLOYERS = [
  { name: "DigitalOcean", board: "digitalocean98", careers: "https://www.digitalocean.com/careers" },
  { name: "Neo4j", board: "neo4j", careers: "https://neo4j.com/careers/" },
  { name: "Cloudflare", board: "cloudflare", careers: "https://www.cloudflare.com/careers/" },
  { name: "Bitwarden", board: "bitwarden", careers: "https://bitwarden.com/careers/" },
  { name: "Figma", board: "figma", careers: "https://www.figma.com/careers/" },
  { name: "phData", board: "phdata", careers: "https://www.phdata.io/careers/" },
  { name: "Okta", board: "okta", careers: "https://www.okta.com/company/careers/" },
  { name: "Block", board: "block", careers: "https://block.xyz/careers" },
  { name: "Abnormal AI", board: "abnormalsecurity", careers: "https://careers.abnormal.ai/" },
  { name: "Anthropic", board: "anthropic", careers: "https://www.anthropic.com/careers" },
  { name: "Brex", board: "brex", careers: "https://www.brex.com/careers" },
  { name: "Robinhood", board: "robinhood", careers: "https://careers.robinhood.com/" },
  { name: "Bugcrowd", board: "bugcrowd", careers: "https://www.bugcrowd.com/careers/" },
  { name: "Klaviyo", board: "klaviyo", careers: "https://www.klaviyo.com/careers" },
  { name: "Accenture Federal Services", board: "accenturefederalservices", careers: "https://www.accenture.com/us-en/careers" },
  { name: "Stripe", board: "stripe", careers: "https://stripe.com/jobs" },
  { name: "Coinbase", board: "coinbase", careers: "https://www.coinbase.com/careers" },
  { name: "Databricks", board: "databricks", careers: "https://www.databricks.com/company/careers" },
  { name: "Tenable", board: "tenableinc", careers: "https://www.tenable.com/careers" },
  { name: "Vercel", board: "vercel", careers: "https://vercel.com/careers" }
];

const STATE_CODES = "AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split(" ");
const STATE_NAMES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
  "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
  "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan",
  "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire",
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio",
  "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota",
  "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia",
  "Wisconsin", "Wyoming", "District of Columbia"
];

const norm = value => String(value || "").toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ")
  .replace(/[^a-z0-9]+/g, " ").trim();

const US_LOCATION = new RegExp(
  `(?:\\b(?:US|USA|United States|Remote - US|Remote, US)\\b|,\\s*(?:${STATE_CODES.join("|")})\\b|\\b(?:${STATE_NAMES.join("|")})\\b)`,
  "i"
);

function isUSLocation(value = "") {
  const text = String(value).trim();
  return US_LOCATION.test(text) ||
    (/\b(remote|anywhere)\b/i.test(text) && /\b(us|usa|united states)\b/i.test(text));
}

function inferType(job) {
  const metadata = Array.isArray(job.metadata) ? job.metadata : [];
  const employment = metadata.find(x => /employment type|job type/i.test(x.name || ""))?.value;
  const raw = `${employment || ""} ${job.title || ""}`.toLowerCase();
  if (/\b(contract|contractor|temporary|temp)\b/.test(raw)) return "Contract";
  if (/\b(part[- ]time)\b/.test(raw)) return "Part-time";
  if (/\b(full[- ]time)\b/.test(raw)) return "Full-time";
  return "Not specified";
}

function normalize(job, employer) {
  const location = job.location?.name || "";
  return {
    id: `${employer.board}-${job.id}`,
    title: String(job.title || "Untitled role").trim(),
    company: job.company_name || employer.name,
    location,
    employmentType: inferType(job),
    workArrangement: /remote/i.test(location) ? "Remote" :
      /hybrid/i.test(location) ? "Hybrid" : "Arrangement not specified",
    postedAt: job.first_published || job.updated_at || null,
    url: job.absolute_url,
    source: "Employer career system",
    careersUrl: employer.careers
  };
}

// Broadens common IT title/skill searches without pretending unrelated roles match.
const SYNONYMS = {
  "java developer": ["java engineer", "software engineer", "backend engineer", "back end engineer"],
  "java engineer": ["java developer", "software engineer", "backend engineer"],
  "python developer": ["python engineer", "software engineer", "backend engineer", "data engineer"],
  "python engineer": ["python developer", "software engineer", "data engineer"],
  "dotnet": [".net", "c sharp", "c# developer", "dot net developer"],
  ".net": ["dotnet", "c sharp", "c# developer"],
  "aws": ["amazon web services", "cloud engineer", "devops engineer"],
  "azure": ["microsoft azure", "cloud engineer", "devops engineer"],
  "gcp": ["google cloud", "cloud engineer", "platform engineer"],
  "qa": ["quality assurance", "test engineer", "software test engineer"],
  "sdet": ["automation engineer", "test automation engineer", "qa engineer"],
  "devops": ["site reliability engineer", "sre", "platform engineer"],
  "data engineer": ["analytics engineer", "big data engineer"],
  "machine learning": ["ml engineer", "ai engineer"],
  "ai ml": ["machine learning", "ml engineer", "ai engineer"]
};

function expandQuery(query) {
  const q = norm(query);
  if (!q) return [];
  const terms = new Set([q]);
  for (const [key, values] of Object.entries(SYNONYMS)) {
    if (q === norm(key) || q.includes(norm(key))) {
      for (const value of values) terms.add(norm(value));
    }
  }
  return [...terms];
}

function scoreJob(job, query) {
  const q = norm(query);
  if (!q) return 0;
  const title = norm(job.title);
  const company = norm(job.company);
  const location = norm(job.location);
  const combined = `${title} ${company} ${location}`;
  const variants = expandQuery(query);
  let score = 0;
  for (const variant of variants) {
    if (title.includes(variant)) score = Math.max(score, variant === q ? 100 : 82);
    else if (combined.includes(variant)) score = Math.max(score, variant === q ? 55 : 42);
  }
  const tokens = q.split(" ").filter(t => t.length > 1);
  if (tokens.length > 1) {
    const matched = tokens.filter(t => combined.includes(t)).length;
    if (matched === tokens.length) score = Math.max(score, 65);
    else if (matched > 0) score = Math.max(score, 25 + matched * 8);
  }
  return score;
}

function locationMatches(jobLocation, requested) {
  const q = norm(requested);
  if (!q) return true;
  const loc = norm(jobLocation);
  if (loc.includes(q)) return true;

  const aliases = {
    "dallas": ["dallas fort worth", "dfw", "fort worth"],
    "dfw": ["dallas", "dallas fort worth", "fort worth"],
    "new york": ["new york city", "nyc", "ny"],
    "san francisco": ["sf", "san francisco bay area", "bay area"],
    "washington dc": ["washington dc", "district of columbia", "dc"]
  };
  for (const [key, values] of Object.entries(aliases)) {
    if (q === norm(key) && values.some(v => loc.includes(norm(v)))) return true;
  }
  // A remote query should match only explicitly remote US postings.
  if (q === "remote") return /\bremote\b/i.test(jobLocation) && isUSLocation(jobLocation);
  return false;
}

function dedupe(jobs) {
  const seen = new Set();
  return jobs.filter(job => {
    const key = `${norm(job.company)}|${norm(job.title)}|${norm(job.location)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export default async (request) => {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim();
  const locationFilter = (url.searchParams.get("location") || "").trim();
  const typeFilter = (url.searchParams.get("type") || "").trim().toLowerCase();
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 100), 1), 100);

  const results = await Promise.allSettled(EMPLOYERS.map(async employer => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7500);
    try {
      const response = await fetch(
        `https://boards-api.greenhouse.io/v1/boards/${employer.board}/jobs`,
        { headers: { Accept: "application/json" }, signal: controller.signal }
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      return { employer, jobs: Array.isArray(data.jobs) ? data.jobs : [] };
    } finally {
      clearTimeout(timeout);
    }
  }));

  const sourceStatus = [];
  let allJobs = [];
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    const employer = EMPLOYERS[i];
    if (result.status === "fulfilled") {
      sourceStatus.push({ company: employer.name, status: "ok", count: result.value.jobs.length, careersUrl: employer.careers });
      allJobs.push(...result.value.jobs.map(job => normalize(job, employer)));
    } else {
      sourceStatus.push({ company: employer.name, status: "temporarily unavailable", count: 0, careersUrl: employer.careers });
    }
  }

  allJobs = allJobs.filter(job => job.url && /^https:\/\//i.test(job.url) && isUSLocation(job.location));
  allJobs = dedupe(allJobs);

  if (locationFilter) allJobs = allJobs.filter(job => locationMatches(job.location, locationFilter));
  if (typeFilter === "remote") allJobs = allJobs.filter(job => job.workArrangement === "Remote");
  else if (typeFilter && typeFilter !== "any") {
    allJobs = allJobs.filter(job => job.employmentType.toLowerCase().includes(typeFilter));
  }

  if (q) {
    allJobs = allJobs
      .map(job => ({ job, relevance: scoreJob(job, q) }))
      .filter(item => item.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance ||
        new Date(b.job.postedAt || 0) - new Date(a.job.postedAt || 0))
      .map(item => item.job);
  } else {
    allJobs.sort((a, b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0));
  }

  return new Response(JSON.stringify({
    updatedAt: new Date().toISOString(),
    total: allJobs.length,
    employersConfigured: EMPLOYERS.length,
    employersAvailable: sourceStatus.filter(x => x.status === "ok").length,
    jobs: allJobs.slice(0, limit),
    sources: sourceStatus
  }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=300, stale-while-revalidate=1800",
      "X-Content-Type-Options": "nosniff"
    }
  });
};
