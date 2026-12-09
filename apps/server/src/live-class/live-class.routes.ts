
import { Hono } from "hono";
import type { Context } from "hono";

import { auth, db } from "../services";

import {
  createLiveClass,
  getTeacherLiveClasses,
  getLiveClassById,
  updateLiveClass,
  startLiveClass,
  completeLiveClass,
  cancelLiveClass,
} from "./live-class.service";

export const liveClassRoutes = new Hono();

type TeacherResult =
  | { teacherId: string; error?: never }
  | { teacherId?: never; error: Response };

// Authenticate the request and verify teacher role.
async function getTeacher(c: Context): Promise<TeacherResult> {
  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!session?.user) {
    return {
      error: c.json({ message: "Authentication required." }, 401),
    };
  }

  if (session.user.role !== "teacher") {
    return {
      error: c.json(
        { message: "Only teachers can access this route." },
        403,
      ),
    };
  }

  return {
    teacherId: session.user.id,
  };
}

// Create a live class.
liveClassRoutes.post("/", async (c) => {
  const teacher = await getTeacher(c);

  if (teacher.error) return teacher.error;

  try {
    const body = await c.req.json();

    const {
      courseId,
      title,
      description,
      scheduledAt,
      durationMinutes,
    } = body;

    if (
      typeof courseId !== "string" ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof scheduledAt !== "string"
    ) {
      return c.json(
        { message: "Course ID, title and scheduled date are required." },
        400,
      );
    }

    if (
      description !== undefined &&
      description !== null &&
      typeof description !== "string"
    ) {
      return c.json({ message: "Invalid description." }, 400);
    }

    const scheduledDate = new Date(scheduledAt);

    if (Number.isNaN(scheduledDate.getTime())) {
      return c.json({ message: "Invalid scheduled date." }, 400);
    }

    if (
      durationMinutes !== undefined &&
      (!Number.isInteger(durationMinutes) || durationMinutes < 1)
    ) {
      return c.json({ message: "Invalid class duration." }, 400);
    }

    const result = await createLiveClass({
      db,
      teacherId: teacher.teacherId,
      courseId,
      title: title.trim(),
      description,
      scheduledAt: scheduledDate,
      durationMinutes,
    });

    return c.json(
      {
        message: "Live class scheduled successfully.",
        data: result,
      },
      201,
    );
  } catch (error) {
    console.error("Create live class error:", error);

    return c.json(
      { message: "Unable to create live class." },
      500,
    );
  }
});

// Get all classes created by the teacher.
liveClassRoutes.get("/", async (c) => {
  const teacher = await getTeacher(c);

  if (teacher.error) return teacher.error;

  try {
    const result = await getTeacherLiveClasses({
      db,
      teacherId: teacher.teacherId,
    });

    return c.json({ data: result });
  } catch (error) {
    console.error("Get live classes error:", error);

    return c.json(
      { message: "Unable to fetch live classes." },
      500,
    );
  }
});

// Get a specific class.
liveClassRoutes.get("/:classId", async (c) => {
  const teacher = await getTeacher(c);

  if (teacher.error) return teacher.error;

  try {
    const classId = c.req.param("classId");

    const result = await getLiveClassById({
      db,
      classId,
    });

    if (!result || result.teacherId !== teacher.teacherId) {
      return c.json({ message: "Live class not found." }, 404);
    }

    return c.json({ data: result });
  } catch (error) {
    console.error("Get live class error:", error);

    return c.json(
      { message: "Unable to fetch live class." },
      500,
    );
  }
});

// Update a scheduled class.
liveClassRoutes.patch("/:classId", async (c) => {
  const teacher = await getTeacher(c);

  if (teacher.error) return teacher.error;

  try {
    const body = await c.req.json();

    if (
      body.title === undefined &&
      body.description === undefined &&
      body.scheduledAt === undefined &&
      body.durationMinutes === undefined
    ) {
      return c.json(
        { message: "At least one field must be provided." },
        400,
      );
    }

    if (
      body.title !== undefined &&
      (typeof body.title !== "string" || !body.title.trim())
    ) {
      return c.json({ message: "Invalid title." }, 400);
    }

    if (
      body.description !== undefined &&
      body.description !== null &&
      typeof body.description !== "string"
    ) {
      return c.json({ message: "Invalid description." }, 400);
    }

    if (
      body.scheduledAt !== undefined &&
      (
        typeof body.scheduledAt !== "string" ||
        Number.isNaN(new Date(body.scheduledAt).getTime())
      )
    ) {
      return c.json({ message: "Invalid scheduled date." }, 400);
    }

    if (
      body.durationMinutes !== undefined &&
      (!Number.isInteger(body.durationMinutes) || body.durationMinutes < 1)
    ) {
      return c.json({ message: "Invalid class duration." }, 400);
    }

    const result = await updateLiveClass({
      db,
      teacherId: teacher.teacherId,
      classId: c.req.param("classId"),
      title: body.title?.trim(),
      description: body.description,
      scheduledAt: body.scheduledAt
        ? new Date(body.scheduledAt)
        : undefined,
      durationMinutes: body.durationMinutes,
    });

    if (!result) {
      return c.json(
        { message: "Scheduled class not found or cannot be updated." },
        404,
      );
    }

    return c.json({
      message: "Live class updated successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Update live class error:", error);

    return c.json(
      { message: "Unable to update live class." },
      500,
    );
  }
});

// Start a scheduled class.
liveClassRoutes.post("/:classId/start", async (c) => {
  const teacher = await getTeacher(c);

  if (teacher.error) return teacher.error;

  try {
    const result = await startLiveClass({
      db,
      teacherId: teacher.teacherId,
      classId: c.req.param("classId"),
    });

    if (!result) {
      return c.json(
        { message: "Class not found or cannot be started." },
        404,
      );
    }

    return c.json({
      message: "Live class started successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Start live class error:", error);

    return c.json(
      { message: "Unable to start live class." },
      500,
    );
  }
});

// Complete a live class.
liveClassRoutes.post("/:classId/complete", async (c) => {
  const teacher = await getTeacher(c);

  if (teacher.error) return teacher.error;

  try {
    const result = await completeLiveClass({
      db,
      teacherId: teacher.teacherId,
      classId: c.req.param("classId"),
    });

    if (!result) {
      return c.json(
        { message: "Live class not found or is not currently live." },
        404,
      );
    }

    return c.json({
      message: "Live class completed successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Complete live class error:", error);

    return c.json(
      { message: "Unable to complete live class." },
      500,
    );
  }
});

// Cancel a scheduled class.
liveClassRoutes.post("/:classId/cancel", async (c) => {
  const teacher = await getTeacher(c);

  if (teacher.error) return teacher.error;

  try {
    const result = await cancelLiveClass({
      db,
      teacherId: teacher.teacherId,
      classId: c.req.param("classId"),
    });

    if (!result) {
      return c.json(
        { message: "Scheduled class not found or cannot be cancelled." },
        404,
      );
    }

    return c.json({
      message: "Live class cancelled successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Cancel live class error:", error);

    return c.json(
      { message: "Unable to cancel live class." },
      500,
    );
  }
});
