import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";

import { coursesInputSchema } from "./courses.schema";
import { getCourses } from "../../students/courses";

export const coursesRoute = protectedProcedure
  .input(coursesInputSchema)
  .handler(async ({ context, input }) => {
    return getCourses({
      db: context.db,
      input,
    });
  });