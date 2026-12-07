
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";

import {
  getTeacherProfile,
  updateTeacherProfile,
  addTeacherEducation,
  updateTeacherEducation,
  deleteTeacherEducation,
  addTeacherExperience,
  updateTeacherExperience,
  deleteTeacherExperience,
  addTeacherCertification,
  updateTeacherCertification,
  deleteTeacherCertification,
} from "../../teacher/profile";

import {
  updateTeacherProfileSchema,
  addTeacherEducationSchema,
  updateTeacherEducationSchema,
  deleteTeacherEducationSchema,
  addTeacherExperienceSchema,
  updateTeacherExperienceSchema,
  deleteTeacherExperienceSchema,
  addTeacherCertificationSchema,
  updateTeacherCertificationSchema,
  deleteTeacherCertificationSchema,
} from "./profile.schema";

// Ensure the authenticated user has a teacher profile.
async function requireTeacherProfile(
  db: Parameters<typeof getTeacherProfile>[0]["db"],
  userId: string,
) {
  const profile = await getTeacherProfile({ db, userId });

  if (!profile || !profile.id) {
    throw new ORPCError("NOT_FOUND", {
      message: "Teacher profile not found",
    });
  }

  return {
    ...profile,
    id: profile.id,
  };
}

export const teacherProfileRouter = {
  // GET: Teacher profile.
  get: protectedProcedure.handler(async ({ context }) => {
    const profile = await getTeacherProfile({
      db: context.db,
      userId: context.session.user.id,
    });

    if (!profile || profile.role !== "teacher") {
      throw new ORPCError("FORBIDDEN", {
        message: "Teacher access required",
      });
    }

    return profile;
  }),

  // UPDATE: Teacher profile.
  update: protectedProcedure
    .input(updateTeacherProfileSchema)
    .handler(async ({ context, input }) => {
      await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const result = await updateTeacherProfile({
        db: context.db,
        userId: context.session.user.id,
        input,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Teacher profile not found",
        });
      }

      return result;
    }),

  // CREATE: Education.
  addEducation: protectedProcedure
    .input(addTeacherEducationSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const id = await addTeacherEducation({
        db: context.db,
        teacherId: profile.id,
        input,
      });

      return { id };
    }),

  // UPDATE: Education.
  updateEducation: protectedProcedure
    .input(updateTeacherEducationSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const result = await updateTeacherEducation({
        db: context.db,
        teacherId: profile.id,
        input,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Education record not found",
        });
      }

      return result;
    }),

  // DELETE: Education.
  deleteEducation: protectedProcedure
    .input(deleteTeacherEducationSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const result = await deleteTeacherEducation({
        db: context.db,
        teacherId: profile.id,
        educationId: input.educationId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Education record not found",
        });
      }

      return { success: true };
    }),

  // CREATE: Experience.
  addExperience: protectedProcedure
    .input(addTeacherExperienceSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const id = await addTeacherExperience({
        db: context.db,
        teacherId: profile.id,
        input,
      });

      return { id };
    }),

  // UPDATE: Experience.
  updateExperience: protectedProcedure
    .input(updateTeacherExperienceSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const result = await updateTeacherExperience({
        db: context.db,
        teacherId: profile.id,
        input,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Experience record not found",
        });
      }

      return result;
    }),

  // DELETE: Experience.
  deleteExperience: protectedProcedure
    .input(deleteTeacherExperienceSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const result = await deleteTeacherExperience({
        db: context.db,
        teacherId: profile.id,
        experienceId: input.experienceId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Experience record not found",
        });
      }

      return { success: true };
    }),

  // CREATE: Certification.
  addCertification: protectedProcedure
    .input(addTeacherCertificationSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const id = await addTeacherCertification({
        db: context.db,
        teacherId: profile.id,
        input,
      });

      return { id };
    }),

  // UPDATE: Certification.
  updateCertification: protectedProcedure
    .input(updateTeacherCertificationSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const result = await updateTeacherCertification({
        db: context.db,
        teacherId: profile.id,
        input,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Certification record not found",
        });
      }

      return result;
    }),

  // DELETE: Certification.
  deleteCertification: protectedProcedure
    .input(deleteTeacherCertificationSchema)
    .handler(async ({ context, input }) => {
      const profile = await requireTeacherProfile(
        context.db,
        context.session.user.id,
      );

      const result = await deleteTeacherCertification({
        db: context.db,
        teacherId: profile.id,
        certificationId: input.certificationId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Certification record not found",
        });
      }

      return { success: true };
    }),
};
