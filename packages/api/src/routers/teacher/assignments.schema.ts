
import { z } from "zod";

// Assignment status used by the dashboard.
export const teacherAssignmentStatusSchema = z.enum([
  "active",
  "completed",
  "draft",
]);

// Search, status filter and pagination.
export const teacherAssignmentsInputSchema = z.object({
  search: z.string().trim().max(100).optional(),

  status: z.enum([
    "all",
    "active",
    "completed",
    "draft",
  ]).default("all"),

  page: z.number().int().positive().default(1),

  limit: z.number().int().positive().max(50).default(10),
});

// Create assignment.
export const teacherAssignmentCreateInputSchema = z.object({
  courseId: z.string().min(1, "Course is required"),

  title: z.string().trim().min(1).max(200),

  description: z.string().nullable().optional(),

  attachmentUrl: z.string().nullable().optional(),

  type: z.enum([
    "practical",
    "project",
    "case-study",
    "exercise",
  ]).default("practical"),

  totalMarks: z.number().int().positive().default(100),

  dueDate: z.coerce.date().nullable().optional(),

  isPublished: z.boolean().default(false),
});

// Update assignment.
export const teacherAssignmentUpdateInputSchema = z.object({
  assignmentId: z.string().min(1),

  courseId: z.string().min(1).optional(),

  title: z.string().trim().min(1).max(200).optional(),

  description: z.string().nullable().optional(),

  attachmentUrl: z.string().nullable().optional(),

  type: z.enum([
    "practical",
    "project",
    "case-study",
    "exercise",
  ]).optional(),

  totalMarks: z.number().int().positive().optional(),

  dueDate: z.coerce.date().nullable().optional(),

  isPublished: z.boolean().optional(),
}).refine(
  (data) =>
    Object.entries(data).some(
      ([key, value]) =>
        key !== "assignmentId" && value !== undefined,
    ),
  {
    message: "Provide at least one field to update.",
  },
);

// Get assignment by ID.
export const teacherAssignmentDetailInputSchema = z.object({
  assignmentId: z.string().min(1, "Assignment ID is required"),
});

// Delete assignment.
export const teacherAssignmentDeleteInputSchema = z.object({
  assignmentId: z.string().min(1, "Assignment ID is required"),
});

// Assignment card response.
export const teacherAssignmentSchema = z.object({
  id: z.string(),

  courseId: z.string(),

  courseTitle: z.string(),

  title: z.string(),

  description: z.string().nullable(),

  attachmentUrl: z.string().nullable(),

  type: z.enum([
    "practical",
    "project",
    "case-study",
    "exercise",
  ]),

  totalMarks: z.number(),

  dueDate: z.date().nullable(),

  isPublished: z.boolean(),

  status: teacherAssignmentStatusSchema,

  createdAt: z.date(),

  updatedAt: z.date(),

  studentCount: z.number().int().nonnegative(),

  submittedCount: z.number().int().nonnegative(),

  gradedCount: z.number().int().nonnegative(),

  pendingGrading: z.number().int().nonnegative(),

  submissionRate: z.number().min(0).max(100),
});

// Assignments overview cards.
export const teacherAssignmentsOverviewSchema = z.object({
  totalAssignments: z.number().int().nonnegative(),

  totalSubmissions: z.number().int().nonnegative(),

  pendingGrading: z.number().int().nonnegative(),

  gradedSubmissions: z.number().int().nonnegative(),
});

// Complete assignments page response.
export const teacherAssignmentsResponseSchema = z.object({
  overview: teacherAssignmentsOverviewSchema,

  assignments: z.array(teacherAssignmentSchema),

  pagination: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalAssignments: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

// Submission list filters.
export const teacherAssignmentSubmissionsInputSchema = z.object({
  assignmentId: z.string().optional(),

  status: z.enum([
    "all",
    "submitted",
    "graded",
    "late",
    "resubmitted",
  ]).default("all"),

  page: z.number().int().positive().default(1),

  limit: z.number().int().positive().max(50).default(10),
});

// Individual submission response.
export const teacherAssignmentSubmissionSchema = z.object({
  id: z.string(),

  assignmentId: z.string(),

  assignmentTitle: z.string(),

  studentId: z.string(),

  studentName: z.string(),

  studentEmail: z.string(),

  submissionText: z.string().nullable(),

  submissionUrl: z.string().nullable(),

  submittedAt: z.date(),

  marksObtained: z.number().nullable(),

  totalMarks: z.number(),

  feedback: z.string().nullable(),

  status: z.enum([
    "submitted",
    "graded",
    "late",
    "resubmitted",
  ]),

  gradedAt: z.date().nullable(),
});

// Submission list response.
export const teacherAssignmentSubmissionsResponseSchema = z.object({
  submissions: z.array(teacherAssignmentSubmissionSchema),

  pagination: z.object({
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalSubmissions: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
  }),
});

// Grade a submission.
export const teacherGradeSubmissionInputSchema = z.object({
  submissionId: z.string().min(1),

  marksObtained: z.number().int().nonnegative(),

  feedback: z.string().nullable().optional(),
});

// Grade operation response.
export const teacherGradeSubmissionResponseSchema = z.object({
  id: z.string(),
  marksObtained: z.number(),
  feedback: z.string().nullable(),
  status: z.literal("graded"),
  gradedAt: z.date(),
});

// Delete response.
export const teacherAssignmentDeleteResponseSchema = z.object({
  success: z.literal(true),
  assignmentId: z.string(),
});

// TypeScript types.
export type TeacherAssignmentsInput = z.infer<
  typeof teacherAssignmentsInputSchema
>;

export type TeacherAssignmentCreateInput = z.infer<
  typeof teacherAssignmentCreateInputSchema
>;

export type TeacherAssignmentUpdateInput = z.infer<
  typeof teacherAssignmentUpdateInputSchema
>;
