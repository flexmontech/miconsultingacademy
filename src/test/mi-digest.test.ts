import { describe, expect, it } from "vitest";
import {
  buildDigestEmail,
  isDigestDay,
  isPublicHttpsUrl,
  cleanCompanyName,
  DIGEST_RECIPIENT,
  excludeKnownCandidates,
  extractContacts,
  findContactPageUrl,
  rankProspects,
  siteMatchesCompany,
  type DigestProspect,
} from "@/lib/mi/digest";

function prospect(overrides: Partial<DigestProspect>): DigestProspect {
  return {
    companyName: "Stepnell Limited",
    country: "United Kingdom",
    awardingBody: "Warwick District Council",
    sourceTitle: "Construction contractor for a country park",
    sourceSummary: "",
    sourceUrl: "https://www.contractsfinder.service.gov.uk/notice/abc",
    sourceName: "UK Contracts Finder",
    awardValue: 3287458,
    publishedDate: "2026-12-02T00:00:00Z",
    dateLabel: "Published",
    website: "https://stepnell.co.uk",
    contactEmail: "enquiries@stepnell.co.uk",
    emailDomainAcceptsMail: true,
    contactPhone: "01788 574511",
    contactSourceUrl: "https://stepnell.co.uk/contact",
    industry: "Construction and infrastructure",
    suggestedProgramme: "Primavera P6 Planning and Scheduling",
    opportunity: "A new construction award may need planning support.",
    ...overrides,
  };
}

describe("Monday and Thursday prospect digest", () => {
  it("runs scheduled searches on Monday and Thursday only", () => {
    expect(isDigestDay(new Date("2026-12-21T07:12:00Z"))).toBe(true);
    expect(isDigestDay(new Date("2026-12-17T07:12:00Z"))).toBe(true);
    for (const day of ["2026-12-16", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-22"]) {
      expect(isDigestDay(new Date(`${day}T07:12:00Z`))).toBe(false);
    }
  });
  it("only fetches public HTTPS websites, never private addresses or credentials", () => {
    expect(isPublicHttpsUrl("https://www.haskell.com/contact-us/")).toBe(true);
    for (const url of ["http://haskell.com", "https://127.0.0.1/", "https://10.0.0.1", "https://[::1]/", "https://localhost", "https://app.internal", "https://user:pass@company.com", "https://company.com:8080"]) {
      expect(isPublicHttpsUrl(url)).toBe(false);
    }
  });
  it("sends to the sales manager address the client supplied", () => {
    expect(DIGEST_RECIPIENT).toBe("info@mi-consulting.co.uk");
  });

  it("never repeats a prospect already in the pipeline, sent before, or listed twice", () => {
    const candidates = [
      { companyName: "Stepnell Limited" },
      { companyName: "STEPNELL LTD" },
      { companyName: "Wardell Armstrong LLP" },
      { companyName: "Balfour Beatty plc" },
      { companyName: "New Civils Inc" },
    ];
    const known = [{ companyName: "Wardell Armstrong" }, { companyName: "Balfour Beatty", domain: "balfourbeatty.com" }];
    expect(excludeKnownCandidates(candidates, known).map((c) => c.companyName)).toEqual(["Stepnell Limited", "New Civils Inc"]);
  });

  it("only reads contact details published on the organisation's own website", () => {
    const html = `<a href="mailto:enquiries@stepnell.co.uk">Email</a> <a href="mailto:someone@gmail.com">x</a>
      <a href="mailto:noreply@stepnell.co.uk">n</a> careers@stepnell.co.uk logo@2x.png
      <a href="tel:+2442039220600">bad</a> <a href="tel:+441788574511">01788 574511</a> Company number 01234567890`;
    expect(extractContacts(html, "stepnell.co.uk")).toEqual({
      emails: ["enquiries@stepnell.co.uk", "careers@stepnell.co.uk"],
      phones: ["+441788574511"],
    });
  });

  it("formats a US number from a phone link for reading", () => {
    expect(extractContacts('<a href="tel:+19047914500">Call</a>', "haskell.com").phones).toEqual(["+1 (904) 791-4500"]);
  });

  it("returns no contact details when none are published, rather than guessing", () => {
    expect(extractContacts("<p>Welcome to our website. Registered number 12345678.</p>", "example.co.uk")).toEqual({ emails: [], phones: [] });
  });

  it("reads a labelled telephone number from page text when there is no phone link", () => {
    expect(extractContacts("<p>Telephone: 020 7946 0958</p>", "example.co.uk").phones).toEqual(["020 7946 0958"]);
  });

  it("accepts a website only when the organisation's name is on it", () => {
    expect(siteMatchesCompany("Stepnell Limited", "stepnell.co.uk", "Stepnell – complete construction partner")).toBe(true);
    expect(siteMatchesCompany("Wardell Armstrong LLP", "wardell-armstrong.com", "Engineering consultancy")).toBe(true);
    expect(siteMatchesCompany("JT Mackley & Co. Ltd", "mackley.co.uk", "Civil engineering contractor")).toBe(true);
    expect(siteMatchesCompany("HDR Engineering Inc", "hdrinc.com", "We are HDR")).toBe(true);
    expect(siteMatchesCompany("British Telecommunications Limited", "bt.com", "BT Group, formerly British Telecom")).toBe(true);
    expect(siteMatchesCompany("Floyd Construction Corp", "acmeconstruction.com", "Acme Construction builds homes")).toBe(false);
    expect(siteMatchesCompany("Stepnell Limited", "another-builder.co.uk", "We are Another Builder")).toBe(false);
  });

  it("finds the organisation's own contact page and ignores other sites", () => {
    const html = `<a href="https://twitter.com/contact">Contact</a><a href="/contact-us/">Contact us</a>`;
    expect(findContactPageUrl(html, "https://www.stepnell.co.uk/")).toBe("https://www.stepnell.co.uk/contact-us/");
  });

  it("tidies register names without changing mixed-case ones", () => {
    expect(cleanCompanyName("JT Mackley &amp; Co. Ltd")).toBe("JT Mackley & Co. Ltd");
    expect(cleanCompanyName("BRITISH TELECOMMUNICATIONS LIMITED")).toBe("British Telecommunications Limited");
  });

  it("lists prospects with a public email first and caps the digest", () => {
    const none = prospect({ companyName: "No Contact Ltd", contactEmail: null, contactPhone: null });
    const phoneOnly = prospect({ companyName: "Phone Only Ltd", contactEmail: null });
    const full = prospect({ companyName: "Full Contact Ltd" });
    expect(rankProspects([none, phoneOnly, full], 2).map((p) => p.companyName)).toEqual(["Full Contact Ltd", "Phone Only Ltd"]);
  });

  it("states missing contact details plainly and escapes register text in the email", () => {
    const email = buildDigestEmail(
      [
        prospect({ companyName: "A <b>& Sons", contactEmail: null }),
        prospect({ companyName: "Unknown Civils Ltd", contactEmail: null, contactPhone: null, website: null }),
      ],
      new Date("2026-12-21T07:12:00Z"),
    );
    expect(email.subject).toBe("MI Consulting Academy — 2 new prospects for verification (21 Dec 2026)");
    expect(email.html).toContain("A &lt;b&gt;&amp; Sons");
    expect(email.html).toContain("Not published on their website");
    expect(email.html).toContain("£3,287,458");
    expect(email.html).toContain("Published 2 Dec 2026");
    expect(email.html.indexOf("No public contact details found")).toBeLessThan(email.html.indexOf("Unknown Civils Ltd"));
    expect(email.text).toContain("Email: Not published on the organisation's website");
    expect(email.text).toContain("- Unknown Civils Ltd (United Kingdom)");
  });
});
