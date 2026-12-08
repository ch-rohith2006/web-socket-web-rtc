
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../../index";

import {
  createTeacherConversation,
  getTeacherConversations,
  getTeacherMessages,
  sendTeacherMessage,
  markTeacherMessagesAsRead,
  deleteTeacherMessage,
} from "../../teacher/messages";

import {
  createTeacherConversationSchema,
  getTeacherMessagesSchema,
  sendTeacherMessageSchema,
  markTeacherMessagesAsReadSchema,
  deleteTeacherMessageSchema,
} from "./messages.schema";

function requireTeacher(role: string | undefined) {
  if (role !== "teacher") {
    throw new ORPCError("FORBIDDEN", {
      message: "Only teachers can access this feature.",
    });
  }
}

export const teacherMessagesRouter = {
  // Create or reuse a conversation with a student.
  createConversation: protectedProcedure
    .input(createTeacherConversationSchema)
    .handler(async ({ input, context }) => {
      requireTeacher(context.session?.user.role);

      try {
        return await createTeacherConversation({
          db: context.db,
          teacherId: context.session!.user.id,
          studentId: input.studentId,
        });
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === "Student not found."
        ) {
          throw new ORPCError("NOT_FOUND", {
            message: "Student not found.",
          });
        }

        if (
          error instanceof Error &&
          error.message === "You cannot create a conversation with yourself."
        ) {
          throw new ORPCError("BAD_REQUEST", {
            message: error.message,
          });
        }

        throw error;
      }
    }),

  // Get all teacher conversations.
  getConversations: protectedProcedure.handler(
    async ({ context }) => {
      requireTeacher(context.session?.user.role);

      return getTeacherConversations({
        db: context.db,
        teacherId: context.session!.user.id,
      });
    },
  ),

  // Get messages in a conversation.
  getMessages: protectedProcedure
    .input(getTeacherMessagesSchema)
    .handler(async ({ input, context }) => {
      requireTeacher(context.session?.user.role);

      const result = await getTeacherMessages({
        db: context.db,
        teacherId: context.session!.user.id,
        conversationId: input.conversationId,
        limit: input.limit,
      });

      if (!result) {
        throw new ORPCError("FORBIDDEN", {
          message: "You are not a participant in this conversation.",
        });
      }

      return result;
    }),

  // Send a message.
  send: protectedProcedure
    .input(sendTeacherMessageSchema)
    .handler(async ({ input, context }) => {
      requireTeacher(context.session?.user.role);

      const result = await sendTeacherMessage({
        db: context.db,
        teacherId: context.session!.user.id,
        conversationId: input.conversationId,
        content: input.content,
        attachmentUrl: input.attachmentUrl,
      });

      if (!result) {
        throw new ORPCError("FORBIDDEN", {
          message: "You are not a participant in this conversation.",
        });
      }

      return result;
    }),

  // Mark incoming messages as read.
  markAsRead: protectedProcedure
    .input(markTeacherMessagesAsReadSchema)
    .handler(async ({ input, context }) => {
      requireTeacher(context.session?.user.role);

      const result = await markTeacherMessagesAsRead({
        db: context.db,
        teacherId: context.session!.user.id,
        conversationId: input.conversationId,
      });

      if (!result) {
        throw new ORPCError("FORBIDDEN", {
          message: "You are not a participant in this conversation.",
        });
      }

      return result;
    }),

  // Delete a teacher's own message.
  delete: protectedProcedure
    .input(deleteTeacherMessageSchema)
    .handler(async ({ input, context }) => {
      requireTeacher(context.session?.user.role);

      const result = await deleteTeacherMessage({
        db: context.db,
        teacherId: context.session!.user.id,
        messageId: input.messageId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Message not found or you cannot delete it.",
        });
      }

      return result;
    }),
};
