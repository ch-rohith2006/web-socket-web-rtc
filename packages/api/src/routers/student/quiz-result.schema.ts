
import { z } from "zod";

export const quizResultDetailInputSchema = z.object({
  resultId: z.string().min(1, "Result ID is required"),
});

export const quizAttemptsInputSchema = z.object({
  quizId: z.string().min(1, "Quiz ID is required"),
});

export type QuizResultDetailInput = z.infer<
  typeof quizResultDetailInputSchema
>;

export type QuizAttemptsInput = z.infer<
  typeof quizAttemptsInputSchema
>;

export type QuizResultItem = {
  id: string;
  quizId: string;
  quizTitle: string;
  attemptNumber: number;
  obtainedMarks: number;
  totalMarks: number;
  percentage: number;
  isPassed: boolean;
  startedAt: string;
  submittedAt: string | null;
  createdAt: string;
};

export type QuizAttemptsResponse = QuizResultItem[];
