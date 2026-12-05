
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../../index";

import {
  CourseSlugConflictError,
  getTeacherCourses,
  getTeacherCourseById,
  createTeacherCourse,
  updateTeacherCourse,
  deleteTeacherCourse,
} from "../../teacher/courses";

import {
  teacherCoursesInputSchema,
  teacherCourseCreateInputSchema,
  teacherCourseUpdateInputSchema,
  teacherCourseDetailInputSchema,
  teacherCourseDeleteInputSchema,
  teacherCoursesResponseSchema,
  teacherCourseSchema,
  teacherCourseDeleteResponseSchema,
} from "./courses.schema";

// Convert duplicate slug errors into API errors.
function handleCourseMutationError(error: unknown): never {
  if (error instanceof ORPCError) {
    throw error;
  }

  if (error instanceof CourseSlugConflictError) {
    throw new ORPCError("CONFLICT", {
      message: "A course with this slug already exists.",
    });
  }

  // PostgreSQL unique constraint violation.
  let current: unknown = error;

  while (current && typeof current === "object") {
    const item = current as {
      code?: unknown;
      cause?: unknown;
    };

    if (item.code === "23505") {
      throw new ORPCError("CONFLICT", {
        message: "A course with this slug already exists.",
      });
    }

    current = item.cause;
  }

  throw error;
}

export const teacherCoursesRouter = {
  // READ: List courses
  list: protectedProcedure
    .input(teacherCoursesInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherCourses({
        db: context.db,
        teacherId: context.session.user.id,
        input,
      });

      return teacherCoursesResponseSchema.parse(result);
    }),

  // READ: Get one course
  getById: protectedProcedure
    .input(teacherCourseDetailInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherCourseById({
        db: context.db,
        teacherId: context.session.user.id,
        courseId: input.courseId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Course not found.",
        });
      }

      return teacherCourseSchema.parse(result);
    }),

  // CREATE: Create course
  create: protectedProcedure
    .input(teacherCourseCreateInputSchema)
    .handler(async ({ context, input }) => {
      try {
        const result = await createTeacherCourse({
          db: context.db,
          teacherId: context.session.user.id,
          input,
        });

        return teacherCourseSchema.parse(result);
      } catch (error) {
        handleCourseMutationError(error);
      }
    }),

  // UPDATE: Update course
  update: protectedProcedure
    .input(teacherCourseUpdateInputSchema)
    .handler(async ({ context, input }) => {
      try {
        const result = await updateTeacherCourse({
          db: context.db,
          teacherId: context.session.user.id,
          input,
        });

        if (!result) {
          throw new ORPCError("NOT_FOUND", {
            message: "Course not found.",
          });
        }

        return teacherCourseSchema.parse(result);
      } catch (error) {
        handleCourseMutationError(error);
      }
    }),

  // DELETE: Delete course
  delete: protectedProcedure
    .input(teacherCourseDeleteInputSchema)
    .output(teacherCourseDeleteResponseSchema)
    .handler(async ({ context, input }) => {
      const deleted = await deleteTeacherCourse({
        db: context.db,
        teacherId: context.session.user.id,
        courseId: input.courseId,
      });

      if (!deleted) {
        throw new ORPCError("NOT_FOUND", {
          message: "Course not found.",
        });
      }

      return {
        success: true as const,
        courseId: deleted.id,
      };
    }),
};
