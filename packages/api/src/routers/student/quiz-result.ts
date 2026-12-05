
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";

import { getStudentProfileId } from "../../student/quiz";

import {
  getStudentQuizResults,
  getStudentQuizResultById,
  getStudentQuizAttempts,
} from "../../student/quiz-result";

import {
  quizResultDetailInputSchema,
  quizAttemptsInputSchema,
} from "./quiz-result.schema";

export const studentQuizResultRouter = {
  // Get all quiz results for the logged-in student
  list: protectedProcedure.handler(async ({ context }) => {
    const studentId = await getStudentProfileId({
      db: context.db,
      userId: context.session.user.id,
    });

    return getStudentQuizResults({
      db: context.db,
      studentId,
    });
  }),

  // Get one quiz result by result ID
  getById: protectedProcedure
    .input(quizResultDetailInputSchema)
    .handler(async ({ context, input }) => {
      const studentId = await getStudentProfileId({
        db: context.db,
        userId: context.session.user.id,
      });

      const result = await getStudentQuizResultById({
        db: context.db,
        studentId,
        resultId: input.resultId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Quiz result not found",
        });
      }

      return result;
    }),

  // Get all attempts for a specific quiz
  getAttempts: protectedProcedure
    .input(quizAttemptsInputSchema)
    .handler(async ({ context, input }) => {
      const studentId = await getStudentProfileId({
        db: context.db,
        userId: context.session.user.id,
      });

      return getStudentQuizAttempts({
        db: context.db,
        studentId,
        quizId: input.quizId,
      });
    }),
};
