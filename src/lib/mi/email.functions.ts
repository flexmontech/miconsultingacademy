import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { buildExecutiveEmailHtml, buildRawMimeEmail } from "./outreach";

const GMAIL_GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";

const SendEmailInput = z.object({
  to: z.string().trim().email("Enter a valid recipient email address."),
  subject: z.string().trim().min(1, "Email subject is required.").max(300),
  body: z.string().trim().min(1, "Email message is required.").max(10000),
  approved: z.boolean(),
});

export const sendLeadEmail = createServerFn({ method: "POST" })
  .inputValidator((input) => SendEmailInput.parse(input))
  .handler(async ({ data }): Promise<{ messageId: string; threadId: string }> => {
    if (!data.approved) {
      throw new Error("Human follow-up approval is required before sending an email.");
    }

    const lovableApiKey = process.env["LOVABLE_API_KEY"];
    const googleMailApiKey = process.env["GOOGLE_MAIL_API_KEY"];
    if (!lovableApiKey || !googleMailApiKey) {
      throw new Error("Gmail sending is not configured for this workspace.");
    }

    const html = buildExecutiveEmailHtml(data.body);
    const raw = buildRawMimeEmail({
      to: data.to,
      subject: data.subject,
      text: data.body,
      html,
    });

    const response = await fetch(`${GMAIL_GATEWAY_URL}/users/me/messages/send`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${lovableApiKey}`,
        "X-Connection-Api-Key": googleMailApiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      console.error(`Gmail send failed [${response.status}]: ${errorBody}`);
      throw new Error(`Gmail delivery failed [${response.status}]: ${errorBody}`);
    }

    const result = (await response.json()) as { id?: string; threadId?: string };
    return {
      messageId: result.id ?? "sent",
      threadId: result.threadId ?? "",
    };
  });