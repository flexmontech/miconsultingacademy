export function buildEmailDraft(lead: { company_name: string; suggested_programme: string | null; contact_name?: string | null }) {
  const course = lead.suggested_programme || "project management training";
  return {
    subject: `${course} — training enquiry for ${lead.company_name}`,
    body: `Dear ${lead.contact_name?.trim() || "team"},\n\nI’m writing from MI Consulting Academy to ask whether ${lead.company_name} is considering ${course} for its team.\n\nWould you be open to a brief introductory call to discuss your training needs, suitable course options and delivery dates? We can share programme details and discuss a quotation for your team.\n\nKind regards,\n\nCorporate Client Services\nMI Consulting Academy\nTel: +44 07498 536751\nEmail: info@mi-consulting.co.uk\nWeb: www.miconsulting-academy.com`,
  };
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