
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  ne,
  or,
} from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";

import { course } from "@web-socket-web-rtc/db/schema/course";

import {
  studentEnrollment,
  studentProgress,
} from "@web-socket-web-rtc/db/schema/student";

import type {
  TeacherCoursesInput,
  TeacherCourseCreateInput,
  TeacherCourseUpdateInput,
} from "../routers/teacher/courses.schema";

// Duplicate slug error
export class CourseSlugConflictError extends Error {
  constructor() {
    super("Course slug already exists.");
    this.name = "CourseSlugConflictError";
  }
}

// Normalize slug
function createSlug(value: string) {
  return (
    value
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "course"
  );
}

// Generate a unique slug for course creation
async function getUniqueSlug({
  db,
  value,
}: {
  db: Database;
  value: string;
}) {
  const baseSlug = createSlug(value);

  const [existing] = await db
    .select({ id: course.id })
    .from(course)
    .where(eq(course.slug, baseSlug))
    .limit(1);

  if (!existing) {
    return baseSlug;
  }

  return `${baseSlug}-${crypto.randomUUID().slice(0, 8)}`;
}

// Calculate course student count and progress
async function getCourseMetrics({
  db,
  courseIds,
}: {
  db: Database;
  courseIds: string[];
}) {
  const metrics = new Map<
    string,
    {
      studentCount: number;
      progressPercentage: number;
    }
  >();

  if (courseIds.length === 0) {
    return metrics;
  }

  const enrollments = await db
    .select({
      courseId: studentEnrollment.courseId,
      studentId: studentEnrollment.studentId,
    })
    .from(studentEnrollment)
    .where(
      and(
        inArray(studentEnrollment.courseId, courseIds),
        ne(studentEnrollment.status, "cancelled"),
      ),
    );

  const studentsByCourse = new Map<string, Set<string>>();

  for (const enrollment of enrollments) {
    if (!studentsByCourse.has(enrollment.courseId)) {
      studentsByCourse.set(enrollment.courseId, new Set());
    }

    studentsByCourse
      .get(enrollment.courseId)!
      .add(enrollment.studentId);
  }

  const progressRows = await db
    .select({
      courseId: studentProgress.courseId,
      studentId: studentProgress.studentId,
      progressPercentage: studentProgress.progressPercentage,
      updatedAt: studentProgress.updatedAt,
    })
    .from(studentProgress)
    .innerJoin(
      studentEnrollment,
      and(
        eq(studentProgress.courseId, studentEnrollment.courseId),
        eq(studentProgress.studentId, studentEnrollment.studentId),
      ),
    )
    .where(
      and(
        inArray(studentProgress.courseId, courseIds),
        ne(studentEnrollment.status, "cancelled"),
      ),
    )
    .orderBy(desc(studentProgress.updatedAt));

  // Keep the latest progress for each student and course.
  const latestProgress = new Map<string, number>();

  for (const item of progressRows) {
    const key = JSON.stringify([
      item.courseId,
      item.studentId,
    ]);

    if (!latestProgress.has(key)) {
      latestProgress.set(
        key,
        Math.min(100, Math.max(0, item.progressPercentage)),
      );
    }
  }

  // Calculate average progress.
  for (const courseId of courseIds) {
    const students = studentsByCourse.get(courseId) ?? new Set();

    const progressValues = [...students].map(
      (studentId) =>
        latestProgress.get(
          JSON.stringify([courseId, studentId]),
        ) ?? 0,
    );

    const progressPercentage =
      progressValues.length > 0
        ? Math.round(
            progressValues.reduce(
              (total, value) => total + value,
              0,
            ) / progressValues.length,
          )
        : 0;

    metrics.set(courseId, {
      studentCount: students.size,
      progressPercentage,
    });
  }

  return metrics;
}

// READ: Get one course belonging to the teacher
export async function getTeacherCourseById({
  db,
  teacherId,
  courseId,
}: {
  db: Database;
  teacherId: string;
  courseId: string;
}) {
  const [courseRow] = await db
    .select({
      id: course.id,
      title: course.title,
      slug: course.slug,
      description: course.description,
      thumbnail: course.thumbnail,
      category: course.category,
      level: course.level,
      price: course.price,
      isPublished: course.isPublished,
      createdAt: course.createdAt,
      updatedAt: course.updatedAt,
    })
    .from(course)
    .where(
      and(
        eq(course.id, courseId),
        eq(course.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!courseRow) {
    return null;
  }

  const metrics = await getCourseMetrics({
    db,
    courseIds: [courseRow.id],
  });

  const courseMetric = metrics.get(courseRow.id)!;

  return {
    ...courseRow,
    studentCount: courseMetric.studentCount,
    lessonCount: null,
    durationWeeks: null,
    progressPercentage: courseMetric.progressPercentage,
  };
}

// READ: Get teacher courses with search and pagination
export async function getTeacherCourses({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherCoursesInput;
}) {
  const conditions = [eq(course.teacherId, teacherId)];

  if (input.search) {
    const searchCondition = or(
      ilike(course.title, `%${input.search}%`),
      ilike(course.description, `%${input.search}%`),
      ilike(course.category, `%${input.search}%`),
    );

    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  if (input.status === "published") {
    conditions.push(eq(course.isPublished, true));
  }

  if (input.status === "draft") {
    conditions.push(eq(course.isPublished, false));
  }

  const whereCondition = and(...conditions);
  const offset = (input.page - 1) * input.limit;

  const [
    courseRows,
    filteredCountResult,
    totalCountResult,
    publishedCountResult,
    allEnrollments,
  ] = await Promise.all([
    db
      .select({
        id: course.id,
        title: course.title,
        slug: course.slug,
        description: course.description,
        thumbnail: course.thumbnail,
        category: course.category,
        level: course.level,
        price: course.price,
        isPublished: course.isPublished,
        createdAt: course.createdAt,
        updatedAt: course.updatedAt,
      })
      .from(course)
      .where(whereCondition)
      .orderBy(desc(course.createdAt))
      .limit(input.limit)
      .offset(offset),

    db
      .select({ total: count() })
      .from(course)
      .where(whereCondition),

    db
      .select({ total: count() })
      .from(course)
      .where(eq(course.teacherId, teacherId)),

    db
      .select({ total: count() })
      .from(course)
      .where(
        and(
          eq(course.teacherId, teacherId),
          eq(course.isPublished, true),
        ),
      ),

    db
      .select({
        studentId: studentEnrollment.studentId,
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

  const courseMetrics = await getCourseMetrics({
    db,
    courseIds: courseRows.map((item) => item.id),
  });

  const totalStudents = new Set(
    allEnrollments.map((item) => item.studentId),
  ).size;

  const filteredTotal = filteredCountResult[0]?.total ?? 0;

  return {
    overview: {
      totalCourses: totalCountResult[0]?.total ?? 0,
      totalStudents,
      publishedCourses: publishedCountResult[0]?.total ?? 0,
    },

    courses: courseRows.map((item) => {
      const metrics = courseMetrics.get(item.id)!;

      return {
        ...item,
        studentCount: metrics.studentCount,
        lessonCount: null,
        durationWeeks: null,
        progressPercentage: metrics.progressPercentage,
      };
    }),

    pagination: {
      page: input.page,
      limit: input.limit,
      totalCourses: filteredTotal,
      totalPages: Math.ceil(filteredTotal / input.limit),
    },
  };
}

// CREATE: Create a new course
export async function createTeacherCourse({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherCourseCreateInput;
}) {
  const slug = await getUniqueSlug({
    db,
    value: input.slug ?? input.title,
  });

  const [createdCourse] = await db
    .insert(course)
    .values({
      id: crypto.randomUUID(),
      teacherId,
      title: input.title,
      slug,
      description: input.description ?? null,
      thumbnail: input.thumbnail ?? null,
      category: input.category ?? null,
      level: input.level ?? null,
      price: input.price,
      isPublished: input.isPublished,
    })
    .returning({
      id: course.id,
    });

  if (!createdCourse) {
    throw new Error("Course creation failed.");
  }

  const result = await getTeacherCourseById({
    db,
    teacherId,
    courseId: createdCourse.id,
  });

  if (!result) {
    throw new Error("Created course could not be retrieved.");
  }

  return result;
}

// UPDATE: Update an existing course
export async function updateTeacherCourse({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherCourseUpdateInput;
}) {
  const [existingCourse] = await db
    .select({
      id: course.id,
      slug: course.slug,
    })
    .from(course)
    .where(
      and(
        eq(course.id, input.courseId),
        eq(course.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!existingCourse) {
    return null;
  }

  const updateData: Partial<typeof course.$inferInsert> = {};

  if (input.title !== undefined) {
    updateData.title = input.title;
  }

  if (input.slug !== undefined) {
    const newSlug = createSlug(input.slug);

    if (newSlug !== existingCourse.slug) {
      const [slugExists] = await db
        .select({ id: course.id })
        .from(course)
        .where(
          and(
            eq(course.slug, newSlug),
            ne(course.id, input.courseId),
          ),
        )
        .limit(1);

      if (slugExists) {
        throw new CourseSlugConflictError();
      }

      updateData.slug = newSlug;
    }
  }

  if (input.description !== undefined) {
    updateData.description = input.description;
  }

  if (input.thumbnail !== undefined) {
    updateData.thumbnail = input.thumbnail;
  }

  if (input.category !== undefined) {
    updateData.category = input.category;
  }

  if (input.level !== undefined) {
    updateData.level = input.level;
  }

  if (input.price !== undefined) {
    updateData.price = input.price;
  }

  if (input.isPublished !== undefined) {
    updateData.isPublished = input.isPublished;
  }

  const [updatedCourse] = await db
    .update(course)
    .set({
      ...updateData,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(course.id, input.courseId),
        eq(course.teacherId, teacherId),
      ),
    )
    .returning({
      id: course.id,
    });

  if (!updatedCourse) {
    return null;
  }

  return getTeacherCourseById({
    db,
    teacherId,
    courseId: updatedCourse.id,
  });
}

// DELETE: Delete a course
export async function deleteTeacherCourse({
  db,
  teacherId,
  courseId,
}: {
  db: Database;
  teacherId: string;
  courseId: string;
}) {
  const [deletedCourse] = await db
    .delete(course)
    .where(
      and(
        eq(course.id, courseId),
        eq(course.teacherId, teacherId),
      ),
    )
    .returning({
      id: course.id,
    });

  return deletedCourse ?? null;
}
