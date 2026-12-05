
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";

import { getTeacherDashboard } from "../../teacher/dashboard";
import { teacherDashboardResponseSchema } from "./dashboard.schema";

export const teacherDashboardRouter = {
  get: protectedProcedure.handler(async ({ context }) => {
    try {
      const dashboard = await getTeacherDashboard({
        db: context.db,
        teacherId: context.session.user.id,
        timeZone: "Asia/Kolkata",
      });

      return teacherDashboardResponseSchema.parse(dashboard);
    } catch (error) {
      if (error instanceof ORPCError) {
        throw error;
      }

      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: "Failed to load teacher dashboard.",
      });
    }
  }),
};
