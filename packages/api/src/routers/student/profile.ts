
import { ORPCError } from "@orpc/server";

import { protectedProcedure } from "../../index";
import { getStudentProfile } from "../../student/profile";

import { studentProfileResponseSchema } from "./profile.schema";

export const studentProfileRouter = {
  get: protectedProcedure.handler(async ({ context }) => {
    const profile = await getStudentProfile({
      db: context.db,
      user: {
        id: context.session.user.id,
        name: context.session.user.name,
        email: context.session.user.email,
        emailVerified: context.session.user.emailVerified,
      },
    });

    if (!profile) {
      throw new ORPCError("NOT_FOUND", {
        message: "Student profile not found",
      });
    }

    return studentProfileResponseSchema.parse(profile);
  }),
};
