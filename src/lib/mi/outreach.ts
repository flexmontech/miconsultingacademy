export function buildEmailDraft(lead: { company_name: string; suggested_programme: string | null; contact_name?: string | null }) {
  const course = lead.suggested_programme || "project management training";
  return {
    subject: `${course} — training enquiry for ${lead.company_name}`,
    body: `Dear ${lead.contact_name?.trim() || "team"},\n\nI’m writing from MI Consulting Academy to ask whether ${lead.company_name} is considering ${course} for its team.\n\nWould you be open to a brief introductory call to discuss your training needs, suitable course options and delivery dates? We can share programme details and discuss a quotation for your team.\n\nKind regards,\n\nCorporate Client Services\nMI Consulting Academy\nTel: +44 07498 536751\nEmail: info@mi-consulting.co.uk\nWeb: www.miconsulting-academy.com`,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function utf8ToBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function encodeMimeHeader(value: string): string {
  return /^[\x20-\x7E]*$/.test(value) ? value : `=?UTF-8?B?${utf8ToBase64(value)}?=`;
}

export function buildExecutiveEmailHtml(body: string): string {
  const normalized = body.replace(/\r\n/g, "\n").trim();
  const sigMarker = /\n\s*Kind regards,?\s*\n/i;
  const splitIndex = normalized.search(sigMarker);
  const mainText = splitIndex >= 0 ? normalized.slice(0, splitIndex).trim() : normalized;
  const paragraphs = mainText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #1e293b;">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`,
    )
    .join("\n        ");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 24px 12px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; background-color: #f1f5f9;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 8px; border: 1px solid #e2e8f0; overflow: hidden;">
    <tr>
      <td style="background-color: #0D4A79; padding: 18px 32px;">
        <p style="margin: 0; font-size: 16px; font-weight: 700; color: #ffffff; letter-spacing: 0.2px;">MI Consulting Academy</p>
        <p style="margin: 2px 0 0 0; font-size: 12px; color: #dbeafe;">Project Controls, PMO and Project Management Training</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 28px 32px 24px 32px;">
        ${paragraphs}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top: 1px solid #e2e8f0; padding-top: 18px; margin-top: 20px;">
          <tr>
            <td>
              <p style="margin: 0 0 2px 0; font-size: 14px; font-weight: 700; color: #0f172a;">Corporate Client Services</p>
              <p style="margin: 0 0 12px 0; font-size: 12px; font-weight: 700; color: #0D4A79; text-transform: uppercase; letter-spacing: 0.5px;">MI Consulting Academy</p>
              <table role="presentation" cellpadding="0" cellspacing="0" style="font-size: 13px; color: #475569; line-height: 1.7;">
                <tr>
                  <td style="padding-right: 12px; color: #64748b; font-weight: 600;">Tel:</td>
                  <td><a href="tel:+447498536751" style="color: #0D4A79; text-decoration: none; font-weight: 500;">+44 07498 536751</a></td>
                </tr>
                <tr>
                  <td style="padding-right: 12px; color: #64748b; font-weight: 600;">Email:</td>
                  <td><a href="mailto:info@mi-consulting.co.uk" style="color: #0D4A79; text-decoration: none; font-weight: 500;">info@mi-consulting.co.uk</a></td>
                </tr>
                <tr>
                  <td style="padding-right: 12px; color: #64748b; font-weight: 600;">Web:</td>
                  <td><a href="https://www.miconsulting-academy.com" target="_blank" rel="noopener noreferrer" style="color: #0D4A79; text-decoration: none; font-weight: 500;">www.miconsulting-academy.com</a></td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="background-color: #f8fafc; border-top: 1px solid #f1f5f9; padding: 10px 32px; font-size: 11px; color: #64748b; text-align: center;">
        Professional Project Controls &amp; PMO Training Academy &bull; London, UK
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildRawMimeEmail(params: { to: string; subject: string; text: string; html: string }): string {
  const to = params.to.trim();
  const subject = params.subject.trim();
  if (/[\r\n]/.test(to) || /[\r\n]/.test(subject)) {
    throw new Error("Invalid header characters in recipient or subject.");
  }
  const boundary = `mi_${crypto.randomUUID().replace(/-/g, "")}`;
  const message = [
    `To: ${to}`,
    `Subject: ${encodeMimeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    params.text.trim(),
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "",
    params.html,
    "",
    `--${boundary}--`,
  ].join("\r\n");
  return utf8ToBase64(message).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function emailClipboardText(email: string, subject: string, body: string): string {
  return `To: ${email.trim()}\nSubject: ${subject.trim()}\n\n${body.trim()}`;
}

export function canExportEmail(email: string, subject: string, body: string, approved: boolean): boolean {
  return approved && emailLink(email, subject, body) !== null && Boolean(subject.trim() && body.trim());
}

export async function copyEmailText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // Older browsers and embedded previews may block the Clipboard API.
    const previousFocus = document.activeElement;
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-9999px";
    document.body.appendChild(field);
    try {
      field.select();
      if (!document.execCommand("copy")) throw new Error("Clipboard access is unavailable.");
    } finally {
      field.remove();
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    }
  }
}

export function emailLink(email: string, subject: string, body: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return null;
  return `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function followUpState(at: string | null, status: string, now = new Date()): "overdue" | "upcoming" | null {
  if (!at || status === "Converted" || status === "Not Suitable") return null;
  const timestamp = new Date(at).getTime();
  if (!Number.isFinite(timestamp)) return null;
  return timestamp < now.getTime() ? "overdue" : "upcoming";
}

export function localDateTime(at: string | null): string {
  if (!at) return "";
  const date = new Date(at);
  if (!Number.isFinite(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

/** Every outreach email goes to this sales manager inbox for review before a prospect is contacted. */
export const SALES_MANAGER_EMAIL = "info@mi-consulting.co.uk";
export const APP_PIPELINE_URL = "https://miconsultingacademy.lovable.app/pipeline";

export type OutreachMode = "manual" | "automatic";

export function parseOutreachMode(value: unknown): OutreachMode {
  return value === "automatic" ? "automatic" : "manual";
}

export interface OutreachLead {
  company_name: string;
  country: string;
  industry: string;
  suggested_programme: string | null;
  contact_name: string | null;
  contact_job_title: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  email_subject: string | null;
  email_body: string | null;
  is_demo: boolean;
  review_sent_at: string | null;
  approved_for_followup: boolean;
}

/** Why an email may not go to the prospect yet, or null when it may. The sales manager always reviews first. */
export function prospectSendBlocker(lead: Pick<OutreachLead, "review_sent_at" | "approved_for_followup" | "contact_email" | "email_subject" | "email_body">): string | null {
  if (!lead.review_sent_at) return "Send this email to the sales manager for review first.";
  if (!lead.approved_for_followup) return "The sales manager must approve this lead before the email goes to the prospect.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((lead.contact_email ?? "").trim())) return "Add a valid contact email address first.";
  if (!(lead.email_subject ?? "").trim() || !(lead.email_body ?? "").trim()) return "Add the email subject and message first.";
  return null;
}

/** New leads are sent for review on their own only in automatic mode, once, and never for demo records. */
export function shouldAutoSendForReview(mode: OutreachMode, lead: Pick<OutreachLead, "is_demo" | "review_sent_at">): boolean {
  return mode === "automatic" && !lead.is_demo && !lead.review_sent_at;
}

/** The email the sales manager receives: the lead's details and the exact message proposed for the prospect. */
export function buildReviewEmail(lead: OutreachLead, trigger: OutreachMode): { subject: string; text: string; html: string } {
  const subjectLine = (lead.email_subject ?? "").trim();
  const message = (lead.email_body ?? "").replace(/\r\n/g, "\n").trim();
  const missing = "Not added yet";
  const details: [string, string][] = [
    ["Organisation", `${lead.company_name}${lead.is_demo ? " (DEMO DATA)" : ""}`],
    ["Country", lead.country],
    ["Sector", lead.industry],
    ["Suggested course", lead.suggested_programme?.trim() || "Not selected"],
    ["Contact", [lead.contact_name?.trim(), lead.contact_job_title?.trim()].filter(Boolean).join(", ") || missing],
    ["Contact email", lead.contact_email?.trim() || missing],
    ["Telephone", lead.contact_phone?.trim() || missing],
  ];
  const subject = `For review: outreach email to ${lead.company_name}${lead.is_demo ? " (DEMO DATA)" : ""}`;
  const how = trigger === "automatic" ? "prepared automatically when this lead was saved" : "sent for review by a member of the sales team";
  const text = [
    "MI Consulting Academy — Outreach email for your review",
    "",
    `This outreach email was ${how}. Nothing has been sent to the prospect.`,
    "",
    ...details.map(([label, value]) => `${label}: ${value}`),
    "",
    "PROPOSED EMAIL TO THE PROSPECT",
    `Subject: ${subjectLine}`,
    "",
    message,
    "",
    "NEXT STEPS",
    "1. Check the contact details and the wording above.",
    `2. Open the lead in the pipeline: ${APP_PIPELINE_URL}`,
    "3. Edit if needed, select Approve, then Send to prospect.",
  ].join("\n");

  const rows = details
    .map(([label, value]) => `<tr><td style="padding: 4px 16px 4px 0; font-size: 13px; color: #64748b; font-weight: 600; vertical-align: top; white-space: nowrap;">${label}</td><td style="padding: 4px 0; font-size: 13px; color: #1e293b; line-height: 1.5;">${escapeHtml(value)}</td></tr>`)
    .join("");
  const paragraphs = message
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="margin: 0 0 12px 0; font-size: 14px; line-height: 1.6; color: #1e293b;">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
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
        <p style="margin: 0; font-size: 20px; font-weight: 700; color: #ffffff; line-height: 1.3;">Outreach email for your review</p>
        <p style="margin: 6px 0 0 0; font-size: 13px; color: #dbeafe;">${escapeHtml(lead.company_name)} &bull; nothing has been sent to the prospect</p>
      </td>
    </tr>
    <tr>
      <td style="padding: 22px 32px 6px 32px;">
        <p style="margin: 0 0 14px 0; font-size: 15px; line-height: 1.6; color: #1e293b;">This outreach email was ${how}. Please check the details and wording below before it goes to the prospect.</p>
        <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; color: #0D4A79; text-transform: uppercase; letter-spacing: 0.6px;">Lead details</p>
        <table role="presentation" cellpadding="0" cellspacing="0">${rows}</table>
      </td>
    </tr>
    <tr>
      <td style="padding: 16px 32px 6px 32px;">
        <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: 700; color: #0D4A79; text-transform: uppercase; letter-spacing: 0.6px;">Proposed email to the prospect</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border: 1px solid #e2e8f0; border-left: 4px solid #0D4A79; border-radius: 6px; background-color: #f8fafc;">
          <tr>
            <td style="padding: 16px 18px 6px 18px;">
              <p style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0f172a; line-height: 1.4;">Subject: ${escapeHtml(subjectLine)}</p>
              ${paragraphs}
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding: 16px 32px 24px 32px;">
        <p style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; color: #0D4A79; text-transform: uppercase; letter-spacing: 0.6px;">Next steps</p>
        <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.7; color: #1e293b;">1. Check the contact details and wording.<br>2. Open the lead in the pipeline and edit if needed.<br>3. Select <strong>Approve</strong>, then <strong>Send to prospect</strong>.</p>
        <a href="${APP_PIPELINE_URL}" style="display: inline-block; background-color: #0D4A79; color: #ffffff; font-size: 14px; font-weight: 600; text-decoration: none; padding: 11px 22px; border-radius: 6px;">Open the lead pipeline</a>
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
