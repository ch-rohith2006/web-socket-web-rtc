
import {
  and,
  count,
  countDistinct,
  desc,
  eq,
  ilike,
  inArray,
  ne,
  or,
} from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";

import { user } from "@web-socket-web-rtc/db/schema/auth";
import { course } from "@web-socket-web-rtc/db/schema/course";

import {
  studentProfile,
  studentEnrollment,
  studentProgress,
} from "@web-socket-web-rtc/db/schema/student";

import type { TeacherStudentsInput } from "../routers/teacher/mystudents.schema";

// Retrieve the latest progress for each student and course.
async function getStudentProgressMap({
  db,
  courseIds,
  studentIds,
}: {
  db: Database;
  courseIds: string[];
  studentIds: string[];
}) {
  const progressMap = new Map<string, number>();

  if (courseIds.length === 0 || studentIds.length === 0) {
    return progressMap;
  }

  const progressRows = await db
    .select({
      courseId: studentProgress.courseId,
      studentId: studentProgress.studentId,
      progressPercentage: studentProgress.progressPercentage,
    })
    .from(studentProgress)
    .where(
      and(
        inArray(studentProgress.courseId, courseIds),
        inArray(studentProgress.studentId, studentIds),
      ),
    )
    .orderBy(desc(studentProgress.updatedAt));

  for (const item of progressRows) {
    const key = JSON.stringify([
      item.courseId,
      item.studentId,
    ]);

    // Results are ordered newest first.
    if (!progressMap.has(key)) {
      progressMap.set(
        key,
        Math.min(100, Math.max(0, item.progressPercentage)),
      );
    }
  }

  return progressMap;
}

// Get teacher's student directory.
export async function getTeacherStudents({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherStudentsInput;
}) {
  // Find courses belonging to this teacher.
  const teacherCourses = await db
    .select({
      id: course.id,
    })
    .from(course)
    .where(eq(course.teacherId, teacherId));

  const courseIds = teacherCourses.map((item) => item.id);

  // Return an empty directory if the teacher has no courses.
  if (courseIds.length === 0) {
    return {
      overview: {
        totalStudents: 0,
        activeStudents: 0,
        courses: 0,
        averageProgress: 0,
      },
      students: [],
      pagination: {
        page: input.page,
        limit: input.limit,
        totalStudents: 0,
        totalPages: 0,
      },
    };
  }

  // -----------------------------------------------
  // 1. Get overview statistics
  // -----------------------------------------------

  const [
    totalStudentsResult,
    activeStudentsResult,
    enrollmentRows,
  ] = await Promise.all([
    // Unique students with non-cancelled enrollments.
    db
      .select({
        total: countDistinct(studentEnrollment.studentId),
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
      ),

    // Unique students with active enrollments.
    db
      .select({
        total: countDistinct(studentEnrollment.studentId),
      })
      .from(studentEnrollment)
      .innerJoin(
        course,
        eq(studentEnrollment.courseId, course.id),
      )
      .where(
        and(
          eq(course.teacherId, teacherId),
          eq(studentEnrollment.status, "active"),
        ),
      ),

    // Non-cancelled enrollments for average progress.
    db
      .select({
        studentId: studentEnrollment.studentId,
        courseId: studentEnrollment.courseId,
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
      ),
  ]);

  const enrolledStudentIds = [
    ...new Set(enrollmentRows.map((item) => item.studentId)),
  ];

  const overviewProgressMap = await getStudentProgressMap({
    db,
    courseIds,
    studentIds: enrolledStudentIds,
  });

  // Calculate average progress across non-cancelled enrollments.
  const totalProgress = enrollmentRows.reduce(
    (total, item) =>
      total +
      (overviewProgressMap.get(
        JSON.stringify([item.courseId, item.studentId]),
      ) ?? 0),
    0,
  );

  const averageProgress =
    enrollmentRows.length > 0
      ? Math.round(totalProgress / enrollmentRows.length)
      : 0;

  // -----------------------------------------------
  // 2. Build directory filters
  // -----------------------------------------------

  // Cancelled enrollments are excluded from the directory.
  const conditions = [
    eq(course.teacherId, teacherId),
    ne(studentEnrollment.status, "cancelled"),
  ];

  if (input.courseId) {
    if (!courseIds.includes(input.courseId)) {
      return {
        overview: {
          totalStudents: totalStudentsResult[0]?.total ?? 0,
          activeStudents: activeStudentsResult[0]?.total ?? 0,
          courses: courseIds.length,
          averageProgress,
        },
        students: [],
        pagination: {
          page: input.page,
          limit: input.limit,
          totalStudents: 0,
          totalPages: 0,
        },
      };
    }

    conditions.push(eq(studentEnrollment.courseId, input.courseId));
  }

  if (input.status === "active") {
    conditions.push(eq(studentEnrollment.status, "active"));
  }

  // "Inactive" represents completed enrollment.
  // Your current enrollment schema has no separate inactive status.
  if (input.status === "inactive") {
    conditions.push(eq(studentEnrollment.status, "completed"));
  }

  if (input.search) {
    const searchCondition = or(
      ilike(user.name, `%${input.search}%`),
      ilike(user.email, `%${input.search}%`),
    );

    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  const whereCondition = and(...conditions);
  const offset = (input.page - 1) * input.limit;

  // -----------------------------------------------
  // 3. Fetch student directory
  // -----------------------------------------------

  const [studentRows, filteredCountResult] = await Promise.all([
    db
      .select({
        id: studentProfile.id,
        userId: user.id,
        fullName: user.name,
        email: user.email,
        profileImage: studentProfile.profileImage,

        courseId: course.id,
        courseTitle: course.title,

        enrolledAt: studentEnrollment.enrollmentDate,
        enrollmentStatus: studentEnrollment.status,
      })
      .from(studentEnrollment)
      .innerJoin(
        studentProfile,
        eq(studentEnrollment.studentId, studentProfile.id),
      )
      .innerJoin(
        user,
        eq(studentProfile.userId, user.id),
      )
      .innerJoin(
        course,
        eq(studentEnrollment.courseId, course.id),
      )
      .where(whereCondition)
      .orderBy(desc(studentEnrollment.enrollmentDate))
      .limit(input.limit)
      .offset(offset),

    db
      .select({
        total: count(),
      })
      .from(studentEnrollment)
      .innerJoin(
        studentProfile,
        eq(studentEnrollment.studentId, studentProfile.id),
      )
      .innerJoin(
        user,
        eq(studentProfile.userId, user.id),
      )
      .innerJoin(
        course,
        eq(studentEnrollment.courseId, course.id),
      )
      .where(whereCondition),
  ]);

  // -----------------------------------------------
  // 4. Get progress for displayed students
  // -----------------------------------------------

  const pageCourseIds = [
    ...new Set(studentRows.map((item) => item.courseId)),
  ];

  const pageStudentIds = [
    ...new Set(studentRows.map((item) => item.id)),
  ];

  const pageProgressMap = await getStudentProgressMap({
    db,
    courseIds: pageCourseIds,
    studentIds: pageStudentIds,
  });

  const totalFilteredStudents =
    filteredCountResult[0]?.total ?? 0;

  // -----------------------------------------------
  // 5. Return student directory
  // -----------------------------------------------

  return {
    overview: {
      totalStudents: totalStudentsResult[0]?.total ?? 0,
      activeStudents: activeStudentsResult[0]?.total ?? 0,
      courses: courseIds.length,
      averageProgress,
    },

    students: studentRows.map((item) => ({
      id: item.id,
      userId: item.userId,
      fullName: item.fullName,
      email: item.email,
      profileImage: item.profileImage,

      course: {
        id: item.courseId,
        title: item.courseTitle,
      },

      progressPercentage:
        pageProgressMap.get(
          JSON.stringify([item.courseId, item.id]),
        ) ?? 0,

      enrolledAt: item.enrolledAt,

      status:
        item.enrollmentStatus === "active"
          ? ("active" as const)
          : ("inactive" as const),
    })),

    pagination: {
      page: input.page,
      limit: input.limit,
      totalStudents: totalFilteredStudents,
      totalPages: Math.ceil(
        totalFilteredStudents / input.limit,
      ),
    },
  };
}

// Get one student and their enrollments in this teacher's courses.
export async function getTeacherStudentById({
  db,
  teacherId,
  studentId,
}: {
  db: Database;
  teacherId: string;
  studentId: string;
}) {
  // Verify that this student has a non-cancelled enrollment
  // in at least one course owned by this teacher.
  const [profile] = await db
    .select({
      id: studentProfile.id,
      userId: user.id,
      fullName: user.name,
      email: user.email,
      profileImage: studentProfile.profileImage,
      phone: studentProfile.phone,
      bio: studentProfile.bio,
      createdAt: studentProfile.createdAt,
    })
    .from(studentProfile)
    .innerJoin(
      user,
      eq(studentProfile.userId, user.id),
    )
    .innerJoin(
      studentEnrollment,
      eq(studentEnrollment.studentId, studentProfile.id),
    )
    .innerJoin(
      course,
      eq(studentEnrollment.courseId, course.id),
    )
    .where(
      and(
        eq(studentProfile.id, studentId),
        eq(course.teacherId, teacherId),
        ne(studentEnrollment.status, "cancelled"),
      ),
    )
    .limit(1);

  if (!profile) {
    return null;
  }

  // Get all non-cancelled enrollments for this student
  // under the authenticated teacher's courses.
  const enrollments = await db
    .select({
      courseId: course.id,
      courseTitle: course.title,
      enrolledAt: studentEnrollment.enrollmentDate,
      status: studentEnrollment.status,
    })
    .from(studentEnrollment)
    .innerJoin(
      course,
      eq(studentEnrollment.courseId, course.id),
    )
    .where(
      and(
        eq(studentEnrollment.studentId, studentId),
        eq(course.teacherId, teacherId),
        ne(studentEnrollment.status, "cancelled"),
      ),
    )
    .orderBy(desc(studentEnrollment.enrollmentDate));

  const progressMap = await getStudentProgressMap({
    db,
    courseIds: enrollments.map((item) => item.courseId),
    studentIds: [studentId],
  });

  return {
    ...profile,

    enrollments: enrollments.map((item) => ({
      courseId: item.courseId,
      courseTitle: item.courseTitle,
      enrolledAt: item.enrolledAt,
      status: item.status,

      progressPercentage:
        progressMap.get(
          JSON.stringify([item.courseId, studentId]),
        ) ?? 0,
    })),
  };
}
