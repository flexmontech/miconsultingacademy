const JOB_BOARD_HOSTS = new Set([
  "linkedin", "indeed", "glassdoor", "reed", "totaljobs", "cv-library", "monster",
  "ziprecruiter", "simplyhired", "adzuna", "jooble", "talent", "jobsite", "cwjobs",
  "efinancialcareers", "rigzone", "constructionjobs", "careerbuilder", "dice",
  "builtin", "wellfound", "lever", "greenhouse", "workday", "myworkdayjobs",
  "icims", "smartrecruiters", "ashbyhq", "bamboohr", "jobs", "gov",
  "p6planning", "p6jobs", "primaverap6jobs", "planningjobs",
]);

const JOB_TITLE_REGEX = /\b(vacanc(y|ies)|current vacancy|jobs?|careers?|hiring|planner|planning|scheduler|scheduling|manager|engineer|analyst|director|consultant|coordinator|specialist|officer|architect|supervisor|primavera|p6|pmo|project controls|full[- ]?time|part[- ]?time|contract|permanent|remote|hybrid|salary|£|\$|apply now)\b/i;

const JOB_BOARD_NAME_REGEX = /\b(linkedin|indeed|glassdoor|reed\.co\.uk|reed|totaljobs|cv-library|monster|ziprecruiter|adzuna|jooble|jobsite|cwjobs|careerbuilder|simplyhired|talent\.com|find a job)\b/i;

const BOILERPLATE_REGEX = /^(skip to|sign in|log in|register|apply now|save job|share job|cookies?|accept all|privacy policy|terms of|menu|search jobs|back to results|posted \d+|salary:|location:)/i;

function cleanSegment(text: string): string {
  return text
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isLikelyCompanyName(candidate: string): boolean {
  const trimmed = candidate.trim();
  if (trimmed.length < 2 || trimmed.length > 60) return false;
  if (JOB_BOARD_NAME_REGEX.test(trimmed)) return false;
  if (JOB_TITLE_REGEX.test(trimmed)) return false;
  if (/^\d+$/.test(trimmed)) return false;
  return true;
}

function formatDomainAsName(url: string): string | null {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    const parts = host.split(".");
    const root = parts[0] ?? "";
    const corporateSubdomain = ["careers", "jobs", "apply", "work", "uk", "us", "news", "blog"].includes(root) && parts.length >= 3;
    if (!root || (!corporateSubdomain && (JOB_BOARD_HOSTS.has(root) || /(?:jobs|careers|vacancies|recruitment)/.test(root)))) return null;
    // Handle subdomains like careers.balfourbeatty.com -> balfourbeatty
    const brandPart = corporateSubdomain ? parts[1] ?? root : root;
    if (JOB_BOARD_HOSTS.has(brandPart)) return null;
    return brandPart
      .split(/[-_]/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  } catch {
    return null;
  }
}

export function extractCompanyName(title: string, snippet: string, url: string): string {
  const safeTitle = title.trim();
  const safeSnippet = snippet.trim();

  // 1. Pattern: "<Role> at <Company>" in title
  const atMatch = safeTitle.match(/\bat\s+([A-Z][A-Za-z0-9&.,' -]{1,55}?)(?:\s*[|\-–—]|$)/);
  if (atMatch?.[1]) {
    const candidate = cleanSegment(atMatch[1]);
    if (isLikelyCompanyName(candidate)) return candidate;
  }

  // 2. Inspect title segments separated by |, -, –, —
  const segments = safeTitle
    .split(/\s*[|–—]\s*|\s+-\s+/)
    .map((s) => cleanSegment(s))
    .filter(Boolean);

  for (const seg of segments) {
    if (isLikelyCompanyName(seg)) return seg;
  }

  // 3. Look for employer hints in snippet ("at <Company>", "Join <Company>", "<Company> is hiring")
  const snippetPatterns = [
    /(?:join|at|with)\s+([A-Z][A-Za-z0-9&']+(?:\s+[A-Z][A-Za-z0-9&']+){0,3})(?:\s+(?:as|in|to|for|is|are|has|we|[.,|]))/,
    /([A-Z][A-Za-z0-9&']+(?:\s+[A-Z][A-Za-z0-9&']+){0,3})\s+(?:is\s+(?:hiring|recruiting|seeking|looking)|are\s+(?:hiring|recruiting|seeking))/,
  ];
  for (const pattern of snippetPatterns) {
    const match = safeSnippet.match(pattern);
    if (match?.[1] && isLikelyCompanyName(match[1])) {
      return match[1].trim();
    }
  }

  // 4. Direct corporate website domain (skip job boards)
  const domainName = formatDomainAsName(url);
  if (domainName) return domainName;

  // 5. Fallback to first non-board segment or cleaned title
  const fallback = segments.find((s) => isLikelyCompanyName(s));
  if (fallback) return fallback.slice(0, 60);

  return "Organisation (see source)";
}

function truncateAtWord(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  const slice = text.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(" ");
  return `${(lastSpace > 40 ? slice.slice(0, lastSpace) : slice).replace(/[,;:\s]+$/, "")}…`;
}

export function summarizePublicEvidence(rawSnippet: string): string[] {
  const topics = [
    { pattern: /\b(primavera|p6)\b/i, label: "Primavera P6 planning and scheduling" },
    { pattern: /\bpmo\b/i, label: "PMO" },
    { pattern: /\bproject controls\b/i, label: "project controls" },
    { pattern: /\bagile\b/i, label: "Agile" },
    { pattern: /\bscrum\b/i, label: "Scrum" },
  ].filter((topic) => topic.pattern.test(rawSnippet)).map((topic) => topic.label);
  const sectors = ["nuclear", "rail", "construction", "infrastructure", "engineering", "energy"]
    .filter((sector) => new RegExp(`\\b${sector}\\b`, "i").test(rawSnippet));
  const summary: string[] = [];
  if (topics.length) summary.push(`Public source references ${topics.slice(0, 2).join(" and ")}.`);
  if (sectors.length) summary.push(`Sector mentioned: ${sectors.slice(0, 2).join(" and ")}.`);
  else if (/\b(hiring|recruiting|vacanc(?:y|ies)|jobs?|careers?)\b/i.test(rawSnippet)) {
    summary.push("Recruitment activity mentioned in the public source.");
  }
  return summary.length ? summary.slice(0, 2) : formatEvidenceBullets(rawSnippet, 1, 140);
}

export function formatEvidenceBullets(rawSnippet: string, maxBullets = 3, maxLength = 165): string[] {
  if (!rawSnippet || !rawSnippet.trim()) {
    return ["Public snippet not available — open the source link for full details."];
  }

  const cleaned = rawSnippet
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s*\|\s*/g, ". ")
    .replace(/\s*[•▪●■►]\s*/g, ". ")
    .replace(/[\r\n]+/g, ". ")
    .replace(/\.{2,}/g, ".")
    .replace(/\s+/g, " ")
    .trim();

  const rawParts = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((p) => p.replace(/^[-–—:.\s]+/, "").trim())
    .filter((p) => p.length >= 24 && !BOILERPLATE_REGEX.test(p));

  const unique: string[] = [];
  const seen = new Set<string>();

  for (const part of rawParts) {
    const key = part.toLowerCase().slice(0, 40);
    if (seen.has(key)) continue;
    seen.add(key);
    const formatted = truncateAtWord(part, maxLength);
    unique.push(formatted.endsWith(".") || formatted.endsWith("…") || formatted.endsWith("!") || formatted.endsWith("?") ? formatted : `${formatted}.`);
    if (unique.length >= maxBullets) break;
  }

  if (unique.length > 0) return unique;
  return [truncateAtWord(cleaned || "Public snippet not available.", maxLength)];
}