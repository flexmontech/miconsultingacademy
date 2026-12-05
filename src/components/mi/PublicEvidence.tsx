import { ExternalLink } from "lucide-react";
import { summarizePublicEvidence } from "@/lib/mi/discovery-parser";

function sourceLink(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return { href: url.href, label: url.hostname.replace(/^www\./, "") };
  } catch {
    return null;
  }
}

function displayDate(value?: string | null) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  }).format(date);
}

export function PublicEvidence({ evidence, sources, publishedAt, searchedAt, website }: {
  evidence: string;
  sources: string[];
  publishedAt?: string | null;
  searchedAt?: string | null;
  website?: string | null;
}) {
  const bullets = summarizePublicEvidence(evidence);
  const links = [...new Set(sources)].flatMap((value) => {
    const link = sourceLink(value);
    return link ? [link] : [];
  });
  const companyWebsite = website ? sourceLink(website) : null;

  return (
    <section aria-label="Public evidence and sources" className="min-w-0 space-y-3 text-sm">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Public Evidence & Sources</h4>
      <ul className="list-disc space-y-1.5 pl-4 leading-relaxed text-foreground">
        {bullets.map((bullet, index) => <li key={index} className="break-words">{bullet}</li>)}
      </ul>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 border-t border-border pt-3 text-xs">
        <dt className="text-muted-foreground">Sources</dt>
        <dd className="flex min-w-0 flex-wrap gap-x-3 gap-y-1">
          {links.length ? links.map((link, index) => (
            <a key={link.href} href={link.href} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 text-accent underline">
              <span className="break-all">{index + 1}. {link.label}</span><ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          )) : "Not available"}
        </dd>
        <dt className="text-muted-foreground">Published</dt><dd>{displayDate(publishedAt)}</dd>
        <dt className="text-muted-foreground">Discovered</dt><dd>{displayDate(searchedAt)}</dd>
        {companyWebsite && <>
          <dt className="text-muted-foreground">Website</dt>
          <dd><a href={companyWebsite.href} target="_blank" rel="noreferrer" className="inline-flex max-w-full items-center gap-1 text-accent underline"><span className="break-all">{companyWebsite.label}</span><ExternalLink className="h-3 w-3 shrink-0" /></a></dd>
        </>}
      </dl>
    </section>
  );
}