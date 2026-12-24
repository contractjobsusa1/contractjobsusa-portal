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
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming", "District of Columbia"
];
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const US_LOCATION = new RegExp(`(?:\\b(?:US|USA|United States|Remote - US|Remote, US)\\b|,\\s*(?:${STATE_CODES.join("|")})\\b|\\b(?:${STATE_NAMES.map(escapeRegex).join("|")})\\b)`, "i");

function isUSLocation(value = "") {
  const text = String(value).trim();
  return US_LOCATION.test(text) || /\b(remote|anywhere)\b/i.test(text) && /\b(us|usa|united states)\b/i.test(text);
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
  const published = job.first_published || job.updated_at || null;
  return {
    id: `${employer.board}-${job.id}`,
    title: String(job.title || "Untitled role").trim(),
    company: job.company_name || employer.name,
    location,
    employmentType: inferType(job),
    workArrangement: /remote/i.test(location) ? "Remote" : /hybrid/i.test(location) ? "Hybrid" : "Arrangement not specified",
    postedAt: published,
    url: job.absolute_url,
    source: "Employer career system",
    careersUrl: employer.careers
  };
}

export default async (request) => {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const locationFilter = (url.searchParams.get("location") || "").trim().toLowerCase();
  const typeFilter = (url.searchParams.get("type") || "").trim().toLowerCase();
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 60), 1), 100);

  const results = await Promise.allSettled(EMPLOYERS.map(async employer => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7500);
    try {
      const response = await fetch(`https://boards-api.greenhouse.io/v1/boards/${employer.board}/jobs`, {
        headers: { "Accept": "application/json" },
        signal: controller.signal
      });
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
  if (q) allJobs = allJobs.filter(job => `${job.title} ${job.company} ${job.location}`.toLowerCase().includes(q));
  if (locationFilter) allJobs = allJobs.filter(job => job.location.toLowerCase().includes(locationFilter));
  if (typeFilter === "remote") allJobs = allJobs.filter(job => job.workArrangement === "Remote");
  else if (typeFilter) allJobs = allJobs.filter(job => job.employmentType.toLowerCase().includes(typeFilter));
  allJobs.sort((a, b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0));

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
