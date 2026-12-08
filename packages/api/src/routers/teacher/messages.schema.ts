
import { z } from "zod";

// Create a conversation with a student.
export const createTeacherConversationSchema = z.object({
  studentId: z.string().min(1, "Student ID is required."),
});

// Get messages from a conversation.
export const getTeacherMessagesSchema = z.object({
  conversationId: z.string().min(1),
  limit: z.number().int().min(1).max(100).default(50),
});

// Send a message.
export const sendTeacherMessageSchema = z
  .object({
    conversationId: z.string().min(1),
    content: z.string().max(10000).default(""),
    attachmentUrl: z.string().url().nullable().optional(),
  })
  .refine(
    (data) =>
      data.content.trim().length > 0 || !!data.attachmentUrl,
    {
      message: "A message or attachment is required.",
    },
  );

// Mark messages as read.
export const markTeacherMessagesAsReadSchema = z.object({
  conversationId: z.string().min(1),
});

// Delete a message.
export const deleteTeacherMessageSchema = z.object({
  messageId: z.string().min(1),
});
