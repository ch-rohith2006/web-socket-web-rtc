
import { z } from "zod";

// Quiz status displayed in the teacher dashboard.
export const teacherQuizStatusSchema = z.enum([
  "published",
  "draft",
  "completed",
]);

// Search, status filter and pagination.
export const teacherQuizzesInputSchema = z.object({
  search: z.string().trim().max(100).optional(),

  status: z.enum([
    "all",
    "published",
    "draft",
    "completed",
  ]).default("all"),

  page: z.number().int().positive().default(1),

  limit: z.number().int().positive().max(50).default(10),
});

// Create quiz.
export const teacherQuizCreateInputSchema = z.object({
  courseId: z.string().min(1, "Course is required"),

  title: z.string().trim().min(1).max(200),

  description: z.string().nullable().optional(),

  totalMarks: z.number().int().nonnegative().default(0),

  passingMarks: z.number().int().nonnegative().default(0),

  durationMinutes: z.number().int().positive().nullable().optional(),

  isPublished: z.boolean().default(false),
}).refine(
  (data) => data.passingMarks <= data.totalMarks,
  {
    message: "Passing marks cannot exceed total marks.",
    path: ["passingMarks"],
  },
);

// Update quiz.
export const teacherQuizUpdateInputSchema = z.object({
  quizId: z.string().min(1),

  courseId: z.string().min(1).optional(),

  title: z.string().trim().min(1).max(200).optional(),

  description: z.string().nullable().optional(),

  totalMarks: z.number().int().nonnegative().optional(),

  passingMarks: z.number().int().nonnegative().optional(),

  durationMinutes: z.number().int().positive().nullable().optional(),

  isPublished: z.boolean().optional(),
}).refine(
  (data) =>
    Object.entries(data).some(
      ([key, value]) =>
        key !== "quizId" && value !== undefined,
    ),
  {
    message: "Provide at least one field to update.",
  },
);

// Get quiz by ID.
export const teacherQuizDetailInputSchema = z.object({
  quizId: z.string().min(1, "Quiz ID is required"),
});

// Delete quiz.
export const teacherQuizDeleteInputSchema = z.object({
  quizId: z.string().min(1, "Quiz ID is required"),
});

// Quiz list card.
export const teacherQuizSchema = z.object({
  id: z.string(),

  courseId: z.string(),

  courseTitle: z.string(),

  title: z.string(),

  description: z.string().nullable(),

  totalMarks: z.number(),

  passingMarks: z.number(),

  durationMinutes: z.number().nullable(),

  isPublished: z.boolean(),

  status: teacherQuizStatusSchema,

  createdAt: z.date(),

  updatedAt: z.date(),

  questionCount: z.number().int().nonnegative(),

  studentAttempts: z.number().int().nonnegative(),

  totalStudents: z.number().int().nonnegative(),

  averageScore: z.number().min(0).max(100).nullable(),

  completionRate: z.number().min(0).max(100),
});

// Overview cards.
export const teacherQuizzesOverviewSchema = z.object({
  totalQuizzes: z.number().int().nonnegative(),

  publishedQuizzes: z.number().int().nonnegative(),

  totalAttempts: z.number().int().nonnegative(),

  averageScore: z.number().min(0).max(100).nullable(),
});

// Complete quiz page response.
export const teacherQuizzesResponseSchema = z.object({
  overview: teacherQuizzesOverviewSchema,

  quizzes: z.array(teacherQuizSchema),

  pagination: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalQuizzes: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

// Question information for teacher quiz details.
export const teacherQuizQuestionSchema = z.object({
  id: z.string(),

  questionType: z.enum([
    "multiple_choice",
    "true_false",
    "short_answer",
  ]),

  marks: z.number(),

  position: z.number(),

  options: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      isCorrect: z.boolean(),
      position: z.number(),
    }),
  ),
});

// Complete quiz detail response.
export const teacherQuizDetailSchema =
  teacherQuizSchema.extend({
    questions: z.array(teacherQuizQuestionSchema),
  });

// Delete response.
export const teacherQuizDeleteResponseSchema = z.object({
  success: z.literal(true),
  quizId: z.string(),
});

// TypeScript types.
export type TeacherQuizzesInput = z.infer<
  typeof teacherQuizzesInputSchema
>;

export type TeacherQuizCreateInput = z.infer<
  typeof teacherQuizCreateInputSchema
>;

export type TeacherQuizUpdateInput = z.infer<
  typeof teacherQuizUpdateInputSchema
>;

export type TeacherQuiz = z.infer<
  typeof teacherQuizSchema
>;

export type TeacherQuizzesResponse = z.infer<
  typeof teacherQuizzesResponseSchema
>;
