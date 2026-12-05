
import { z } from "zod";

// Search, filters and pagination
export const teacherCoursesInputSchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.enum(["all", "published", "draft"]).default("all"),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(50).default(9),
});

// Create course
export const teacherCourseCreateInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(1).max(160).optional(),
  description: z.string().nullable().optional(),
  thumbnail: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  level: z.string().nullable().optional(),
  price: z.number().int().nonnegative().default(0),
  isPublished: z.boolean().default(false),
});

// Update course
export const teacherCourseUpdateInputSchema = z.object({
  courseId: z.string().min(1),

  title: z.string().trim().min(1).max(200).optional(),
  slug: z.string().trim().min(1).max(160).optional(),
  description: z.string().nullable().optional(),
  thumbnail: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  level: z.string().nullable().optional(),
  price: z.number().int().nonnegative().optional(),
  isPublished: z.boolean().optional(),
}).refine(
  (data) =>
    Object.entries(data).some(
      ([key, value]) => key !== "courseId" && value !== undefined,
    ),
  {
    message: "Provide at least one field to update.",
  },
);

// Get course by ID
export const teacherCourseDetailInputSchema = z.object({
  courseId: z.string().min(1, "Course ID is required"),
});

// Delete course
export const teacherCourseDeleteInputSchema = z.object({
  courseId: z.string().min(1, "Course ID is required"),
});

// Course response
export const teacherCourseSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  thumbnail: z.string().nullable(),
  category: z.string().nullable(),
  level: z.string().nullable(),
  price: z.number(),
  isPublished: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),

  studentCount: z.number().int().nonnegative(),
  lessonCount: z.number().int().nonnegative().nullable(),
  durationWeeks: z.number().int().positive().nullable(),
  progressPercentage: z.number().int().min(0).max(100),
});

// Courses page overview
export const teacherCoursesOverviewSchema = z.object({
  totalCourses: z.number().int().nonnegative(),
  totalStudents: z.number().int().nonnegative(),
  publishedCourses: z.number().int().nonnegative(),
});

// Complete courses page response
export const teacherCoursesResponseSchema = z.object({
  overview: teacherCoursesOverviewSchema,
  courses: z.array(teacherCourseSchema),

  pagination: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalCourses: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

// Delete response
export const teacherCourseDeleteResponseSchema = z.object({
  success: z.literal(true),
  courseId: z.string(),
});

// TypeScript types
export type TeacherCoursesInput = z.infer<
  typeof teacherCoursesInputSchema
>;

export type TeacherCourseCreateInput = z.infer<
  typeof teacherCourseCreateInputSchema
>;

export type TeacherCourseUpdateInput = z.infer<
  typeof teacherCourseUpdateInputSchema
>;

export type TeacherCourse = z.infer<
  typeof teacherCourseSchema
>;

export type TeacherCoursesResponse = z.infer<
  typeof teacherCoursesResponseSchema
>;
