export function buildEmailDraft(lead: { company_name: string; suggested_programme: string | null; contact_name?: string | null }) {
  const course = lead.suggested_programme || "project management training";
  return {
    subject: `${course} — training enquiry for ${lead.company_name}`,
    body: `Hello ${lead.contact_name?.trim() || "team"},\n\nI’m contacting you from MI Consulting Academy to ask whether ${lead.company_name} is considering ${course} for its team.\n\nWould you be open to a short conversation about your training needs, suitable course options and delivery dates? We can share the programme details and discuss a quotation for your team.\n\nKind regards,\nMI Consulting Academy\nwww.miconsulting-academy.com`,
  };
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