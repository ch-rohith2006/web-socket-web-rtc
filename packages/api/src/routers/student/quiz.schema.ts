
import { z } from "zod";

export const quizListInputSchema = z.object({
  search: z.string().trim().optional(),
  status: z
    .enum(["all", "upcoming", "in-progress", "completed", "missed"])
    .default("all"),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(50).default(10),
});

export const quizDetailInputSchema = z.object({
  quizId: z.string().min(1, "Quiz ID is required"),
});

export type QuizListInput = z.infer<typeof quizListInputSchema>;
export type QuizDetailInput = z.infer<typeof quizDetailInputSchema>;

export type QuizStatus =
  | "upcoming"
  | "in-progress"
  | "completed"
  | "missed";

export type QuizItem = {
  id: string;
  title: string;
  description: string | null;
  totalMarks: number;
  durationMinutes: number | null;
  status: QuizStatus;
  score: number | null;
  isPassed: boolean | null;
  attemptedAt: string | null;
};

export type QuizListResponse = {
  overview: {
    total: number;
    upcoming: number;
    inProgress: number;
    completed: number;
    missed: number;
    averageScore: number;
  };
  quizzes: QuizItem[];
  pagination: {
    page: number;
    limit: number;
    totalQuizzes: number;
    totalPages: number;
  };
};

export type QuizDetailResponse = {
  id: string;
  title: string;
  description: string | null;
  courseId: string;
  totalMarks: number;
  passingMarks: number;
  durationMinutes: number | null;
  questions: {
    id: string;
    questionType: "multiple_choice" | "true_false" | "short_answer";
    marks: number;
    options: {
      id: string;
      text: string;
    }[];
  }[];
};
