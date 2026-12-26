import { normalizeCompanyName, normalizeDomain, type CountryOption } from "./constants";

/** Sales manager inbox that receives the Monday prospect digest. */
export const DIGEST_RECIPIENT = "info@mi-consulting.co.uk";
export const DIGEST_MAX_PROSPECTS = 12;
export const DIGEST_SCHEDULE_LABEL = "Every Monday, 07:12 UTC";

export function isDigestDay(date: Date): boolean {
  return date.getUTCDay() === 1;
}

export function isPublicHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.username && !url.password && (!url.port || url.port === "443")
      && /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)
      && !/(^|\.)(localhost|local|internal|test|invalid|example)$/.test(host)
      && !host.endsWith(".arpa") && !host.endsWith(".metadata.google.internal");
  } catch {
    return false;
  }
}

export interface DigestCandidate {
  companyName: string;
  country: CountryOption;
  awardingBody: string;
  sourceTitle: string;
  sourceSummary: string;
  sourceUrl: string;
  sourceName: string;
  awardValue: number | null;
  publishedDate: string;
  /** What the date means for this source, e.g. "Published" or "Contract starts". */
  dateLabel: string;
}

export interface DigestProspect extends DigestCandidate {
  website: string | null;
  contactEmail: string | null;
  /** true = mail server confirmed, null = could not be checked. Addresses whose domain has no mail server are dropped. */
  emailDomainAcceptsMail: boolean | null;
  contactPhone: string | null;
  contactSourceUrl: string | null;
  industry: string;
  suggestedProgramme: string;
  opportunity: string;
}

const LEGAL_WORDS = new Set([
  "limited", "ltd", "llp", "plc", "inc", "incorporated", "llc", "corp", "corporation", "company", "co", "group",
  "holdings", "uk", "usa", "us", "the", "and", "of", "for", "services", "solutions", "international", "global", "lp",
]);
/** Trade words shared by many firms; never enough on their own to tie a website to a name. */
const GENERIC_TRADE_WORDS = new Set([
  "construction", "engineering", "engineers", "technologies", "technology", "infrastructure", "consulting", "consultants",
  "partners", "contractors", "contracting", "building", "builders", "associates", "systems", "management", "design",
  "civil", "civils", "enterprises", "industries", "environmental", "electrical", "mechanical", "projects", "network", "networks",
]);
const KEEP_UPPER = new Set(["UK", "USA", "US", "LLP", "PLC", "LLC", "NHS", "BT", "IT", "LP"]);
const LOWER_WORDS = new Set(["and", "of", "the", "for", "in"]);

export function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;|&rsquo;/gi, "'")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
}

/** Tidy a supplier name from a public register: decode entities and soften ALL-CAPS names. */
export function cleanCompanyName(raw: string): string {
  const name = decodeEntities(raw).replace(/\s+/g, " ").trim().replace(/[.,;]+$/, "");
  if (!name || name !== name.toUpperCase()) return name;
  return name
    .split(" ")
    .map((word, index) => {
      if (KEEP_UPPER.has(word)) return word;
      const lower = word.toLowerCase();
      if (index > 0 && LOWER_WORDS.has(lower)) return lower;
      if (/^[A-Z]{2,4}$/.test(word) && !LEGAL_WORDS.has(lower) && !/[AEIOU]/.test(word)) return word;
      return lower.replace(/(^|[-'.&/(])([a-z])/g, (_, lead: string, letter: string) => lead + letter.toUpperCase());
    })
    .join(" ");
}

/** Distinctive words of a company name, ignoring legal suffixes and filler. */
export function companyKeyTokens(name: string): string[] {
  return normalizeCompanyName(name)
    .split(" ")
    .filter((token) => token.length >= 2 && !LEGAL_WORDS.has(token));
}

/** A website is accepted only when the organisation's own name appears in its address or on its page. */
export function siteMatchesCompany(name: string, domain: string, pageText: string): boolean {
  const tokens = companyKeyTokens(name);
  if (tokens.length === 0) return false;
  const label = (domain.toLowerCase().split(".")[0] ?? "").replace(/[^a-z0-9]/g, "");
  const text = ` ${htmlToTextLower(pageText)} `;
  const distinctive = tokens.slice(0, 3).filter((token) => token.length >= 3 && !GENERIC_TRADE_WORDS.has(token));
  if (distinctive.some((token) => label.includes(token))) return true;
  // Initials such as bt.com for British Telecommunications, only when the name is also on the page.
  const initials = tokens.map((token) => token.charAt(0)).join("");
  if (initials.length >= 2 && label === initials && distinctive.some((token) => text.includes(` ${token} `))) return true;
  return text.includes(` ${tokens.slice(0, 2).join(" ")} `);
}

/**
 * Likely website addresses built from the organisation's own name, used when no website suggestion is available.
 * Each one is still opened and accepted only when the organisation's name is on the site.
 */
export function guessWebsiteDomains(name: string, country: CountryOption): string[] {
  const tokens = companyKeyTokens(name).map((token) => token.replace(/[^a-z0-9]/g, "")).filter(Boolean);
  const first = tokens[0];
  if (!first) return [];
  const labels = [tokens.slice(0, 2).join(""), first].filter((label, index, all) => label.length >= 3 && !GENERIC_TRADE_WORDS.has(label) && all.indexOf(label) === index);
  const endings = country === "United Kingdom" ? [".co.uk", ".com"] : [".com"];
  return labels.flatMap((label) => endings.map((ending) => `${label}${ending}`)).slice(0, 4);
}

function htmlToTextLower(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ");
}

export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  ).replace(/\s+/g, " ");
}

function decodeCloudflareEmail(hex: string): string | null {
  const key = Number.parseInt(hex.slice(0, 2), 16);
  if (!Number.isFinite(key)) return null;
  let out = "";
  for (let i = 2; i + 1 < hex.length; i += 2) {
    out += String.fromCharCode(Number.parseInt(hex.slice(i, i + 2), 16) ^ key);
  }
  return out;
}

const BLOCKED_LOCAL = /^(no-?reply|do-?not-?reply|abuse|postmaster|webmaster|privacy|dpo|gdpr|dataprotection|unsubscribe|example|email|name|you|user)/;
const EMAIL_RANK = [/train|learning|development|l-?and-?d/, /^hr|people|talent/, /enquir|inquir/, /^info/, /contact|hello/, /sales|business|bd/, /office|admin|reception|mail/];

function rankEmail(email: string): number {
  const local = email.split("@")[0] ?? "";
  if (/career|recruit|job|press|media|invest|supplier|account|invoice/.test(local)) return 50;
  const index = EMAIL_RANK.findIndex((pattern) => pattern.test(local));
  if (index !== -1) return index;
  // Shared inboxes come before a named person's address.
  return /[._]/.test(local) ? 30 : 20;
}

function sameOrganisationDomain(emailDomain: string, siteDomain: string): boolean {
  return emailDomain === siteDomain || emailDomain.endsWith(`.${siteDomain}`) || siteDomain.endsWith(`.${emailDomain}`);
}

function cleanPhone(raw: string): string | null {
  const value = decodeEntities(decodeURIComponentSafe(raw)).replace(/[^\d+()\s.-]/g, "").replace(/\s+/g, " ").trim();
  const digits = value.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 12) return null;
  if (/^(\d)\1+$/.test(digits)) return null;
  if (/^\+1\d{10}$/.test(value)) return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  return value;
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Read publicly listed emails and phone numbers from a page of the organisation's own website. Nothing is inferred. */
export function extractContacts(html: string, siteDomain: string): { emails: string[]; phones: string[] } {
  const domain = siteDomain.toLowerCase().replace(/^www\./, "");
  const found = new Set<string>();
  for (const match of html.matchAll(/data-cfemail="([0-9a-f]+)"/gi)) {
    const decoded = decodeCloudflareEmail(match[1] ?? "");
    if (decoded) found.add(decoded.toLowerCase());
  }
  const searchable = decodeEntities(html).replace(/%40/gi, "@");
  for (const match of searchable.matchAll(/[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi)) {
    found.add(match[0].toLowerCase().replace(/\.$/, ""));
  }
  const emails = [...found]
    .filter((email) => {
      const [local, emailDomain] = email.split("@");
      if (!local || !emailDomain) return false;
      if (/\.(png|jpe?g|gif|svg|webp|css|js)$/.test(emailDomain)) return false;
      if (BLOCKED_LOCAL.test(local)) return false;
      return sameOrganisationDomain(emailDomain, domain);
    })
    .sort((a, b) => rankEmail(a) - rankEmail(b) || a.length - b.length);

  const phones: string[] = [];
  const addPhone = (raw: string) => {
    const phone = cleanPhone(raw);
    if (phone && !phones.some((existing) => existing.replace(/\D/g, "") === phone.replace(/\D/g, ""))) phones.push(phone);
  };
  for (const match of html.matchAll(/href=["']tel:([^"']+)["']/gi)) addPhone(match[1] ?? "");
  if (phones.length === 0) {
    const text = htmlToText(html);
    for (const match of text.matchAll(/(?:tel(?:ephone)?|phone|call(?: us)?(?: on)?|switchboard)\s*[:.]?\s*(\+?[\d(][\d\s().-]{8,18}\d)/gi)) {
      addPhone(match[1] ?? "");
    }
  }
  return { emails, phones };
}

/** Find the organisation's own contact page from its home page links. */
export function findContactPageUrl(html: string, baseUrl: string): string | null {
  let base: URL;
  try {
    base = new URL(baseUrl);
  } catch {
    return null;
  }
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = match[1] ?? "";
    const label = htmlToText(match[2] ?? "").toLowerCase();
    if (!/contact|get-in-touch|get in touch/.test(`${href.toLowerCase()} ${label}`)) continue;
    if (/^(mailto|tel|javascript):/i.test(href)) continue;
    try {
      const url = new URL(href, base);
      if (url.hostname.replace(/^www\./, "") === base.hostname.replace(/^www\./, "")) return url.toString();
    } catch {
      // Ignore malformed links.
    }
  }
  return null;
}

export interface KnownOrganisation {
  companyName: string;
  domain?: string | null;
}

/** Remove organisations already in the pipeline or already sent in an earlier digest, and repeats within this batch. */
export function excludeKnownCandidates<T extends { companyName: string }>(candidates: T[], known: KnownOrganisation[]): T[] {
  const names = new Set(known.map((item) => normalizeCompanyName(item.companyName)).filter(Boolean));
  const keys = new Set(known.map((item) => companyKeyTokens(item.companyName).join(" ")).filter(Boolean));
  const fresh: T[] = [];
  for (const candidate of candidates) {
    const name = normalizeCompanyName(candidate.companyName);
    const key = companyKeyTokens(candidate.companyName).join(" ");
    if (!name || names.has(name) || (key && keys.has(key))) continue;
    names.add(name);
    if (key) keys.add(key);
    fresh.push(candidate);
  }
  return fresh;
}

export function isKnownDomain(website: string | null, known: KnownOrganisation[]): boolean {
  const domain = normalizeDomain(website);
  if (!domain) return false;
  return known.some((item) => normalizeDomain(item.domain) === domain);
}

export function hasPublicContact(prospect: DigestProspect): boolean {
  return Boolean(prospect.contactEmail || prospect.contactPhone);
}

/** Prospects with a public email first, then a phone, then the rest; capped for a readable digest. */
export function rankProspects(prospects: DigestProspect[], limit = DIGEST_MAX_PROSPECTS): DigestProspect[] {
  const score = (p: DigestProspect) => (p.contactEmail ? 2 : 0) + (p.contactPhone ? 1 : 0);
  return [...prospects].sort((a, b) => score(b) - score(a)).slice(0, limit);
}

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function formatAwardValue(value: number | null, country: CountryOption): string | null {
  if (value === null || !Number.isFinite(value) || value <= 0) return null;
  const symbol = country === "United Kingdom" ? "£" : "$";
  return `${symbol}${Math.round(value).toLocaleString("en-GB")}`;
}

export function decisionMakerSearchUrl(companyName: string): string {
  const keywords = `"${companyName}" PMO OR "project controls" OR "learning and development"`;
  return `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(keywords)}`;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "Date not stated";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function buildDigestEmail(prospects: DigestProspect[], runDate: Date): { subject: string; text: string; html: string } {
  const dateLabel = runDate.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });
  const withEmail = prospects.filter((p) => p.contactEmail).length;
  const withPhone = prospects.filter((p) => p.contactPhone).length;
  const subject = `MI Consulting Academy — ${prospects.length} new prospect${prospects.length === 1 ? "" : "s"} for verification (${runDate.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" })})`;

  const contactable = prospects.filter(hasPublicContact);
  const uncontactable = prospects.filter((p) => !hasPublicContact(p));

  const textBlocks = contactable.map((p, index) => {
    const value = formatAwardValue(p.awardValue, p.country);
    return [
      `${index + 1}. ${p.companyName} (${p.country})`,
      `   Sector: ${p.industry}`,
      `   Public signal: ${p.sourceTitle} — awarded by ${p.awardingBody}${value ? `, ${value}` : ""} (${p.dateLabel.toLowerCase()} ${formatDate(p.publishedDate)})`,
      `   Opportunity: ${p.opportunity}`,
      `   Suggested course: ${p.suggestedProgramme}`,
      `   Email: ${p.contactEmail ?? "Not published on the organisation's website"}`,
      `   Telephone: ${p.contactPhone ?? "Not published on the organisation's website"}`,
      `   Website: ${p.website ?? "Not confirmed"}`,
      `   Source: ${p.sourceUrl}`,
      `   Find decision-makers: ${decisionMakerSearchUrl(p.companyName)}`,
    ].join("\n");
  });
  const text = [
    `MI Consulting Academy — New prospects for verification`,
    dateLabel,
    "",
    `${prospects.length} new organisation(s), none already in the pipeline or sent before. ${withEmail} with a public email, ${withPhone} with a public telephone number.`,
    "",
    textBlocks.join("\n\n"),
    "",
    ...(uncontactable.length > 0
      ? [
          "NO PUBLIC CONTACT DETAILS FOUND — research needed",
          ...uncontactable.map((p) => `- ${p.companyName} (${p.country}): ${p.sourceTitle} — ${p.sourceUrl}`),
          "",
        ]
      : []),
    "Contact details were read from each organisation's own public website and are never guessed. Please verify before any outreach. No prospect has been contacted.",
  ].join("\n");

  const row = (label: string, valueHtml: string) =>
    `<tr><td style="padding: 3px 14px 3px 0; font-size: 13px; color: #64748b; font-weight: 600; vertical-align: top; white-space: nowrap;">${label}</td><td style="padding: 3px 0; font-size: 13px; color: #1e293b; line-height: 1.5;">${valueHtml}</td></tr>`;
  const link = (href: string, label: string) => `<a href="${esc(href)}" style="color: #0D4A79; text-decoration: none; font-weight: 600;">${esc(label)}</a>`;
  const missing = `<span style="color: #94a3b8;">Not published on their website</span>`;

  const researchList = uncontactable.length === 0 ? "" : `
    <tr>
      <td style="padding: 6px 32px 18px 32px;">
        <p style="margin: 0 0 4px 0; font-size: 11px; font-weight: 700; color: #0D4A79; text-transform: uppercase; letter-spacing: 0.6px;">No public contact details found</p>
        <p style="margin: 0 0 10px 0; font-size: 13px; color: #64748b; line-height: 1.5;">New organisations with a recent award whose website or contact details could not be confirmed. These need manual research.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top: 1px solid #e2e8f0;">${uncontactable.map((p) => `
          <tr>
            <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0;">
              <p style="margin: 0 0 2px 0; font-size: 14px; font-weight: 700; color: #0f172a;">${esc(p.companyName)} <span style="font-weight: 400; color: #64748b;">&bull; ${esc(p.country)}</span></p>
              <p style="margin: 0 0 4px 0; font-size: 13px; color: #475569; line-height: 1.5;">${esc(p.sourceTitle)}</p>
              <p style="margin: 0; font-size: 13px;">${link(p.sourceUrl, "View public source")} &nbsp;&bull;&nbsp; ${link(decisionMakerSearchUrl(p.companyName), "Find decision-makers")}${p.website ? ` &nbsp;&bull;&nbsp; ${link(p.website, "Website")}` : ""}</p>
            </td>
          </tr>`).join("")}
        </table>
      </td>
    </tr>`;

  const cards = contactable.map((p, index) => {
    const value = formatAwardValue(p.awardValue, p.country);
    const emailHtml = p.contactEmail
      ? `${link(`mailto:${p.contactEmail}`, p.contactEmail)}${p.emailDomainAcceptsMail ? ` <span style="color: #15803d; font-size: 12px;">&#10003; mail server confirmed</span>` : ""}`
      : missing;
    const phoneHtml = p.contactPhone ? link(`tel:${p.contactPhone.replace(/[^\d+]/g, "")}`, p.contactPhone) : missing;
    const websiteHtml = p.website ? link(p.website, p.website.replace(/^https?:\/\//, "").replace(/\/$/, "")) : `<span style="color: #94a3b8;">Not confirmed</span>`;
    return `
    <tr>
      <td style="padding: 0 32px 18px 32px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 8px;">
          <tr>
            <td style="padding: 16px 18px 6px 18px;">
              <p style="margin: 0 0 2px 0; font-size: 11px; font-weight: 700; color: #0D4A79; text-transform: uppercase; letter-spacing: 0.6px;">Prospect ${index + 1} &bull; ${esc(p.country)}</p>
              <p style="margin: 0 0 2px 0; font-size: 17px; font-weight: 700; color: #0f172a; line-height: 1.3;">${esc(p.companyName)}</p>
              <p style="margin: 0; font-size: 13px; color: #64748b;">${esc(p.industry)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding: 8px 18px 4px 18px;">
              <p style="margin: 0 0 10px 0; font-size: 14px; line-height: 1.55; color: #1e293b;">${esc(p.opportunity)}</p>
              <table role="presentation" cellpadding="0" cellspacing="0">
                ${row("Public signal", `${esc(p.sourceTitle)}<br><span style="color: #64748b;">Awarded by ${esc(p.awardingBody)}${value ? ` &bull; ${esc(value)}` : ""} &bull; ${esc(p.dateLabel)} ${esc(formatDate(p.publishedDate))}</span>`)}
                ${row("Suggested course", esc(p.suggestedProgramme))}
                ${row("Email", emailHtml)}
                ${row("Telephone", phoneHtml)}
                ${row("Website", websiteHtml)}
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding: 10px 18px 14px 18px; font-size: 13px;">
              ${link(p.sourceUrl, `View public source (${p.sourceName})`)} &nbsp;&bull;&nbsp; ${link(decisionMakerSearchUrl(p.companyName), "Find decision-makers")}
            </td>
          </tr>
        </table>
      </td>
    </tr>`;
  }).join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 24px 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; background-color: #f1f5f9;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 640px; margin: 0 auto; background: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0;">
    <tr>
      <td style="background-color: #0D4A79; padding: 22px 32px; border-radius: 8px 8px 0 0;">
        <p style="margin: 0 0 4px 0; font-size: 12px; font-weight: 700; color: #bfdbfe; text-transform: uppercase; letter-spacing: 0.8px;">MI Consulting Academy</p>
        <p style="margin: 0; font-size: 20px; font-weight: 700; color: #ffffff; line-height: 1.3;">New prospects for verification</p>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #dbeafe;">${esc(dateLabel)}</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 22px 32px 18px 32px;">
        <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #1e293b;"><strong>${prospects.length} new organisation${prospects.length === 1 ? "" : "s"}</strong> with a recent public contract award, for your review. None are already in the pipeline or were sent in an earlier digest.</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 0 32px 20px 32px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-radius: 8px; background-color: #f8fafc;">
          <tr>${[[String(prospects.length), "New prospects"], [String(withEmail), "With public email"], [String(withPhone), "With telephone"]].map(([figure, label], index) => `
            <td width="33%" style="padding: 14px 8px; text-align: center;${index > 0 ? " border-left: 1px solid #e2e8f0;" : ""}">
              <p style="margin: 0; font-size: 22px; font-weight: 700; color: #0D4A79; line-height: 1.2;">${figure}</p>
              <p style="margin: 2px 0 0 0; font-size: 11px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px;">${label}</p>
            </td>`).join("")}
          </tr>
        </table>
      </td>
    </tr>${cards}${researchList}
    <tr>
      <td style="padding: 4px 32px 24px 32px;">
        <p style="margin: 0; font-size: 12px; line-height: 1.6; color: #64748b;">Contact details were read from each organisation's own public website on the date above and are never guessed or generated. A contract award is a possible training signal, not a confirmed need. Please verify each prospect before any outreach. No prospect has been contacted.</p>
      </td>
    </tr>
    <tr>
      <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 12px 32px; font-size: 11px; color: #64748b; text-align: center; border-radius: 0 0 8px 8px;">
        MI Consulting Academy &bull; +44 07498 536751 &bull; info@mi-consulting.co.uk &bull; www.miconsulting-academy.com
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}
