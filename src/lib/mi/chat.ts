import { z } from "zod";

export const MI_CHAT_MESSAGE_LIMIT = 40;
export const MI_CHAT_USER_CHARACTER_LIMIT = 1200;

export const MiChatMessageSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("user"),
    content: z.string().trim().min(1).max(MI_CHAT_USER_CHARACTER_LIMIT),
  }),
  z.object({
    role: z.literal("assistant"),
    content: z.string().trim().min(1).max(12000),
  }),
]);

export const MiChatRequestSchema = z.object({
  pagePath: z.string().trim().max(120).regex(/^\/[a-zA-Z0-9/_-]*$/, "Invalid page path."),
  messages: z.array(MiChatMessageSchema).min(1).max(MI_CHAT_MESSAGE_LIMIT),
});

export type MiChatMessage = z.infer<typeof MiChatMessageSchema>;
export type MiChatRequest = z.infer<typeof MiChatRequestSchema>;
