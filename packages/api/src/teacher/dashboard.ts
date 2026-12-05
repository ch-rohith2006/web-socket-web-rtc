
import {
  and,
  count,
  desc,
  eq,
  gte,
  inArray,
  lt,
  ne,
} from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";

import { course } from "@web-socket-web-rtc/db/schema/course";

import {
  studentEnrollment,
  studentProgress,
} from "@web-socket-web-rtc/db/schema/student";

import { liveClass } from "@web-socket-web-rtc/db/schema/live-class";

import {
  assignment,
  assignmentSubmission,
} from "@web-socket-web-rtc/db/schema/assignment";

type TeacherDashboardParams = {
  db: Database;
  teacherId: string;
  timeZone?: string;
};

// Calculate today's date range in the teacher's timezone.
function getTodayRange(timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const getParts = (date: Date) => {
    const parts = formatter.formatToParts(date);

    const getValue = (type: string) =>
      Number(parts.find((part) => part.type === type)?.value);

    return {
      year: getValue("year"),
      month: getValue("month"),
      day: getValue("day"),
      hour: getValue("hour"),
      minute: getValue("minute"),
      second: getValue("second"),
    };
  };

  const now = getParts(new Date());

  const getZonedMidnight = (
    year: number,
    month: number,
    day: number,
  ) => {
    const targetUtc = Date.UTC(year, month - 1, day);
    let guess = targetUtc;

    for (let i = 0; i < 3; i++) {
      const local = getParts(new Date(guess));

      const representedUtc = Date.UTC(
        local.year,
        local.month - 1,
        local.day,
        local.hour,
        local.minute,
        local.second,
      );

      const nextGuess = guess + targetUtc - representedUtc;

      if (nextGuess === guess) break;

      guess = nextGuess;
    }

    return new Date(guess);
  };

  const start = getZonedMidnight(
    now.year,
    now.month,
    now.day,
  );

  const nextDay = new Date(
    Date.UTC(now.year, now.month - 1, now.day + 1),
  );

  const end = getZonedMidnight(
    nextDay.getUTCFullYear(),
    nextDay.getUTCMonth() + 1,
    nextDay.getUTCDate(),
  );

  return { start, end };
}

export async function getTeacherDashboard({
  db,
  teacherId,
  timeZone = "Asia/Kolkata",
}: TeacherDashboardParams) {
  // -----------------------------------------------
  // 1. Get teacher's courses
  // -----------------------------------------------

  const courses = await db
    .select({
      id: course.id,
      title: course.title,
      category: course.category,
      isPublished: course.isPublished,
      createdAt: course.createdAt,
    })
    .from(course)
    .where(eq(course.teacherId, teacherId))
    .orderBy(desc(course.createdAt));

  const courseIds = courses.map((item) => item.id);

  // -----------------------------------------------
  // 2. Get student enrollments
  // -----------------------------------------------

  const enrollments = courseIds.length
    ? await db
        .select({
          courseId: studentEnrollment.courseId,
          studentId: studentEnrollment.studentId,
          status: studentEnrollment.status,
        })
        .from(studentEnrollment)
        .where(inArray(studentEnrollment.courseId, courseIds))
    : [];

  const validEnrollments = enrollments.filter(
    (item) => item.status !== "cancelled",
  );

  // Count unique students across all teacher courses.
  const uniqueStudentIds = new Set(
    validEnrollments.map((item) => item.studentId),
  );

  // Count students in each course.
  const studentsByCourse = new Map<string, Set<string>>();

  for (const enrollment of validEnrollments) {
    if (!studentsByCourse.has(enrollment.courseId)) {
      studentsByCourse.set(enrollment.courseId, new Set());
    }

    studentsByCourse
      .get(enrollment.courseId)!
      .add(enrollment.studentId);
  }

  // -----------------------------------------------
  // 3. Get student progress
  // -----------------------------------------------

  const progressRows = courseIds.length
    ? await db
        .select({
          courseId: studentProgress.courseId,
          progressPercentage: studentProgress.progressPercentage,
        })
        .from(studentProgress)
        .where(inArray(studentProgress.courseId, courseIds))
    : [];

  const progressByCourse = new Map<
    string,
    { total: number; count: number }
  >();

  for (const progress of progressRows) {
    const percentage = Math.min(
      100,
      Math.max(0, progress.progressPercentage),
    );

    const existing = progressByCourse.get(progress.courseId) ?? {
      total: 0,
      count: 0,
    };

    existing.total += percentage;
    existing.count += 1;

    progressByCourse.set(progress.courseId, existing);
  }

  // -----------------------------------------------
  // 4. Get live class statistics and today's schedule
  // -----------------------------------------------

  const { start, end } = getTodayRange(timeZone);

  const [liveClassCountResult, todayLiveClasses] =
    await Promise.all([
      db
        .select({
          total: count(),
        })
        .from(liveClass)
        .where(
          and(
            eq(liveClass.teacherId, teacherId),
            ne(liveClass.status, "cancelled"),
          ),
        ),

      db
        .select({
          id: liveClass.id,
          title: liveClass.title,
          scheduledAt: liveClass.scheduledAt,
          durationMinutes: liveClass.durationMinutes,
          status: liveClass.status,
        })
        .from(liveClass)
        .where(
          and(
            eq(liveClass.teacherId, teacherId),
            gte(liveClass.scheduledAt, start),
            lt(liveClass.scheduledAt, end),
          ),
        )
        .orderBy(liveClass.scheduledAt),
    ]);

  const liveClasses = liveClassCountResult[0]?.total ?? 0;

  const scheduledToday = todayLiveClasses.filter(
    (item) =>
      item.status === "scheduled" || item.status === "live",
  ).length;

  const todaySchedule = todayLiveClasses.map((item) => ({
    id: item.id,
    title: item.title,
    type: "live_class" as const,

    startTime: item.scheduledAt,

    endTime: new Date(
      item.scheduledAt.getTime() +
        item.durationMinutes * 60 * 1000,
    ),

    status:
      item.status === "scheduled"
        ? ("upcoming" as const)
        : item.status,
  }));

  // -----------------------------------------------
  // 5. Get assignment statistics
  // -----------------------------------------------

  const [assignmentCountResult, awaitingReviewResult] =
    await Promise.all([
      db
        .select({
          total: count(),
        })
        .from(assignment)
        .where(eq(assignment.teacherId, teacherId)),

      db
        .select({
          total: count(),
        })
        .from(assignmentSubmission)
        .innerJoin(
          assignment,
          eq(
            assignmentSubmission.assignmentId,
            assignment.id,
          ),
        )
        .where(
          and(
            eq(assignment.teacherId, teacherId),
            ne(assignmentSubmission.status, "graded"),
          ),
        ),
    ]);

  const totalAssignments =
    assignmentCountResult[0]?.total ?? 0;

  const awaitingReview =
    awaitingReviewResult[0]?.total ?? 0;

  // -----------------------------------------------
  // 6. Prepare teacher's course list
  // -----------------------------------------------

  const teacherCourses = courses.slice(0, 3).map((item) => {
    const courseProgress = progressByCourse.get(item.id);

    const progressPercentage =
      courseProgress && courseProgress.count > 0
        ? Math.round(
            courseProgress.total / courseProgress.count,
          )
        : 0;

    return {
      id: item.id,
      title: item.title,
      category: item.category,
      studentCount:
        studentsByCourse.get(item.id)?.size ?? 0,
      progressPercentage,
    };
  });

  // -----------------------------------------------
  // 7. Get recent student enrollments
  // -----------------------------------------------

  const recentEnrollments = await db
    .select({
      id: studentEnrollment.id,
      courseTitle: course.title,
      createdAt: studentEnrollment.createdAt,
    })
    .from(studentEnrollment)
    .innerJoin(
      course,
      eq(studentEnrollment.courseId, course.id),
    )
    .where(
      and(
        eq(course.teacherId, teacherId),
        ne(studentEnrollment.status, "cancelled"),
      ),
    )
    .orderBy(desc(studentEnrollment.createdAt))
    .limit(10);

  // -----------------------------------------------
  // 8. Get recent assignment submissions
  // -----------------------------------------------

  const recentSubmissions = await db
    .select({
      id: assignmentSubmission.id,
      assignmentTitle: assignment.title,
      submittedAt: assignmentSubmission.submittedAt,
    })
    .from(assignmentSubmission)
    .innerJoin(
      assignment,
      eq(
        assignmentSubmission.assignmentId,
        assignment.id,
      ),
    )
    .where(eq(assignment.teacherId, teacherId))
    .orderBy(desc(assignmentSubmission.submittedAt))
    .limit(10);

  // -----------------------------------------------
  // 9. Get recently completed live classes
  // -----------------------------------------------

  const recentCompletedClasses = await db
    .select({
      id: liveClass.id,
      title: liveClass.title,
      endedAt: liveClass.endedAt,
      updatedAt: liveClass.updatedAt,
    })
    .from(liveClass)
    .where(
      and(
        eq(liveClass.teacherId, teacherId),
        eq(liveClass.status, "completed"),
      ),
    )
    .orderBy(desc(liveClass.updatedAt))
    .limit(10);

  // -----------------------------------------------
  // 10. Combine recent activities
  // -----------------------------------------------

  const recentActivity = [
    ...recentEnrollments.map((item) => ({
      id: `enrollment-${item.id}`,
      type: "student_enrolled" as const,
      title: "New student enrolled",
      description: `A student joined ${item.courseTitle}.`,
      createdAt: item.createdAt,
    })),

    ...recentSubmissions.map((item) => ({
      id: `submission-${item.id}`,
      type: "assignment_submitted" as const,
      title: "Assignment submitted",
      description: `A student submitted a ${item.assignmentTitle} assignment.`,
      createdAt: item.submittedAt,
    })),

    ...recentCompletedClasses.map((item) => ({
      id: `live-class-${item.id}`,
      type: "live_class_completed" as const,
      title: "Live class completed",
      description: `${item.title} session completed.`,
      createdAt: item.endedAt ?? item.updatedAt,
    })),
  ]
    .sort(
      (a, b) =>
        b.createdAt.getTime() - a.createdAt.getTime(),
    )
    .slice(0, 3);

  // -----------------------------------------------
  // 11. Return teacher dashboard data
  // -----------------------------------------------

  return {
    overview: {
      totalStudents: uniqueStudentIds.size,

      myCourses: courses.length,

      activeCourses: courses.filter(
        (item) => item.isPublished,
      ).length,

      liveClasses,

      scheduledToday,

      assignments: totalAssignments,

      awaitingReview,
    },

    courses: teacherCourses,

    todaySchedule,

    recentActivity,
  };
}
