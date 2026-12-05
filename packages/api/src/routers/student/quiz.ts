
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";

import {
  getStudentProfileId,
  getStudentQuizzes,
  getStudentQuizById,
} from "../../student/quiz";

import {
  quizListInputSchema,
  quizDetailInputSchema,
} from "./quiz.schema";

export const studentQuizRouter = {
  // Get all quizzes for the logged-in student
  list: protectedProcedure
    .input(quizListInputSchema)
    .handler(async ({ context, input }) => {
      const studentId = await getStudentProfileId({
        db: context.db,
        userId: context.session.user.id,
      });

      return getStudentQuizzes({
        db: context.db,
        studentId,
        input,
      });
    }),

  // Get one quiz with its questions and options
  getById: protectedProcedure
    .input(quizDetailInputSchema)
    .handler(async ({ context, input }) => {
      const studentId = await getStudentProfileId({
        db: context.db,
        userId: context.session.user.id,
      });

      const result = await getStudentQuizById({
        db: context.db,
        studentId,
        quizId: input.quizId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Quiz not found",
        });
      }

      return result;
    }),
};
