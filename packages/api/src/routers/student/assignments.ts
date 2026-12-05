
import { protectedProcedure } from "../../index";
import { getStudentAssignments } from "../../student/assignments";
import { assignmentsInputSchema } from "./assignments.schema";

export const studentAssignmentsRouter = {
  list: protectedProcedure
    .input(assignmentsInputSchema)
    .handler(async ({ context, input }) => {
      return getStudentAssignments({
        db: context.db,
        studentId: context.session!.user.id,
        input,
      });
      
    }),
};
