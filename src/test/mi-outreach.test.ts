import { describe, expect, it } from "vitest";
import { acceptsDemoDetails } from "@/lib/mi/demo-session";
import { canExportEmail, emailClipboardText, emailLink, followUpState } from "@/lib/mi/outreach";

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
});