
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../../index";

import {
  QuizMarksValidationError,
  getTeacherQuizzes,
  getTeacherQuizById,
  createTeacherQuiz,
  updateTeacherQuiz,
  deleteTeacherQuiz,
} from "../../teacher/quiz";

import {
  teacherQuizzesInputSchema,
  teacherQuizCreateInputSchema,
  teacherQuizUpdateInputSchema,
  teacherQuizDetailInputSchema,
  teacherQuizDeleteInputSchema,
  teacherQuizzesResponseSchema,
  teacherQuizDetailSchema,
  teacherQuizSchema,
  teacherQuizDeleteResponseSchema,
} from "./quiz.schema";

export const teacherQuizRouter = {
  // READ: List quizzes with search, status filters and pagination.
  list: protectedProcedure
    .input(teacherQuizzesInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherQuizzes({
        db: context.db,
        teacherId: context.session.user.id,
        input,
      });

      return teacherQuizzesResponseSchema.parse(result);
    }),

  // READ: Get one quiz with questions and options.
  getById: protectedProcedure
    .input(teacherQuizDetailInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherQuizById({
        db: context.db,
        teacherId: context.session.user.id,
        quizId: input.quizId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Quiz not found.",
        });
      }

      return teacherQuizDetailSchema.parse(result);
    }),

  // CREATE: Create a quiz.
  create: protectedProcedure
    .input(teacherQuizCreateInputSchema)
    .handler(async ({ context, input }) => {
      const result = await createTeacherQuiz({
        db: context.db,
        teacherId: context.session.user.id,
        input,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Course not found or you do not own this course.",
        });
      }

      return teacherQuizDetailSchema.parse(result);
    }),

  // UPDATE: Update a quiz.
  update: protectedProcedure
    .input(teacherQuizUpdateInputSchema)
    .handler(async ({ context, input }) => {
      try {
        const result = await updateTeacherQuiz({
          db: context.db,
          teacherId: context.session.user.id,
          input,
        });

        if (!result) {
          throw new ORPCError("NOT_FOUND", {
            message: "Quiz or selected course not found.",
          });
        }

        return teacherQuizDetailSchema.parse(result);
      } catch (error) {
        if (error instanceof ORPCError) {
          throw error;
        }

        if (error instanceof QuizMarksValidationError) {
          throw new ORPCError("BAD_REQUEST", {
            message: error.message,
          });
        }

        throw error;
      }
    }),

  // DELETE: Delete a quiz.
  delete: protectedProcedure
    .input(teacherQuizDeleteInputSchema)
    .output(teacherQuizDeleteResponseSchema)
    .handler(async ({ context, input }) => {
      const deleted = await deleteTeacherQuiz({
        db: context.db,
        teacherId: context.session.user.id,
        quizId: input.quizId,
      });

      if (!deleted) {
        throw new ORPCError("NOT_FOUND", {
          message: "Quiz not found.",
        });
      }

      return {
        success: true as const,
        quizId: deleted.id,
      };
    }),
};
