import { createServerFn } from "@tanstack/react-start";
import { generateResponse, GatewayError } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { TRAINING_PROGRAMMES, type QualificationSummary } from "./constants";

const AssessInput = z.object({
  companyName: z.string().min(1).max(160),
  country: z.string().min(1).max(60),
  website: z.string().max(300).optional().default("Not available"),
  industry: z.string().min(1).max(160),
  publicEvidence: z.string().max(3000).optional().default(""),
  sourceUrl: z.string().max(500).optional().default(""),
  isDemo: z.boolean().optional().default(false),
});

const ASSESSMENT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "companyOverview",
    "verifiedPublicEvidence",
    "potentialOpportunity",
    "priority",
    "priorityReason",
    "suggestedProgramme",
    "salesConversationAngle",
    "evidenceGapsAndUncertainties",
    "recommendedNextAction",
  ],
  properties: {
    companyOverview: { type: "string", description: "Brief objective overview based only on provided context." },
    verifiedPublicEvidence: {
      type: "array",
      items: { type: "string" },
      description: "2-4 factual bullets strictly referencing the provided public evidence without inventing facts.",
    },
    potentialOpportunity: { type: "string", description: "Potential corporate training opportunity for MI Consulting Academy." },
    priority: { type: "string", enum: ["High", "Medium", "Low"] },
    priorityReason: { type: "string", description: "Why this priority recommendation was assigned." },
    suggestedProgramme: { type: "string", enum: [...TRAINING_PROGRAMMES] },
    salesConversationAngle: { type: "string", description: "Consultative B2B conversation starter for MI human sales staff." },
    evidenceGapsAndUncertainties: {
      type: "array",
      items: { type: "string" },
      description: "2-4 specific items that require human verification before outreach.",
    },
    recommendedNextAction: { type: "string", description: "Practical next step for an MI sales team member." },
  },
} as const;

export const assessProspect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => AssessInput.parse(input))
  .handler(async ({ data }): Promise<{ assessment: QualificationSummary | null; error?: string }> => {
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "You are the internal AI Sales Agent for MI Consulting Academy (https://www.miconsulting-academy.com), a corporate training provider specialising in Primavera P6 (Fundamentals, Advanced, Planning and Scheduling), PMO Training and Development, Project Management, Business Analysis, and Agile and Scrum.\n\n" +
          "STRICT RULES:\n" +
          "1. Clearly distinguish verified public evidence from AI-generated conclusions.\n" +
          "2. NEVER fabricate job vacancies, contact names, emails, training budgets, or customer relationships.\n" +
          "3. NEVER claim the organisation is an existing MI customer or has confirmed a training need.\n" +
          "4. A recruitment advert or project announcement is only a potential demand signal, not proof of purchasing intent.\n" +
          "5. If the input is marked DEMO DATA, state explicitly in evidenceGapsAndUncertainties that all evidence is illustrative and requires live verification.\n" +
          "6. Priority definitions: High = strong public evidence of Primavera P6, project controls, or PMO workforce demand; Medium = relevant industry/projects with limited direct training evidence; Low = possible relevance but insufficient evidence.",
        input: [
          `Company: ${data.companyName}`,
          `Country: ${data.country}`,
          `Industry: ${data.industry}`,
          `Website: ${data.website || "Not available"}`,
          `Source URL: ${data.sourceUrl || "Not available"}`,
          `Mode: ${data.isDemo ? "DEMO DATA (illustrative sample)" : "Live public search result"}`,
          `Public evidence snippet: ${data.publicEvidence || "No detailed snippet available."}`,
        ].join("\n"),
        text: {
          format: {
            type: "json_schema",
            name: "mi_prospect_assessment",
            schema: ASSESSMENT_SCHEMA,
            strict: true,
          },
        },
      });

      let text = "";
      for (const item of res.output ?? []) {
        if (item.type === "message") {
          for (const content of item.content) {
            if (content.type === "output_text") text += content.text;
          }
        }
      }

      const parsed = JSON.parse(text) as Omit<QualificationSummary, "assessedAt">;
      return {
        assessment: {
          ...parsed,
          assessedAt: new Date().toISOString(),
        },
      };
    } catch (e) {
      console.error("assessProspect failed:", e);
      if (e instanceof GatewayError && e.httpStatus === 429) {
        return { assessment: null, error: "AI assessment rate limit reached. Please wait a moment and try again." };
      }
      if (e instanceof GatewayError && e.httpStatus === 402) {
        return { assessment: null, error: "AI service credits are currently exhausted." };
      }
      return { assessment: null, error: "Unable to complete AI assessment right now. Please try again." };
    }
  });