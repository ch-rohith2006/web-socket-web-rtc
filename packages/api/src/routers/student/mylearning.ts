import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";
import { myLearningInputSchema } from "./mylearning.schema";
import { getMyLearning } from "../../students/mylearning";

export const myLearningRoute = protectedProcedure
  .input(myLearningInputSchema)
  .handler(async ({ context, input }) => {
    return getMyLearning({
      db: context.db,
      userId: context.session.user.id,
      input,
    });
  });
