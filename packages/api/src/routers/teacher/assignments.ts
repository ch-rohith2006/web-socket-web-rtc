
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../../index";

import {
  AssignmentMarksExceededError,
  getTeacherAssignments,
  getTeacherAssignmentById,
  createTeacherAssignment,
  updateTeacherAssignment,
  deleteTeacherAssignment,
  getTeacherAssignmentSubmissions,
  gradeTeacherAssignmentSubmission,
} from "../../teacher/assignments";

import {
  teacherAssignmentsInputSchema,
  teacherAssignmentCreateInputSchema,
  teacherAssignmentUpdateInputSchema,
  teacherAssignmentDetailInputSchema,
  teacherAssignmentDeleteInputSchema,
  teacherAssignmentsResponseSchema,
  teacherAssignmentSchema,
  teacherAssignmentDeleteResponseSchema,
  teacherAssignmentSubmissionsInputSchema,
  teacherAssignmentSubmissionsResponseSchema,
  teacherGradeSubmissionInputSchema,
  teacherGradeSubmissionResponseSchema,
} from "./assignments.schema";

export const teacherAssignmentsRouter = {
  // -----------------------------------------------
  // 1. READ: Get assignments with filters and pagination
  // -----------------------------------------------

  list: protectedProcedure
    .input(teacherAssignmentsInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherAssignments({
        db: context.db,
        teacherId: context.session.user.id,
        input,
      });

      return teacherAssignmentsResponseSchema.parse(result);
    }),

  // -----------------------------------------------
  // 2. READ: Get one assignment
  // -----------------------------------------------

  getById: protectedProcedure
    .input(teacherAssignmentDetailInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherAssignmentById({
        db: context.db,
        teacherId: context.session.user.id,
        assignmentId: input.assignmentId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Assignment not found.",
        });
      }

      return teacherAssignmentSchema.parse(result);
    }),

  // -----------------------------------------------
  // 3. CREATE: Create assignment
  // -----------------------------------------------

  create: protectedProcedure
    .input(teacherAssignmentCreateInputSchema)
    .handler(async ({ context, input }) => {
      const result = await createTeacherAssignment({
        db: context.db,
        teacherId: context.session.user.id,
        input,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Course not found or you do not own this course.",
        });
      }

      return teacherAssignmentSchema.parse(result);
    }),

  // -----------------------------------------------
  // 4. UPDATE: Update assignment
  // -----------------------------------------------

  update: protectedProcedure
    .input(teacherAssignmentUpdateInputSchema)
    .handler(async ({ context, input }) => {
      const result = await updateTeacherAssignment({
        db: context.db,
        teacherId: context.session.user.id,
        input,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Assignment or selected course not found.",
        });
      }

      return teacherAssignmentSchema.parse(result);
    }),

  // -----------------------------------------------
  // 5. DELETE: Delete assignment
  // -----------------------------------------------

  delete: protectedProcedure
    .input(teacherAssignmentDeleteInputSchema)
    .output(teacherAssignmentDeleteResponseSchema)
    .handler(async ({ context, input }) => {
      const deleted = await deleteTeacherAssignment({
        db: context.db,
        teacherId: context.session.user.id,
        assignmentId: input.assignmentId,
      });

      if (!deleted) {
        throw new ORPCError("NOT_FOUND", {
          message: "Assignment not found.",
        });
      }

      return {
        success: true as const,
        assignmentId: deleted.id,
      };
    }),

  // -----------------------------------------------
  // 6. READ: Get assignment submissions
  // -----------------------------------------------

  getSubmissions: protectedProcedure
    .input(teacherAssignmentSubmissionsInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherAssignmentSubmissions({
        db: context.db,
        teacherId: context.session.user.id,
        input,
      });

      return teacherAssignmentSubmissionsResponseSchema.parse(result);
    }),

  // -----------------------------------------------
  // 7. UPDATE: Grade a submission
  // -----------------------------------------------

  gradeSubmission: protectedProcedure
    .input(teacherGradeSubmissionInputSchema)
    .handler(async ({ context, input }) => {
      try {
        const result = await gradeTeacherAssignmentSubmission({
          db: context.db,
          teacherId: context.session.user.id,
          input,
        });

        if (!result) {
          throw new ORPCError("NOT_FOUND", {
            message: "Submission not found.",
          });
        }

        return teacherGradeSubmissionResponseSchema.parse(result);
      } catch (error) {
        if (error instanceof ORPCError) {
          throw error;
        }

        if (error instanceof AssignmentMarksExceededError) {
          throw new ORPCError("BAD_REQUEST", {
            message: error.message,
          });
        }

        throw error;
      }
    }),
};
