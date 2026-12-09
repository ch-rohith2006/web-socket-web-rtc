
import { and, eq } from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";
import { liveClass } from "@web-socket-web-rtc/db/schema/live-class";
import { studentEnrollment } from "@web-socket-web-rtc/db/schema/student";

import {
  createLiveKitRoom,
  getLiveKitRoom,
  removeLiveKitParticipant,
  deleteLiveKitRoom,
} from "../livekit/livekit.service";

import { generateLiveKitToken } from "../livekit/token.service";

// Start a video call for a scheduled class.
// Only the teacher who owns the class can start it.
export async function startVideoCall({
  db,
  teacherId,
  classId,
}: {
  db: Database;
  teacherId: string;
  classId: string;
}) {
  const [liveClassRecord] = await db
    .select()
    .from(liveClass)
    .where(
      and(
        eq(liveClass.id, classId),
        eq(liveClass.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!liveClassRecord) {
    throw new Error("Live class not found.");
  }

  if (liveClassRecord.status !== "scheduled") {
    throw new Error("This class cannot be started.");
  }

  // Create or retrieve the LiveKit room.
  const room = await createLiveKitRoom({
    classId,
    maxParticipants: 100,
  });

  if (!room) {
    throw new Error("Unable to create or retrieve LiveKit room.");
  }

  // Update the class status.
  const now = new Date();

  const [updatedClass] = await db
    .update(liveClass)
    .set({
      status: "live",
      meetingUrl: room.name,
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

  if (!updatedClass) {
    throw new Error("Unable to start live class.");
  }

  // Generate the teacher's access token.
  const access = await generateLiveKitToken({
    userId: teacherId,
    classId,
    role: "teacher",
  });

  return {
    liveClass: updatedClass,
    roomName: room.name,
    serverUrl: access.serverUrl,
    token: access.token,
  };
}

// Join a live class as a student.
export async function joinVideoCall({
  db,
  studentId,
  classId,
  userName,
}: {
  db: Database;
  studentId: string;
  classId: string;
  userName?: string;
}) {
  const [liveClassRecord] = await db
    .select({
      id: liveClass.id,
      courseId: liveClass.courseId,
      title: liveClass.title,
      status: liveClass.status,
    })
    .from(liveClass)
    .where(eq(liveClass.id, classId))
    .limit(1);

  if (!liveClassRecord) {
    throw new Error("Live class not found.");
  }

  if (liveClassRecord.status !== "live") {
    throw new Error("This class is not currently live.");
  }

  // Verify that the student is enrolled in this course.
  // studentId must be the student profile ID here.
  const [enrollment] = await db
    .select({
      id: studentEnrollment.id,
    })
    .from(studentEnrollment)
    .where(
      and(
        eq(studentEnrollment.studentId, studentId),
        eq(studentEnrollment.courseId, liveClassRecord.courseId),
      ),
    )
    .limit(1);

  if (!enrollment) {
    throw new Error("You are not enrolled in this course.");
  }

  // Verify that the LiveKit room exists.
  const room = await getLiveKitRoom(classId);

  if (!room) {
    throw new Error("LiveKit room is not available.");
  }

  // Generate the student's access token.
  // IMPORTANT: userId must be the authenticated user.id,
  // not studentProfile.id.
  const access = await generateLiveKitToken({
    userId: studentId,
    classId,
    role: "student",
    userName,
  });

  return {
    classId,
    classTitle: liveClassRecord.title,
    roomName: room.name,
    serverUrl: access.serverUrl,
    token: access.token,
  };
}

// Remove a participant from a video call.
export async function leaveVideoCall({
  db,
  classId,
  participantId,
}: {
  db: Database;
  classId: string;
  participantId: string;
}) {
  const [liveClassRecord] = await db
    .select({
      id: liveClass.id,
      status: liveClass.status,
    })
    .from(liveClass)
    .where(eq(liveClass.id, classId))
    .limit(1);

  if (!liveClassRecord) {
    throw new Error("Live class not found.");
  }

  if (liveClassRecord.status !== "live") {
    throw new Error("This class is not currently live.");
  }

  return removeLiveKitParticipant({
    classId,
    identity: participantId,
  });
}

// End a video call.
// Only the teacher who owns the class can end it.
export async function endVideoCall({
  db,
  teacherId,
  classId,
}: {
  db: Database;
  teacherId: string;
  classId: string;
}) {
  const [liveClassRecord] = await db
    .select()
    .from(liveClass)
    .where(
      and(
        eq(liveClass.id, classId),
        eq(liveClass.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!liveClassRecord) {
    throw new Error("Live class not found.");
  }

  if (liveClassRecord.status !== "live") {
    throw new Error("This class is not currently live.");
  }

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

  if (!completedClass) {
    throw new Error("Unable to end the video call.");
  }

  // Delete the LiveKit room after completing the class.
  await deleteLiveKitRoom(classId);

  return {
    message: "Video call ended successfully.",
    liveClass: completedClass,
  };
}
