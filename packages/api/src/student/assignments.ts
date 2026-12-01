
import { and, desc, eq, ilike, or } from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";
import { user } from "@web-socket-web-rtc/db/schema/auth";
import { course } from "@web-socket-web-rtc/db/schema/course";
import { enrollment } from "@web-socket-web-rtc/db/schema/enrollments";
import {
  assignment,
  assignmentSubmission,
} from "@web-socket-web-rtc/db/schema/assignment";

import type {
  AssignmentsInput,
  AssignmentsResponse,
  AssignmentItem,
} from "../routers/student/assignments.schema";

type AssignmentsDependencies = {
  db: Database;
  studentId: string;
  input: AssignmentsInput;
};

export async function getStudentAssignments({
  db,
  studentId,
  input,
}: AssignmentsDependencies): Promise<AssignmentsResponse> {
  const { search, status, page, limit } = input;

  const rows = await db
    .select({
      id: assignment.id,
      title: assignment.title,
      description: assignment.description,
      type: assignment.type,
      dueDate: assignment.dueDate,
      totalMarks: assignment.totalMarks,
      courseTitle: course.title,
      instructorName: user.name,
      submissionId: assignmentSubmission.id,
      submittedAt: assignmentSubmission.submittedAt,
      marksObtained: assignmentSubmission.marksObtained,
    })
    .from(assignment)
    .innerJoin(course, eq(assignment.courseId, course.id))
    .innerJoin(user, eq(assignment.teacherId, user.id))
    .innerJoin(
      enrollment,
      and(
        eq(enrollment.courseId, assignment.courseId),
        eq(enrollment.studentId, studentId),
        eq(enrollment.status, "active"),
      ),
    )
    .leftJoin(
      assignmentSubmission,
      and(
        eq(assignmentSubmission.assignmentId, assignment.id),
        eq(assignmentSubmission.studentId, studentId),
      ),
    )
    .where(
      and(
        eq(assignment.isPublished, true),
        search
          ? or(
              ilike(assignment.title, `%${search}%`),
              ilike(course.title, `%${search}%`),
              ilike(user.name, `%${search}%`),
            )
          : undefined,
      ),
    )
    .orderBy(desc(assignment.dueDate));

  // Determine assignment status.
  const now = new Date();

  const allAssignments: AssignmentItem[] = rows.map((item) => {
    let assignmentStatus: AssignmentItem["status"];

    if (item.submittedAt) {
      assignmentStatus = "submitted";
    } else if (item.dueDate && item.dueDate < now) {
      assignmentStatus = "overdue";
    } else {
      assignmentStatus = "pending";
    }

    return {
      id: item.id,
      title: item.title,
      description: item.description,
      type: item.type,
      courseTitle: item.courseTitle,
      instructorName: item.instructorName,
      dueDate: item.dueDate?.toISOString() ?? "",
      totalMarks: item.totalMarks,
      marksObtained: item.marksObtained,
      status: assignmentStatus,
      submittedAt: item.submittedAt?.toISOString() ?? null,
      submissionId: item.submissionId,
    };
  });

  // Calculate overview before applying the status filter.
  const submitted = allAssignments.filter(
    (item) => item.status === "submitted",
  ).length;

  const pending = allAssignments.filter(
    (item) => item.status === "pending",
  ).length;

  const overdue = allAssignments.filter(
    (item) => item.status === "overdue",
  ).length;

  const total = allAssignments.length;

  // Apply status filter.
  const filteredAssignments =
    status === "all"
      ? allAssignments
      : allAssignments.filter((item) => item.status === status);

  // Apply pagination.
  const totalAssignments = filteredAssignments.length;
  const offset = (page - 1) * limit;

  return {
    overview: {
      total,
      submitted,
      pending,
      overdue,
      completionPercentage:
        total === 0 ? 0 : Math.round((submitted / total) * 100),
      totalMarksObtained: allAssignments.reduce(
        (sum, item) => sum + (item.marksObtained ?? 0),
        0,
      ),
    },

    assignments: filteredAssignments.slice(offset, offset + limit),

    pagination: {
      page,
      limit,
      totalAssignments,
      totalPages: Math.ceil(totalAssignments / limit),
    },
  };
}
