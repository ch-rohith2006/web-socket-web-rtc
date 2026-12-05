import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";
import {getStudentCertificates,getStudentCertificateById,} from "../../student/certificates";
import {certificatesInputSchema,certificateDetailInputSchema,} from "./certificates.schema";

export const studentCertificatesRouter = {
  // Get student's certificates with search, filtering and pagination.
  list: protectedProcedure
    .input(certificatesInputSchema)
    .handler(async ({ context, input }) => {
      return getStudentCertificates({
        db: context.db,
        studentId: context.session.user.id,
        input,
      });
    }),

  // Get one certificate by ID.
  getById: protectedProcedure
    .input(certificateDetailInputSchema)
    .handler(async ({ context, input }) => {
      const result = await getStudentCertificateById({
        db: context.db,
        studentId: context.session.user.id,
        certificateId: input.certificateId,
      });
    if (!result) {
        throw new ORPCError("Certificate not found");
      }
     return result;
    }),
};
