import { describe, expect, it } from "vitest";
import {
  MI_CHAT_MESSAGE_LIMIT,
  MI_CHAT_USER_CHARACTER_LIMIT,
  MiChatRequestSchema,
} from "@/lib/mi/chat";

const validRequest = {
  pagePath: "/dashboard",
  messages: [
    { role: "user" as const, content: "How do I save a prospect?" },
    { role: "assistant" as const, content: "Open the discovery result and select Save to Pipeline." },
    { role: "user" as const, content: "Where can I see it?" },
  ],
};

describe("MI Academy chat request safety", () => {
  it("accepts the complete conversation history for a valid page", () => {
    const parsed = MiChatRequestSchema.parse(validRequest);
    expect(parsed.messages).toHaveLength(3);
    expect(parsed.messages[2]?.content).toBe("Where can I see it?");
  });

  it("rejects a user message above the 1,200 character limit", () => {
    const request = {
      ...validRequest,
      messages: [{ role: "user", content: "a".repeat(MI_CHAT_USER_CHARACTER_LIMIT + 1) }],
    };
    expect(MiChatRequestSchema.safeParse(request).success).toBe(false);
  });

  it("rejects conversations above the 40 message request limit", () => {
    const request = {
      ...validRequest,
      messages: Array.from({ length: MI_CHAT_MESSAGE_LIMIT + 1 }, () => ({ role: "user", content: "Question" })),
    };
    expect(MiChatRequestSchema.safeParse(request).success).toBe(false);
  });

  it("rejects an invalid page path", () => {
    const request = { ...validRequest, pagePath: "https://external.example" };
    expect(MiChatRequestSchema.safeParse(request).success).toBe(false);
  });
});
