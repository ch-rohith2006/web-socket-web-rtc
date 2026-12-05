
import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNull,
  lt,
  ne,
  or,
} from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";

import { assignment } from "@web-socket-web-rtc/db/schema/assignment";

import { assignmentSubmission } from "@web-socket-web-rtc/db/schema/assignment";

import { course } from "@web-socket-web-rtc/db/schema/course";

import {
  studentEnrollment,
} from "@web-socket-web-rtc/db/schema/student";

import { user } from "@web-socket-web-rtc/db/schema/auth";

import type {
  TeacherAssignmentsInput,
  TeacherAssignmentCreateInput,
  TeacherAssignmentUpdateInput,
} from "../routers/teacher/assignments.schema";

// Error when grading marks exceed assignment total marks.
export class AssignmentMarksExceededError extends Error {
  constructor() {
    super("Obtained marks cannot exceed assignment total marks.");
    this.name = "AssignmentMarksExceededError";
  }
}

// Determine assignment status from publication and due date.
function getAssignmentStatus({
  isPublished,
  dueDate,
  now = new Date(),
}: {
  isPublished: boolean;
  dueDate: Date | null;
  now?: Date;
}) {
  if (!isPublished) {
    return "draft" as const;
  }

  if (dueDate && dueDate.getTime() < now.getTime()) {
    return "completed" as const;
  }

  return "active" as const;
}

// Get student and submission metrics for assignments.
async function getAssignmentMetrics({
  db,
  assignmentIds,
}: {
  db: Database;
  assignmentIds: string[];
}) {
  const metrics = new Map<
    string,
    {
      studentCount: number;
      submittedCount: number;
      gradedCount: number;
      pendingGrading: number;
      submissionRate: number;
    }
  >();

  if (assignmentIds.length === 0) {
    return metrics;
  }

  const [enrollmentRows, submissionRows] = await Promise.all([
    // Get students enrolled in the assignment's course.
    db
      .select({
        assignmentId: assignment.id,
        studentId: studentEnrollment.studentId,
      })
      .from(assignment)
      .innerJoin(
        studentEnrollment,
        eq(assignment.courseId, studentEnrollment.courseId),
      )
      .where(
        and(
          inArray(assignment.id, assignmentIds),
          ne(studentEnrollment.status, "cancelled"),
        ),
      ),

    // Get submissions belonging to these assignments.
    db
      .select({
        assignmentId: assignmentSubmission.assignmentId,
        status: assignmentSubmission.status,
      })
      .from(assignmentSubmission)
      .where(
        inArray(
          assignmentSubmission.assignmentId,
          assignmentIds,
        ),
      ),
  ]);

  const studentsByAssignment = new Map<string, Set<string>>();

  for (const item of enrollmentRows) {
    if (!studentsByAssignment.has(item.assignmentId)) {
      studentsByAssignment.set(item.assignmentId, new Set());
    }

    studentsByAssignment
      .get(item.assignmentId)!
      .add(item.studentId);
  }

  const submissionsByAssignment = new Map<
    string,
    {
      submitted: number;
      graded: number;
    }
  >();

  for (const item of submissionRows) {
    const existing = submissionsByAssignment.get(
      item.assignmentId,
    ) ?? {
      submitted: 0,
      graded: 0,
    };

    existing.submitted += 1;

    if (item.status === "graded") {
      existing.graded += 1;
    }

    submissionsByAssignment.set(item.assignmentId, existing);
  }

  for (const assignmentId of assignmentIds) {
    const studentCount =
      studentsByAssignment.get(assignmentId)?.size ?? 0;

    const submissionData =
      submissionsByAssignment.get(assignmentId) ?? {
        submitted: 0,
        graded: 0,
      };

    const pendingGrading =
      submissionData.submitted - submissionData.graded;

    const submissionRate =
      studentCount > 0
        ? Math.min(
            100,
            Math.round(
              (submissionData.submitted / studentCount) * 100,
            ),
          )
        : 0;

    metrics.set(assignmentId, {
      studentCount,
      submittedCount: submissionData.submitted,
      gradedCount: submissionData.graded,
      pendingGrading,
      submissionRate,
    });
  }

  return metrics;
}

// Get one assignment belonging to the teacher.
export async function getTeacherAssignmentById({
  db,
  teacherId,
  assignmentId,
}: {
  db: Database;
  teacherId: string;
  assignmentId: string;
}) {
  const [assignmentRow] = await db
    .select({
      id: assignment.id,
      courseId: assignment.courseId,
      courseTitle: course.title,
      title: assignment.title,
      description: assignment.description,
      attachmentUrl: assignment.attachmentUrl,
      type: assignment.type,
      totalMarks: assignment.totalMarks,
      dueDate: assignment.dueDate,
      isPublished: assignment.isPublished,
      createdAt: assignment.createdAt,
      updatedAt: assignment.updatedAt,
    })
    .from(assignment)
    .innerJoin(
      course,
      eq(assignment.courseId, course.id),
    )
    .where(
      and(
        eq(assignment.id, assignmentId),
        eq(assignment.teacherId, teacherId),
        eq(course.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!assignmentRow) {
    return null;
  }

  const metrics = await getAssignmentMetrics({
    db,
    assignmentIds: [assignmentRow.id],
  });

  const assignmentMetric = metrics.get(assignmentRow.id)!;

  return {
    ...assignmentRow,

    status: getAssignmentStatus({
      isPublished: assignmentRow.isPublished,
      dueDate: assignmentRow.dueDate,
    }),

    ...assignmentMetric,
  };
}

// Get assignments with search, status filters and pagination.
export async function getTeacherAssignments({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherAssignmentsInput;
}) {
  const now = new Date();

  // Base condition: assignments owned by the teacher.
  const conditions = [
    eq(assignment.teacherId, teacherId),
    eq(course.teacherId, teacherId),
  ];

  if (input.search) {
    const searchCondition = or(
      ilike(assignment.title, `%${input.search}%`),
      ilike(assignment.description, `%${input.search}%`),
      ilike(course.title, `%${input.search}%`),
    );

    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }

  if (input.status === "draft") {
    conditions.push(eq(assignment.isPublished, false));
  }

  if (input.status === "active") {
    conditions.push(
      and(
        eq(assignment.isPublished, true),
        or(
          isNull(assignment.dueDate),
          gte(assignment.dueDate, now),
        )!,
      )!,
    );
  }

  if (input.status === "completed") {
    conditions.push(
      and(
        eq(assignment.isPublished, true),
        lt(assignment.dueDate, now),
      )!,
    );
  }

  const whereCondition = and(...conditions);
  const offset = (input.page - 1) * input.limit;

  // Fetch overview statistics and filtered assignments.
  const [
    totalAssignmentsResult,
    filteredCountResult,
    totalSubmissionsResult,
    pendingGradingResult,
    gradedSubmissionsResult,
    assignmentRows,
  ] = await Promise.all([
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
      .from(assignment)
      .innerJoin(
        course,
        eq(assignment.courseId, course.id),
      )
      .where(whereCondition),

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
          eq(assignmentSubmission.status, "graded"),
        ),
      ),

    db
      .select({
        id: assignment.id,
        courseId: assignment.courseId,
        courseTitle: course.title,
        title: assignment.title,
        description: assignment.description,
        attachmentUrl: assignment.attachmentUrl,
        type: assignment.type,
        totalMarks: assignment.totalMarks,
        dueDate: assignment.dueDate,
        isPublished: assignment.isPublished,
        createdAt: assignment.createdAt,
        updatedAt: assignment.updatedAt,
      })
      .from(assignment)
      .innerJoin(
        course,
        eq(assignment.courseId, course.id),
      )
      .where(whereCondition)
      .orderBy(desc(assignment.createdAt))
      .limit(input.limit)
      .offset(offset),
  ]);

  const metrics = await getAssignmentMetrics({
    db,
    assignmentIds: assignmentRows.map((item) => item.id),
  });

  const filteredTotal = filteredCountResult[0]?.total ?? 0;

  return {
    overview: {
      totalAssignments:
        totalAssignmentsResult[0]?.total ?? 0,

      totalSubmissions:
        totalSubmissionsResult[0]?.total ?? 0,

      pendingGrading:
        pendingGradingResult[0]?.total ?? 0,

      gradedSubmissions:
        gradedSubmissionsResult[0]?.total ?? 0,
    },

    assignments: assignmentRows.map((item) => ({
      ...item,

      status: getAssignmentStatus({
        isPublished: item.isPublished,
        dueDate: item.dueDate,
        now,
      }),

      ...metrics.get(item.id)!,
    })),

    pagination: {
      page: input.page,
      limit: input.limit,
      totalAssignments: filteredTotal,
      totalPages: Math.ceil(filteredTotal / input.limit),
    },
  };
}

// CREATE: Create assignment.
export async function createTeacherAssignment({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherAssignmentCreateInput;
}) {
  // Confirm that the course belongs to this teacher.
  const [ownedCourse] = await db
    .select({
      id: course.id,
    })
    .from(course)
    .where(
      and(
        eq(course.id, input.courseId),
        eq(course.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!ownedCourse) {
    return null;
  }

  const [createdAssignment] = await db
    .insert(assignment)
    .values({
      id: crypto.randomUUID(),
      courseId: input.courseId,
      teacherId,
      title: input.title,
      description: input.description ?? null,
      attachmentUrl: input.attachmentUrl ?? null,
      type: input.type,
      totalMarks: input.totalMarks,
      dueDate: input.dueDate ?? null,
      isPublished: input.isPublished,
    })
    .returning({
      id: assignment.id,
    });

  if (!createdAssignment) {
    throw new Error("Assignment creation failed.");
  }

  return getTeacherAssignmentById({
    db,
    teacherId,
    assignmentId: createdAssignment.id,
  });
}

// UPDATE: Update an existing assignment.
export async function updateTeacherAssignment({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherAssignmentUpdateInput;
}) {
  const [existingAssignment] = await db
    .select({
      id: assignment.id,
    })
    .from(assignment)
    .where(
      and(
        eq(assignment.id, input.assignmentId),
        eq(assignment.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!existingAssignment) {
    return null;
  }

  // If changing the course, verify its ownership.
  if (input.courseId !== undefined) {
    const [ownedCourse] = await db
      .select({
        id: course.id,
      })
      .from(course)
      .where(
        and(
          eq(course.id, input.courseId),
          eq(course.teacherId, teacherId),
        ),
      )
      .limit(1);

    if (!ownedCourse) {
      return null;
    }
  }

  const updateData: Partial<typeof assignment.$inferInsert> = {};

  if (input.courseId !== undefined) {
    updateData.courseId = input.courseId;
  }

  if (input.title !== undefined) {
    updateData.title = input.title;
  }

  if (input.description !== undefined) {
    updateData.description = input.description;
  }

  if (input.attachmentUrl !== undefined) {
    updateData.attachmentUrl = input.attachmentUrl;
  }

  if (input.type !== undefined) {
    updateData.type = input.type;
  }

  if (input.totalMarks !== undefined) {
    updateData.totalMarks = input.totalMarks;
  }

  if (input.dueDate !== undefined) {
    updateData.dueDate = input.dueDate;
  }

  if (input.isPublished !== undefined) {
    updateData.isPublished = input.isPublished;
  }

  const [updatedAssignment] = await db
    .update(assignment)
    .set({
      ...updateData,
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(assignment.id, input.assignmentId),
        eq(assignment.teacherId, teacherId),
      ),
    )
    .returning({
      id: assignment.id,
    });

  if (!updatedAssignment) {
    return null;
  }

  return getTeacherAssignmentById({
    db,
    teacherId,
    assignmentId: updatedAssignment.id,
  });
}

// DELETE: Delete an assignment.
export async function deleteTeacherAssignment({
  db,
  teacherId,
  assignmentId,
}: {
  db: Database;
  teacherId: string;
  assignmentId: string;
}) {
  const [deletedAssignment] = await db
    .delete(assignment)
    .where(
      and(
        eq(assignment.id, assignmentId),
        eq(assignment.teacherId, teacherId),
      ),
    )
    .returning({
      id: assignment.id,
    });

  return deletedAssignment ?? null;
}

// Get submissions for assignments owned by the teacher.
export async function getTeacherAssignmentSubmissions({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: {
    assignmentId?: string;
    status: "all" | "submitted" | "graded" | "late" | "resubmitted";
    page: number;
    limit: number;
  };
}) {
  const conditions = [eq(assignment.teacherId, teacherId)];

  if (input.assignmentId) {
    conditions.push(eq(assignment.id, input.assignmentId));
  }

  if (input.status !== "all") {
    conditions.push(eq(assignmentSubmission.status, input.status));
  }

  const whereCondition = and(...conditions);
  const offset = (input.page - 1) * input.limit;

  const [submissionRows, totalResult] = await Promise.all([
    db
      .select({
        id: assignmentSubmission.id,
        assignmentId: assignment.id,
        assignmentTitle: assignment.title,
        studentId: assignmentSubmission.studentId,
        studentName: user.name,
        studentEmail: user.email,
        submissionText: assignmentSubmission.submissionText,
        submissionUrl: assignmentSubmission.submissionUrl,
        submittedAt: assignmentSubmission.submittedAt,
        marksObtained: assignmentSubmission.marksObtained,
        totalMarks: assignment.totalMarks,
        feedback: assignmentSubmission.feedback,
        status: assignmentSubmission.status,
        gradedAt: assignmentSubmission.gradedAt,
      })
      .from(assignmentSubmission)
      .innerJoin(
        assignment,
        eq(
          assignmentSubmission.assignmentId,
          assignment.id,
        ),
      )
      .innerJoin(
        user,
        eq(assignmentSubmission.studentId, user.id),
      )
      .where(whereCondition)
      .orderBy(desc(assignmentSubmission.submittedAt))
      .limit(input.limit)
      .offset(offset),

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
      .where(whereCondition),
  ]);

  const totalSubmissions = totalResult[0]?.total ?? 0;

  return {
    submissions: submissionRows,

    pagination: {
      page: input.page,
      limit: input.limit,
      totalSubmissions,
      totalPages: Math.ceil(totalSubmissions / input.limit),
    },
  };
}

// Grade a student submission.
export async function gradeTeacherAssignmentSubmission({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: {
    submissionId: string;
    marksObtained: number;
    feedback?: string | null;
  };
}) {
  // Verify that the submission belongs to an assignment
  // owned by this teacher.
  const [submission] = await db
    .select({
      id: assignmentSubmission.id,
      totalMarks: assignment.totalMarks,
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
        eq(assignmentSubmission.id, input.submissionId),
        eq(assignment.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!submission) {
    return null;
  }

  if (input.marksObtained > submission.totalMarks) {
    throw new AssignmentMarksExceededError();
  }

  const updateData: Partial<
    typeof assignmentSubmission.$inferInsert
  > = {
    marksObtained: input.marksObtained,
    status: "graded",
    gradedAt: new Date(),
    updatedAt: new Date(),
  };

  if (input.feedback !== undefined) {
    updateData.feedback = input.feedback;
  }

  const [gradedSubmission] = await db
    .update(assignmentSubmission)
    .set(updateData)
    .where(eq(assignmentSubmission.id, input.submissionId))
    .returning({
      id: assignmentSubmission.id,
      marksObtained: assignmentSubmission.marksObtained,
      feedback: assignmentSubmission.feedback,
      status: assignmentSubmission.status,
      gradedAt: assignmentSubmission.gradedAt,
    });

  return gradedSubmission ?? null;
}
