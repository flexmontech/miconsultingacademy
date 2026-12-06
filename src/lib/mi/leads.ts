import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  DEMO_SESSION_EMAIL,
  DEMO_SESSION_USER_ID,
  findDuplicateLead,
  normalizeDomain,
  REQUIRE_AUTH,
  type DiscoveryResult,
  type PriorityLevel,
  type QualificationSummary,
  type SalesStatus,
} from "./constants";

async function resolveActor(actionError: string): Promise<{ id: string; email: string }> {
  const { data: userRes } = await supabase.auth.getUser();
  if (userRes.user) {
    return { id: userRes.user.id, email: userRes.user.email ?? "MI Staff" };
  }
  if (!REQUIRE_AUTH) {
    return { id: DEMO_SESSION_USER_ID, email: DEMO_SESSION_EMAIL };
  }
  throw new Error(actionError);
}

export type MiLeadRow = Database["public"]["Tables"]["mi_leads"]["Row"];
export type MiActivityRow = Database["public"]["Tables"]["mi_lead_activities"]["Row"];
export type MiSettingsRow = Database["public"]["Tables"]["mi_settings"]["Row"];

export async function fetchCurrentUserRole(): Promise<"admin" | "sales_user"> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return "sales_user";
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userRes.user.id);
  if (data?.some((r) => r.role === "admin")) return "admin";
  return "sales_user";
}

export async function fetchLeads(): Promise<MiLeadRow[]> {
  const { data, error } = await supabase
    .from("mi_leads")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchLeadActivities(leadId?: string): Promise<MiActivityRow[]> {
  let query = supabase
    .from("mi_lead_activities")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(150);
  if (leadId) query = query.eq("lead_id", leadId);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}

export async function saveProspectAsLead(
  prospect: DiscoveryResult,
  initialStatus: SalesStatus = "New",
  assessment?: QualificationSummary | null,
): Promise<{ lead: MiLeadRow; duplicate: boolean }> {
  const actor = await resolveActor("Please sign in to save prospects.");

  const existing = await fetchLeads();
  const match = findDuplicateLead(existing, {
    companyName: prospect.companyName,
    website: prospect.website,
  });
  if (match) {
    return { lead: match, duplicate: true };
  }

  const { data: inserted, error } = await supabase
    .from("mi_leads")
    .insert({
      company_name: prospect.companyName,
      normalized_domain: normalizeDomain(prospect.website),
      country: prospect.country,
      website: prospect.website || "Not available",
      industry: prospect.industry,
      potential_opportunity: assessment?.potentialOpportunity ?? prospect.potentialOpportunity,
      suggested_programme: assessment?.suggestedProgramme ?? prospect.suggestedProgramme,
      ai_priority: assessment?.priority ?? prospect.aiPriority,
      discovery_date: prospect.dateSearched,
      source_published_date: prospect.sourcePublishedDate,
      source_evidence: prospect.publicEvidence,
      source_urls: prospect.sourceUrl ? [prospect.sourceUrl] : [],
      qualification_summary: (assessment ?? null) as unknown as Json,
      sales_status: initialStatus,
      assigned_owner: actor.email,
      is_demo: prospect.isDemo,
      created_by: actor.id,
    })
    .select()
    .single();

  if (error || !inserted) throw error ?? new Error("Failed to save prospect.");

  await supabase.from("mi_lead_activities").insert({
    lead_id: inserted.id,
    activity_type: "created",
    content: `Saved ${prospect.isDemo ? "(DEMO DATA) " : ""}prospect to pipeline with status "${initialStatus}".`,
    author_id: actor.id,
    author_email: actor.email,
  });

  return { lead: inserted, duplicate: false };
}

export async function updateLeadFields(
  leadId: string,
  updates: {
    sales_status?: SalesStatus;
    assigned_owner?: string;
    ai_priority?: PriorityLevel;
    suggested_programme?: string;
    contact_name?: string | null;
    contact_job_title?: string | null;
    contact_email?: string | null;
    contact_phone?: string | null;
    contact_source_url?: string | null;
    follow_up_at?: string | null;
    email_subject?: string | null;
    email_body?: string | null;
  },
  previousStatus?: string,
): Promise<MiLeadRow> {
  const actor = await resolveActor("Please sign in to update leads.");

  const { data, error } = await supabase
    .from("mi_leads")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", leadId)
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to update lead.");

  if (updates.sales_status && updates.sales_status !== previousStatus) {
    await supabase.from("mi_lead_activities").insert({
      lead_id: leadId,
      activity_type: "status_change",
      content: `Updated sales status from "${previousStatus ?? "Unknown"}" to "${updates.sales_status}".`,
      author_id: actor.id,
      author_email: actor.email,
    });
  }
  if ("contact_email" in updates || "follow_up_at" in updates || "email_body" in updates) {
    const { error: activityError } = await supabase.from("mi_lead_activities").insert({
      lead_id: leadId,
      activity_type: "note",
      content: "Contact details, follow-up reminder and email draft updated by staff. No communication sent.",
      author_id: actor.id,
      author_email: actor.email,
    });
    if (activityError) throw activityError;
  }
  return data;
}

export async function saveLeadAssessment(
  leadId: string,
  assessment: QualificationSummary,
): Promise<MiLeadRow> {
  const actor = await resolveActor("Please sign in to save assessments.");

  const { data, error } = await supabase
    .from("mi_leads")
    .update({
      qualification_summary: assessment as unknown as Json,
      ai_priority: assessment.priority,
      suggested_programme: assessment.suggestedProgramme,
      potential_opportunity: assessment.potentialOpportunity,
      updated_at: new Date().toISOString(),
    })
    .eq("id", leadId)
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to save assessment.");

  await supabase.from("mi_lead_activities").insert({
    lead_id: leadId,
    activity_type: "assessment",
    content: `AI Sales Agent assessment completed. Recommended priority: ${assessment.priority} (${assessment.suggestedProgramme}).`,
    author_id: actor.id,
    author_email: actor.email,
  });
  return data;
}

export async function approveLeadForFollowup(leadId: string): Promise<MiLeadRow> {
  const actor = await resolveActor("Please sign in to approve follow-up.");

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("mi_leads")
    .update({
      approved_for_followup: true,
      approved_by_email: actor.email,
      approved_at: now,
      updated_at: now,
    })
    .eq("id", leadId)
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to record approval.");

  await supabase.from("mi_lead_activities").insert({
    lead_id: leadId,
    activity_type: "approval",
    content: `Human approval recorded for sales follow-up by ${actor.email}. No automated communication sent.`,
    author_id: actor.id,
    author_email: actor.email,
  });
  return data;
}

export async function recordEmailSent(
  leadId: string,
  recipient: string,
  subject: string,
  messageId: string,
  currentStatus: string,
): Promise<MiLeadRow> {
  const actor = await resolveActor("Please sign in to record sent emails.");
  const now = new Date().toISOString();
  const shouldAdvance = !["Contacted", "Follow-up Required", "Converted", "Not Suitable"].includes(currentStatus);
  const nextStatus: SalesStatus = shouldAdvance ? "Contacted" : (currentStatus as SalesStatus);

  const { data, error } = await supabase
    .from("mi_leads")
    .update({ sales_status: nextStatus, updated_at: now })
    .eq("id", leadId)
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to update lead after sending email.");

  await supabase.from("mi_lead_activities").insert({
    lead_id: leadId,
    activity_type: "note",
    content: `Vetted email sent to ${recipient} ("${subject}") via connected Gmail (ID: ${messageId}).`,
    author_id: actor.id,
    author_email: actor.email,
  });

  if (shouldAdvance) {
    await supabase.from("mi_lead_activities").insert({
      lead_id: leadId,
      activity_type: "status_change",
      content: `Updated sales status from "${currentStatus}" to "Contacted" after sending email.`,
      author_id: actor.id,
      author_email: actor.email,
    });
  }
  return data;
}

export async function addLeadNote(leadId: string, note: string): Promise<MiActivityRow> {
  const trimmed = note.trim();
  if (!trimmed) throw new Error("Note cannot be empty.");
  const actor = await resolveActor("Please sign in to add notes.");

  const { data, error } = await supabase
    .from("mi_lead_activities")
    .insert({
      lead_id: leadId,
      activity_type: "note",
      content: trimmed,
      author_id: actor.id,
      author_email: actor.email,
    })
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Failed to add note.");
  return data;
}

export async function removeDemoLeads(): Promise<number> {
  const { data, error } = await supabase
    .from("mi_leads")
    .delete()
    .eq("is_demo", true)
    .select("id");
  if (error) throw error;
  return data?.length ?? 0;
}

export async function fetchSettings(): Promise<MiSettingsRow | null> {
  const { data, error } = await supabase
    .from("mi_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateSettings(ukDetails: string, usDetails: string): Promise<MiSettingsRow> {
  const { data: userRes } = await supabase.auth.getUser();
  const user = userRes.user;
  if (!user) throw new Error("Please sign in.");
  const { data, error } = await supabase
    .from("mi_settings")
    .update({
      uk_business_details: ukDetails.trim(),
      us_business_details: usDetails.trim(),
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", "default")
    .select()
    .single();
  if (error || !data) throw error ?? new Error("Only administrators can update organisation footer details.");
  return data;
}