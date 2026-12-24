CONTRACTJOBSUSA — EMPLOYER-FEED RELEASE (FREE-FIRST)

PRODUCT
- IT-first US job discovery, with non-IT categories retained as secondary navigation.
- The Find Jobs page retrieves published postings from 20 selected employers using their public Greenhouse job-board feeds.
- Each listing links to the original employer posting. A directory of official employer career pages remains available if a feed is temporarily unavailable.
- Search supports job title/skill and US location. Employment type is displayed only when the employer feed provides a recognizable value. C2C/W2 are not inferred.

DATA / LIMITATIONS
- No paid job-data subscription is used. Employer feeds are public endpoints; availability, rate limits and response formats are controlled by the employers/ATS provider and may change.
- Only US-location postings are included in the live results. Remote roles are included only when the source identifies the US.
- Feed results are cached for up to 5 minutes at the HTTP cache layer. A source that fails is shown as temporarily unavailable; this does not mean the employer has no vacancies.
- Listings are not independently verified by ContractJobsUSA. Applicants must check the live posting, location eligibility, work authorization, engagement terms and closing date on the employer site.
- No accounts, resume uploads, payments, applicant tracking, employer posting dashboard, ads or analytics are included.
- No employer relationship, placement, hiring result or immigration outcome is promised.

DEPLOYMENT
- Deploy the contents of this folder (including netlify.toml and netlify/functions/jobs.mjs) to the existing Netlify site: voluble-speculoos-dbab9a.
- Netlify Functions must be enabled for the site. The function endpoint is /.netlify/functions/jobs.
- Keep the existing www canonical host: https://www.contractjobsusa.com/.
- Do not change DNS, nameservers, domain forwarding or registrar settings as part of this release.

EMPLOYER SOURCES (20)
DigitalOcean, Neo4j, Cloudflare, Bitwarden, Figma, phData, Okta, Block, Abnormal AI, Anthropic, Brex, Robinhood, Bugcrowd, Klaviyo, Accenture Federal Services, Stripe, Coinbase, Databricks, Tenable and Vercel.

CONTACT
contractjobsusa1@gmail.com

This release is a technical website package, not legal advice. Review privacy and terms with qualified counsel before adding applicant data collection or employer submissions.
