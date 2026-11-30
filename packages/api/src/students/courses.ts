import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  or,
  sql,
} from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";

import { user } from "@web-socket-web-rtc/db/schema/auth";
import { course } from "@web-socket-web-rtc/db/schema/course";
import { enrollment } from "@web-socket-web-rtc/db/schema/enrollments";

import type {
  CoursesInput,
  CoursesResponse,
} from "../routers/student/courses.schema";

type CoursesDependencies = {
  db: Database;
  input: CoursesInput;
};

export async function getCourses({
  db,
  input,
}: CoursesDependencies): Promise<CoursesResponse> {
  const { search, category, level, sortBy, page, limit } = input;

  const filters = [
    eq(course.isPublished, true),
    category ? eq(course.category, category) : undefined,
    level ? eq(course.level, level) : undefined,
    search
      ? or(
          ilike(course.title, `%${search}%`),
          ilike(course.description, `%${search}%`),
          ilike(user.name, `%${search}%`),
          ilike(course.category, `%${search}%`)
        )
      : undefined,
  ];

  const whereCondition = and(...filters);
  const offset = (page - 1) * limit;

  const sorting = {
    newest: desc(course.createdAt),
    oldest: asc(course.createdAt),
    rating: sql<number>`0`,
    title: asc(course.title),
    "price-low": asc(course.price),
    "price-high": desc(course.price),
  };

  const [rows, totalRows, categoryRows] = await Promise.all([
    db
      .select({
        id: course.id,
        slug: course.slug,
        title: course.title,
        description: course.description,
        thumbnail: course.thumbnail,
        category: course.category,
        level: course.level,
        price: course.price,
        rating: sql<number>`0`,
        badge: sql<string | null>`NULL`,
        totalLessons: sql<number>`0`,
        durationHours: sql<number>`0`,
        createdAt: course.createdAt,

        instructorId: user.id,
        instructorName: user.name,
        instructorImage: user.image,

        studentCount: count(enrollment.id),
      })
      .from(course)
      .innerJoin(user, eq(course.teacherId, user.id))
      .leftJoin(
        enrollment,
        and(
          eq(enrollment.courseId, course.id),
          eq(enrollment.status, "active")
        )
      )
      .where(whereCondition)
    .groupBy(
     course.id,
     course.slug,
     course.title,
     course.description,
     course.thumbnail,
     course.category,
     course.level,
     course.price,
     course.createdAt,
     user.id,
     user.name,
     user.image
)
      .orderBy(sorting[sortBy])
      .limit(limit)
      .offset(offset),

    db
      .select({ total: count() })
      .from(course)
      .innerJoin(user, eq(course.teacherId, user.id))
      .where(whereCondition),

    db
      .select({
        name: course.category,
        count: count(),
      })
      .from(course)
      .where(eq(course.isPublished, true))
      .groupBy(course.category),
  ]);

  const totalCourses = Number(totalRows[0]?.total ?? 0);

  return {
    categories: categoryRows
      .filter(
        (item): item is { name: string; count: number } =>
          item.name !== null
      )
      .map((item) => ({
        name: item.name,
        count: Number(item.count),
      })),

    courses: rows.map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      description: item.description,
      thumbnail: item.thumbnail,
      category: item.category,
      level: item.level,
      price: item.price,
      rating: Number(item.rating),
      badge: item.badge,
      totalLessons: item.totalLessons,
      durationHours: item.durationHours,
      studentCount: Number(item.studentCount),

      instructor: {
        id: item.instructorId,
        name: item.instructorName,
        image: item.instructorImage,
      },

      createdAt: item.createdAt.toISOString(),
    })),

    pagination: {
      page,
      limit,
      totalCourses,
      totalPages: Math.ceil(totalCourses / limit),
    },
  };
}