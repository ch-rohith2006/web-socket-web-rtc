
import { z } from "zod";

// Search, course filter, status filter and pagination
export const teacherStudentsInputSchema = z.object({
  search: z.string().trim().max(100).optional(),

  courseId: z.string().optional(),

  status: z.enum(["all", "active", "inactive"]).default("all"),

  page: z.number().int().positive().default(1),

  limit: z.number().int().positive().max(50).default(10),
});

// Student directory row
export const teacherStudentSchema = z.object({
  id: z.string(),
  userId: z.string(),
  fullName: z.string(),
  email: z.string(),
  profileImage: z.string().nullable(),

  course: z.object({
    id: z.string(),
    title: z.string(),
  }),

  progressPercentage: z.number().int().min(0).max(100),

  enrolledAt: z.date(),

  status: z.enum(["active", "inactive"]),
});

// Overview cards
export const teacherStudentsOverviewSchema = z.object({
  totalStudents: z.number().int().nonnegative(),
  activeStudents: z.number().int().nonnegative(),
  courses: z.number().int().nonnegative(),
  averageProgress: z.number().min(0).max(100),
});

// Complete student directory response
export const teacherStudentsResponseSchema = z.object({
  overview: teacherStudentsOverviewSchema,

  students: z.array(teacherStudentSchema),

  pagination: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalStudents: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

// Get individual student details
export const teacherStudentDetailInputSchema = z.object({
  studentId: z.string().min(1, "Student ID is required"),
});

// Student enrollment detail
export const teacherStudentEnrollmentSchema = z.object({
  courseId: z.string(),
  courseTitle: z.string(),
  enrolledAt: z.date(),
  status: z.enum(["active", "completed", "cancelled"]),
  progressPercentage: z.number().int().min(0).max(100),
});

// Individual student response
export const teacherStudentDetailSchema = z.object({
  id: z.string(),
  userId: z.string(),
  fullName: z.string(),
  email: z.string(),
  profileImage: z.string().nullable(),
  phone: z.string().nullable(),
  bio: z.string().nullable(),
  createdAt: z.date(),

  enrollments: z.array(teacherStudentEnrollmentSchema),
});

// TypeScript types
export type TeacherStudentsInput = z.infer<
  typeof teacherStudentsInputSchema
>;

export type TeacherStudentsResponse = z.infer<
  typeof teacherStudentsResponseSchema
>;

export type TeacherStudent = z.infer<
  typeof teacherStudentSchema
>;

export type TeacherStudentDetail = z.infer<
  typeof teacherStudentDetailSchema
>;
