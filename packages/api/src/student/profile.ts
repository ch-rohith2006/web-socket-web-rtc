
import { desc, eq } from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";

import {
  studentProfile,
  studentAddress,
  studentEnrollment,
  studentProgress,
} from "@web-socket-web-rtc/db/schema/student";

type GetStudentProfileParams = {
  db: Database;
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
  };
};

export async function getStudentProfile({
  db,
  user,
}: GetStudentProfileParams) {
  // Find the student's profile using the authenticated user ID.
  const [profile] = await db
    .select({
      id: studentProfile.id,
      phone: studentProfile.phone,
      bio: studentProfile.bio,
      profileImage: studentProfile.profileImage,
      createdAt: studentProfile.createdAt,
    })
    .from(studentProfile)
    .where(eq(studentProfile.userId, user.id))
    .limit(1);

  if (!profile) {
    return null;
  }

  // Retrieve the student's addresses.
  const addresses = await db
    .select({
      id: studentAddress.id,
      addressLine: studentAddress.addressLine,
      city: studentAddress.city,
      state: studentAddress.state,
      country: studentAddress.country,
      postalCode: studentAddress.postalCode,
    })
    .from(studentAddress)
    .where(eq(studentAddress.studentId, profile.id));

  // Retrieve course enrollments.
  const enrollments = await db
    .select({
      status: studentEnrollment.status,
    })
    .from(studentEnrollment)
    .where(eq(studentEnrollment.studentId, profile.id));

  const validEnrollments = enrollments.filter(
    (enrollment) => enrollment.status !== "cancelled",
  );

  const enrolledCourses = validEnrollments.length;

  const completedCourses = validEnrollments.filter(
    (enrollment) => enrollment.status === "completed",
  ).length;

  // Retrieve the student's recent course progress.
  const learningProgress = await db
    .select({
      courseId: studentProgress.courseId,
      completedLessons: studentProgress.completedLessons,
      totalLessons: studentProgress.totalLessons,
      progressPercentage: studentProgress.progressPercentage,
      lastAccessedAt: studentProgress.lastAccessedAt,
    })
    .from(studentProgress)
    .where(eq(studentProgress.studentId, profile.id))
    .orderBy(desc(studentProgress.lastAccessedAt))
    .limit(3);

  // Use the first available address for the profile banner.
  const primaryAddress = addresses[0];

  return {
    personalInfo: {
      studentId: profile.id,
      fullName: user.name,
      email: user.email,
      phone: profile.phone,
      profileImage: profile.profileImage,
      aboutMe: profile.bio,
      memberSince: profile.createdAt,
      location: primaryAddress
        ? {
            city: primaryAddress.city,
            state: primaryAddress.state,
            country: primaryAddress.country,
          }
        : null,
    },

    accountInfo: {
      emailVerified: user.emailVerified,
      role: "Student" as const,
      accountType: "Student Account" as const,
      platform: "WebRTC Learning" as const,
    },

    learningOverview: {
      enrolledCourses,
      completedCourses,

      // Connect this to a learning-time tracking table when available.
      learningHours: null,

      // Connect this to the certificate table when available.
      certificates: null,
    },

    learningProgress,

    // Certificate records are not available from the schemas shared so far.
    achievements: [],

    addresses,
  };
}
