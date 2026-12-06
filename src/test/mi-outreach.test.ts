import { describe, expect, it } from "vitest";
import { acceptsDemoDetails } from "@/lib/mi/demo-session";
import {
  buildExecutiveEmailHtml,
  buildRawMimeEmail,
  canExportEmail,
  emailClipboardText,
  emailLink,
  followUpState,
} from "@/lib/mi/outreach";

describe("demo login and sales follow-up rules", () => {
  it("copies the recipient, subject and complete multiline message without encoding", () => {
    expect(emailClipboardText(" buyer@example.com ", " P6 & PMO ", "Dear Alex,\n\nA training enquiry.\n\nRegards")).toBe("To: buyer@example.com\nSubject: P6 & PMO\n\nDear Alex,\n\nA training enquiry.\n\nRegards");
  });
  it("requires human approval before exporting an email", () => {
    expect(canExportEmail("buyer@example.com", "P6", "Hello", false)).toBe(false);
    expect(canExportEmail("buyer@example.com", "P6", "Hello", true)).toBe(true);
  });
  it("requires a valid recipient and non-empty subject and body before export", () => {
    expect(canExportEmail("invalid", "P6", "Hello", true)).toBe(false);
    expect(canExportEmail("buyer@example.com", " ", "Hello", true)).toBe(false);
    expect(canExportEmail("buyer@example.com", "P6", " ", true)).toBe(false);
  });
  it("accepts any non-empty login details, including non-email usernames and short passwords", () => {
    expect(acceptsDemoDetails("client demo", "x")).toBe(true);
    expect(acceptsDemoDetails("anything", "123")).toBe(true);
    expect(acceptsDemoDetails(" ", "x")).toBe(false);
    expect(acceptsDemoDetails("client", " ")).toBe(false);
  });
  it("opens an encoded manual email draft addressed to the supplied contact", () => {
    expect(emailLink("buyer@example.com", "P6 & PMO", "Hello\nTeam")).toBe("mailto:buyer%40example.com?subject=P6%20%26%20PMO&body=Hello%0ATeam");
    expect(emailLink("unknown", "P6", "Hello")).toBeNull();
  });
  it("marks past follow-up dates overdue and future dates upcoming", () => {
    const now = new Date("2026-12-04T22:30:00Z");
    expect(followUpState("2026-12-04T22:00:00Z", "Qualified", now)).toBe("overdue");
    expect(followUpState("2026-12-06T10:00:00Z", "Qualified", now)).toBe("upcoming");
  });
  it("excludes closed prospects and empty dates from reminders", () => {
    const now = new Date("2026-12-04T22:30:00Z");
    expect(followUpState("2026-12-01T10:00:00Z", "Converted", now)).toBeNull();
    expect(followUpState("2026-12-01T10:00:00Z", "Not Suitable", now)).toBeNull();
    expect(followUpState(null, "New", now)).toBeNull();
  });
  it("formats executive HTML email with clean paragraphs, escaping and MI signature", () => {
    const html = buildExecutiveEmailHtml("Dear Alex,\n\nTraining for <Acme & Co>.\n\nKind regards,\n\nCorporate Client Services");
    expect(html).toContain("#0D4A79");
    expect(html).toContain("Training for &lt;Acme &amp; Co&gt;.");
    expect(html).toContain("+44 07498 536751");
    expect(html).toContain("info@mi-consulting.co.uk");
    expect(html).toContain("www.miconsulting-academy.com");
  });
  it("builds a base64url MIME email and rejects header injection", () => {
    const raw = buildRawMimeEmail({
      to: "flexmontest@gmail.com",
      subject: "Primavera P6 — Enquiry",
      text: "Hello",
      html: "<p>Hello</p>",
    });
    expect(raw).not.toMatch(/[+/=]/);
    expect(() =>
      buildRawMimeEmail({ to: "a@b.com\r\nBcc: c@d.com", subject: "Hi", text: "Hello", html: "<p>Hello</p>" }),
    ).toThrow();
  });
});