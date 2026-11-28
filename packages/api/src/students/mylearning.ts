
import { and, desc, eq, ilike } from "drizzle-orm";
import { ORPCError } from "@orpc/server";

import type { Database } from "@web-socket-web-rtc/db";

import { user } from "@web-socket-web-rtc/db/schema/auth";
import {
  studentProfile,
  studentProgress,
} from "@web-socket-web-rtc/db/schema/student";
import { enrollment } from "@web-socket-web-rtc/db/schema/enrollments";
import { course } from "@web-socket-web-rtc/db/schema/course";
import { certificate } from "@web-socket-web-rtc/db/schema/certificates";

import type {
  MyLearningInput,
  MyLearningResponse,
} from "../routers/student/my-learning.schema";

type MyLearningDependencies = {
  db: Database;
  userId: string;
  input: MyLearningInput;
};

export async function getMyLearning({
  db,
  userId,
  input,
}: MyLearningDependencies): Promise<MyLearningResponse> {
  // 1. Find student profile
  const [student] = await db
    .select({
      id: studentProfile.id,
    })
    .from(studentProfile)
    .where(eq(studentProfile.userId, userId))
    .limit(1);

  if (!student) {
    throw new ORPCError("NOT_FOUND", {
      message: "Student profile not found",
    });
  }

  // 2. Get enrolled courses and learning progress
  const conditions = [
    eq(enrollment.studentId, student.id),
    eq(enrollment.status, "active"),
  ];

  if (input.search) {
    conditions.push(
      ilike(course.title, `%${input.search}%`)
    );
  }

  const rows = await db
    .select({
      id: course.id,
      title: course.title,
      category: course.category,
      thumbnail: course.thumbnail,
      instructorName: user.name,
      completedLessons: studentProgress.completedLessons,
      totalLessons: studentProgress.totalLessons,
      progressPercentage: studentProgress.progressPercentage,
      lastAccessedAt: studentProgress.lastAccessedAt,
      durationHours: course.durationHours,
    })
    .from(enrollment)
    .innerJoin(course, eq(enrollment.courseId, course.id))
    .innerJoin(user, eq(course.teacherId, user.id))
    .leftJoin(
      studentProgress,
      and(
        eq(studentProgress.courseId, course.id),
        eq(studentProgress.studentId, student.id)
      )
    )
    .where(and(...conditions));

  // 3. Calculate course progress and status
  const allCourses = rows.map((item) => {
    const progress = Math.min(
      100,
      Math.max(0, item.progressPercentage ?? 0)
    );

    const status =
      progress >= 100
        ? ("completed" as const)
        : progress > 0
          ? ("in-progress" as const)
          : ("not-started" as const);

    return {
      id: item.id,
      title: item.title,
      category: item.category,
      thumbnail: item.thumbnail,
      instructorName: item.instructorName,
      completedLessons: item.completedLessons ?? 0,
      totalLessons: item.totalLessons ?? 0,
      durationHours: item.durationHours ?? 0,
      progress,
      status,
      lastAccessedAt: item.lastAccessedAt,
    };
  });

  // 4. Calculate summary statistics
  const completedCourses = allCourses.filter(
    (item) => item.status === "completed"
  ).length;

  const inProgress = allCourses.filter(
    (item) => item.status === "in-progress"
  ).length;

  const averageProgress = allCourses.length
    ? Math.round(
        allCourses.reduce(
          (total, item) => total + item.progress,
          0
        ) / allCourses.length
      )
    : 0;

  // 5. Find the most recently accessed course
  const recentlyAccessed = allCourses
    .filter((item) => item.status === "in-progress")
    .sort((a, b) => {
      return (
        (b.lastAccessedAt?.getTime() ?? 0) -
        (a.lastAccessedAt?.getTime() ?? 0)
      );
    })[0];

  // 6. Apply status filter
  const filteredCourses =
    input.status === "all"
      ? allCourses
      : allCourses.filter(
          (item) => item.status === input.status
        );

        //get certificates
 const certificateRows = await db
    .select({
      id: certificate.id,
      certificateNumber: certificate.certificateNumber,
      courseTitle: course.title,
      instructorName: user.name,
      issuedAt: certificate.issuedAt,
    })
    .from(certificate)
    .innerJoin(course, eq(certificate.courseId, course.id))
    .innerJoin(user, eq(course.teacherId, user.id))
    .where(eq(certificate.studentId, student.id))
    .orderBy(desc(certificate.issuedAt));

    // 7. Get certificates
  const certificateRows = await db
    .select({
      id: certificate.id,
      certificateNumber: certificate.certificateNumber,
      courseTitle: course.title,
      instructorName: user.name,
      issuedAt: certificate.issuedAt,
    })
    .from(certificate)
    .innerJoin(course, eq(certificate.courseId, course.id))
    .innerJoin(user, eq(course.teacherId, user.id))
    .where(eq(certificate.studentId, student.id))
    .orderBy(desc(certificate.issuedAt));

  // 8. Return dashboard data
  return {
    stats: {
      enrolledCourses: allCourses.length,
      inProgress,
      completedCourses,
      averageProgress,
      certificatesEarned: certificateRows.length,
    },

    continueLearning: recentlyAccessed
      ? {
          courseId: recentlyAccessed.id,
          courseTitle: recentlyAccessed.title,
          progress: recentlyAccessed.progress,
        }
      : null,

    courses: filteredCourses.map(
      ({
        lastAccessedAt: _lastAccessedAt,
        ...item
      }) => item
    ),

    certificates: certificateRows.map((item) => ({
      id: item.id,
      certificateNumber: item.certificateNumber,
      courseTitle: item.courseTitle,
      instructorName: item.instructorName,
      issuedAt: item.issuedAt.toISOString(),
    })),
  };
}






