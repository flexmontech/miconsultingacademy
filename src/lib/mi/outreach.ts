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
      <td style="background-color: #0D4A79; height: 4px; font-size: 0; line-height: 0;">&nbsp;</td>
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