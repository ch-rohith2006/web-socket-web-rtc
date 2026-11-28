
import { z } from "zod";

export const myLearningInputSchema = z.object({
  search: z.string().trim().max(100).default(""),
  status: z.enum(["all", "in-progress", "completed", "not-started"]).default("all"),
});

const learningStatusSchema = z.enum([
  "in-progress",
  "completed",
  "not-started",
]);

export const myLearningResponseSchema = z.object({
  stats: z.object({
    enrolledCourses: z.number(),
    inProgress: z.number(),
    completedCourses: z.number(),
    averageProgress: z.number(),
    certificatesEarned: z.number(),
  }),

  continueLearning: z.object({
    courseId: z.string(),
    courseTitle: z.string(),
    progress: z.number(),
  }).nullable(),

  courses: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      category: z.string().nullable(),
      thumbnail: z.string().nullable(),
      instructorName: z.string(),
      completedLessons: z.number(),
      totalLessons: z.number(),
      durationHours: z.number(),
      progress: z.number(),
      status: learningStatusSchema,
    })
  ),

  certificates: z.array(
    z.object({
      id: z.string(),
      certificateNumber: z.string(),
      courseTitle: z.string(),
      instructorName: z.string(),
      issuedAt: z.string(),
    })
  ),
});

export type MyLearningInput = z.infer<
  typeof myLearningInputSchema
>;

export type MyLearningResponse = z.infer<
  typeof myLearningResponseSchema
>;
