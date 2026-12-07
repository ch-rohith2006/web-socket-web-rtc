
import { z } from "zod";

export const updateTeacherProfileSchema = z.object({
  name: z.string().trim().min(1).max(120),
  phone: z.string().trim().max(30).nullable().optional(),
  bio: z.string().trim().max(2000).nullable().optional(),
  profileImage: z.string().url().nullable().optional(),
  designation: z.string().trim().max(150).nullable().optional(),
  specialization: z.string().trim().max(150).nullable().optional(),
  experienceYears: z.number().int().min(0).max(80).optional(),
});

export const addTeacherEducationSchema = z.object({
  institution: z.string().trim().min(1).max(200),
  degree: z.string().trim().max(150).nullable().optional(),
  fieldOfStudy: z.string().trim().max(150).nullable().optional(),
  startDate: z.string().date().nullable().optional(),
  endDate: z.string().date().nullable().optional(),
  isCurrentlyStudying: z.boolean().default(false),
});

export const updateTeacherEducationSchema =
  addTeacherEducationSchema.extend({
    educationId: z.string().min(1),
  });

export const deleteTeacherEducationSchema = z.object({
  educationId: z.string().min(1),
});

export const addTeacherExperienceSchema = z.object({
  organization: z.string().trim().min(1).max(200),
  jobTitle: z.string().trim().min(1).max(150),
  description: z.string().trim().max(2000).nullable().optional(),
  startDate: z.string().date(),
  endDate: z.string().date().nullable().optional(),
  isCurrentlyWorking: z.boolean().default(false),
});

export const updateTeacherExperienceSchema =
  addTeacherExperienceSchema.extend({
    experienceId: z.string().min(1),
  });

export const deleteTeacherExperienceSchema = z.object({
  experienceId: z.string().min(1),
});

export const addTeacherCertificationSchema = z.object({
  certificateName: z.string().trim().min(1).max(200),
  issuingOrganization: z.string().trim().max(200).nullable().optional(),
  issueDate: z.string().date().nullable().optional(),
  expiryDate: z.string().date().nullable().optional(),
  certificateUrl: z.string().url().nullable().optional(),
});

export const updateTeacherCertificationSchema =
  addTeacherCertificationSchema.extend({
    certificationId: z.string().min(1),
  });

export const deleteTeacherCertificationSchema = z.object({
  certificationId: z.string().min(1),
});
