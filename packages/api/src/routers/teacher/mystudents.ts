
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../../index";

import {
  getTeacherStudents,
  getTeacherStudentById,
} from "../../teacher/mystudents";

import {
  teacherStudentsInputSchema,
  teacherStudentDetailInputSchema,
  teacherStudentsResponseSchema,
  teacherStudentDetailSchema,
} from "./mystudents.schema";

export const teacherMyStudentsRouter = {
  // Get student directory with search, filters and pagination.
  list: protectedProcedure
    .input(teacherStudentsInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherStudents({
        db: context.db,
        teacherId: context.session.user.id,
        input,
      });

      return teacherStudentsResponseSchema.parse(result);
    }),

  // Get individual student details.
  getById: protectedProcedure
    .input(teacherStudentDetailInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherStudentById({
        db: context.db,
        teacherId: context.session.user.id,
        studentId: input.studentId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Student not found in your courses.",
        });
      }

      return teacherStudentDetailSchema.parse(result);
    }),
};
