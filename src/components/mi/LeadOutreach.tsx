import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, Mail, Phone, Save, FilePenLine, Copy, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateLeadFields, addLeadNote, recordEmailSent, type MiLeadRow } from "@/lib/mi/leads";
import { sendLeadEmail } from "@/lib/mi/email.functions";
import { buildEmailDraft, localDateTime, canExportEmail, copyEmailText, emailClipboardText } from "@/lib/mi/outreach";

export function LeadOutreach({ lead, onUpdated }: { lead: MiLeadRow; onUpdated: (lead: MiLeadRow) => void }) {
  const sendEmailFn = useServerFn(sendLeadEmail);
  const [name, setName] = useState("");
  const [job, setJob] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [source, setSource] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [sending, setSending] = useState(false);
  useEffect(() => {
    setName(lead.contact_name ?? ""); setJob(lead.contact_job_title ?? "");
    setEmail(lead.contact_email ?? ""); setPhone(lead.contact_phone ?? "");
    setSource(lead.contact_source_url ?? ""); setFollowUp(localDateTime(lead.follow_up_at));
    setSubject(lead.email_subject ?? ""); setBody(lead.email_body ?? "");
  }, [lead]);

  const canExport = canExportEmail(email, subject, body, lead.approved_for_followup);
  const phoneNumber = phone.replace(/[^+\d]/g, "");

  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try {
      const updated = await updateLeadFields(lead.id, {
        contact_name: name.trim() || null, contact_job_title: job.trim() || null,
        contact_email: email.trim() || null, contact_phone: phone.trim() || null,
        contact_source_url: source.trim() || null,
        follow_up_at: followUp ? new Date(followUp).toISOString() : null,
        email_subject: subject.trim() || null, email_body: body.trim() || null,
      });
      onUpdated(updated); toast.success("Contact details, reminder and draft saved.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to save contact details."); }
    finally { setSaving(false); }
  }

  async function logContact(kind: "Email" | "Call") {
    try {
      await addLeadNote(lead.id, `${kind} completed — manually confirmed by staff.`);
      onUpdated({ ...lead }); toast.success(`${kind} logged in activity.`);
    } catch { toast.error("Unable to log contact."); }
  }

  async function copyDraft() {
    if (!canExport) return;
    setCopying(true);
    try {
      await copyEmailText(emailClipboardText(email, subject, body));
      toast.success("Recipient, subject and message copied. Nothing has been sent.");
    } catch {
      toast.error("Your browser blocked copying. Select and copy the draft fields manually.");
    } finally {
      setCopying(false);
    }
  }

  async function sendEmail() {
    if (!canExport || sending) return;
    setSending(true);
    try {
      const sent = await sendEmailFn({
        data: {
          to: email.trim(),
          subject: subject.trim(),
          body: body.trim(),
          approved: lead.approved_for_followup,
        },
      });
      const updated = await recordEmailSent(lead.id, email.trim(), subject.trim(), sent.messageId, lead.sales_status);
      onUpdated(updated);
      toast.success(`Email sent to ${email.trim()} and logged in activity.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send email.");
    } finally {
      setSending(false);
    }
  }

  return <form onSubmit={save} className="space-y-4 border-y border-border py-5">
    <h3 className="flex items-center gap-2 text-base font-semibold"><Phone className="h-4 w-4 text-accent" />Contact & Follow-up</h3>
    <p className="text-xs text-muted-foreground">Staff-entered contact details · verify against the company’s public contact page or an authorised source.</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-xs font-medium">Contact name<Input value={name} onChange={e => setName(e.target.value)} /></label>
      <label className="grid gap-1 text-xs font-medium">Job title<Input value={job} onChange={e => setJob(e.target.value)} /></label>
      <label className="grid gap-1 text-xs font-medium">Contact email<Input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label className="grid gap-1 text-xs font-medium">Telephone number<Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} /></label>
      <label className="grid gap-1 text-xs font-medium">Contact source URL<Input type="url" placeholder="https://company.com/contact" value={source} onChange={e => setSource(e.target.value)} /></label>
      <label className="grid gap-1 text-xs font-medium"><span className="flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" />Follow-up date & time (local)</span><Input type="datetime-local" value={followUp} onChange={e => setFollowUp(e.target.value)} /></label>
    </div>
    <div className="flex flex-wrap gap-2">
      {phoneNumber && <Button asChild variant="outline" size="sm"><a href={`tel:${phoneNumber}`}><Phone className="mr-1.5 h-4 w-4" />Open dialler</a></Button>}
      {followUp && <Button type="button" variant="ghost" size="sm" onClick={() => setFollowUp("")}>Clear reminder</Button>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold"><Mail className="h-4 w-4 text-accent" />Email draft</h3>
      <Button type="button" variant="outline" size="sm" onClick={() => {
        if ((subject || body) && !window.confirm("Replace the current draft?")) return;
        const draft = buildEmailDraft({ ...lead, contact_name: name }); setSubject(draft.subject); setBody(draft.body);
      }}><FilePenLine className="mr-1.5 h-4 w-4" />Prepare draft</Button>
    </div>
    <label className="grid gap-1 text-xs font-medium">Email subject<Input value={subject} onChange={e => setSubject(e.target.value)} /></label>
    <label className="grid gap-1 text-xs font-medium">Email message<Textarea rows={8} value={body} onChange={e => setBody(e.target.value)} /></label>
    <p className="text-xs text-muted-foreground">Review carefully before clicking Send Email — approved messages are formatted and sent via connected Gmail, then logged in Activity.</p>
    <div className="flex flex-wrap gap-2">
      <Button type="submit" size="sm" disabled={saving}><Save className="mr-1.5 h-4 w-4" />{saving ? "Saving…" : "Save contact & follow-up"}</Button>
      <Button type="button" size="sm" disabled={!canExport || sending} onClick={sendEmail}><Send className="mr-1.5 h-4 w-4" />{sending ? "Sending…" : "Send Email"}</Button>
      <Button type="button" variant="outline" size="sm" disabled={!canExport || copying} onClick={copyDraft}><Copy className="mr-1.5 h-4 w-4" />{copying ? "Copying…" : "Copy email & subject"}</Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => logContact("Call")}>Log call completed</Button>
    </div>
    {!lead.approved_for_followup && <p className="text-xs text-muted-foreground">Sales follow-up approval required before sending or copying an email draft.</p>}
  </form>;
}