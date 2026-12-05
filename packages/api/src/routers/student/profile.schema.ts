
import { z } from "zod";

export const studentProfileResponseSchema = z.object({
  personalInfo: z.object({
    studentId: z.string(),
    fullName: z.string(),
    email: z.string(),
    phone: z.string().nullable(),
    profileImage: z.string().nullable(),
    aboutMe: z.string().nullable(),
    memberSince: z.date(),
    location: z.object({
      city: z.string().nullable(),
      state: z.string().nullable(),
      country: z.string().nullable(),
    }).nullable(),
  }),

  accountInfo: z.object({
    emailVerified: z.boolean(),
    role: z.literal("Student"),
    accountType: z.literal("Student Account"),
    platform: z.literal("WebRTC Learning"),
  }),

  learningOverview: z.object({
    enrolledCourses: z.number().int().nonnegative(),
    completedCourses: z.number().int().nonnegative(),
    learningHours: z.number().nullable(),
    certificates: z.number().int().nonnegative().nullable(),
  }),

  learningProgress: z.array(
    z.object({
      courseId: z.string(),
      completedLessons: z.number(),
      totalLessons: z.number(),
      progressPercentage: z.number(),
      lastAccessedAt: z.date().nullable(),
    }),
  ),

  achievements: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      issuedAt: z.date(),
    }),
  ),

  addresses: z.array(
    z.object({
      id: z.string(),
      addressLine: z.string().nullable(),
      city: z.string().nullable(),
      state: z.string().nullable(),
      country: z.string().nullable(),
      postalCode: z.string().nullable(),
    }),
  ),
});

export type StudentProfileResponse = z.infer<
  typeof studentProfileResponseSchema
>;
