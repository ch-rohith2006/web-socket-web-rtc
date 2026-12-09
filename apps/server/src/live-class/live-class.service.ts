
import { and, desc, eq } from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";
import { course } from "@web-socket-web-rtc/db/schema/course";
import { liveClass } from "@web-socket-web-rtc/db/schema/live-class";

// Create a live class.
export async function createLiveClass({
  db,
  teacherId,
  courseId,
  title,
  description,
  scheduledAt,
  durationMinutes = 60,
}: {
  db: Database;
  teacherId: string;
  courseId: string;
  title: string;
  description?: string | null;
  scheduledAt: Date;
  durationMinutes?: number;
}) {
  // Verify that the course belongs to this teacher.
  const [existingCourse] = await db
    .select({ id: course.id })
    .from(course)
    .where(
      and(
        eq(course.id, courseId),
        eq(course.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!existingCourse) {
    throw new Error("Course not found or you do not own this course.");
  }

  const [newClass] = await db
    .insert(liveClass)
    .values({
      id: crypto.randomUUID(),
      courseId,
      teacherId,
      title,
      description: description ?? null,
      scheduledAt,
      durationMinutes,
      status: "scheduled",
    })
    .returning();

  return newClass;
}

// Get all live classes created by a teacher.
export async function getTeacherLiveClasses({
  db,
  teacherId,
}: {
  db: Database;
  teacherId: string;
}) {
  return db
    .select()
    .from(liveClass)
    .where(eq(liveClass.teacherId, teacherId))
    .orderBy(desc(liveClass.scheduledAt));
}

// Get a live class by ID.
export async function getLiveClassById({
  db,
  classId,
}: {
  db: Database;
  classId: string;
}) {
  const [result] = await db
    .select()
    .from(liveClass)
    .where(eq(liveClass.id, classId))
    .limit(1);

  return result ?? null;
}

// Update live class details.
// Only scheduled classes can be edited.
export async function updateLiveClass({
  db,
  teacherId,
  classId,
  title,
  description,
  scheduledAt,
  durationMinutes,
}: {
  db: Database;
  teacherId: string;
  classId: string;
  title?: string;
  description?: string | null;
  scheduledAt?: Date;
  durationMinutes?: number;
}) {
  const [updatedClass] = await db
    .update(liveClass)
    .set({
      ...(title !== undefined && { title }),
      ...(description !== undefined && { description }),
      ...(scheduledAt !== undefined && { scheduledAt }),
      ...(durationMinutes !== undefined && { durationMinutes }),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(liveClass.id, classId),
        eq(liveClass.teacherId, teacherId),
        eq(liveClass.status, "scheduled"),
      ),
    )
    .returning();

  return updatedClass ?? null;
}

// Start a scheduled live class.
export async function startLiveClass({
  db,
  teacherId,
  classId,
}: {
  db: Database;
  teacherId: string;
  classId: string;
}) {
  const now = new Date();

  const [startedClass] = await db
    .update(liveClass)
    .set({
      status: "live",
      startedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(liveClass.id, classId),
        eq(liveClass.teacherId, teacherId),
        eq(liveClass.status, "scheduled"),
      ),
    )
    .returning();

  return startedClass ?? null;
}

// Complete a live class.
export async function completeLiveClass({
  db,
  teacherId,
  classId,
}: {
  db: Database;
  teacherId: string;
  classId: string;
}) {
  const now = new Date();

  const [completedClass] = await db
    .update(liveClass)
    .set({
      status: "completed",
      endedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(liveClass.id, classId),
        eq(liveClass.teacherId, teacherId),
        eq(liveClass.status, "live"),
      ),
    )
    .returning();

  return completedClass ?? null;
}

// Cancel a scheduled live class.
export async function cancelLiveClass({
  db,
  teacherId,
  classId,
}: {
  db: Database;
  teacherId: string;
  classId: string;
}) {
  const [cancelledClass] = await db
    .update(liveClass)
    .set({
      status: "cancelled",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(liveClass.id, classId),
        eq(liveClass.teacherId, teacherId),
        eq(liveClass.status, "scheduled"),
      ),
    )
    .returning();

  return cancelledClass ?? null;
}
