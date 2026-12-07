
import {
  and,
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
  quiz,
  quizQuestion,
  quizAnswer,
} from "@web-socket-web-rtc/db/schema/quiz";

import { quizResult } from "@web-socket-web-rtc/db/schema/quiz-result";

import { studentEnrollment } from "@web-socket-web-rtc/db/schema/student";

import type {
  TeacherQuizzesInput,
  TeacherQuizCreateInput,
  TeacherQuizUpdateInput,
} from "../routers/teacher/quiz.schema";

// Invalid quiz marks configuration.
export class QuizMarksValidationError extends Error {
  constructor() {
    super("Passing marks cannot exceed total marks.");
    this.name = "QuizMarksValidationError";
  }
}

// Quiz statistics for one quiz.
type QuizMetrics = {
  questionCount: number;
  studentAttempts: number;
  totalStudents: number;
  averageScore: number | null;
  completionRate: number;
  totalAttempts: number;
};

// Quiz status is derived from publication and student completion.
function getQuizStatus({
  isPublished,
  studentAttempts,
  totalStudents,
}: {
  isPublished: boolean;
  studentAttempts: number;
  totalStudents: number;
}) {
  if (!isPublished) {
    return "draft" as const;
  }

  if (
    totalStudents > 0 &&
    studentAttempts >= totalStudents
  ) {
    return "completed" as const;
  }

  return "published" as const;
}

// Calculate metrics for multiple quizzes.
async function getTeacherQuizMetrics({
  db,
  quizRows,
}: {
  db: Database;
  quizRows: {
    id: string;
    courseId: string;
  }[];
}) {
  const metrics = new Map<string, QuizMetrics>();

  const quizIds = quizRows.map((item) => item.id);

  if (quizIds.length === 0) {
    return metrics;
  }

  const courseIds = [
    ...new Set(quizRows.map((item) => item.courseId)),
  ];

  // Retrieve question counts.
  const questionRows = await db
    .select({
      quizId: quizQuestion.quizId,
    })
    .from(quizQuestion)
    .where(inArray(quizQuestion.quizId, quizIds));

  const questionCounts = new Map<string, number>();

  for (const item of questionRows) {
    questionCounts.set(
      item.quizId,
      (questionCounts.get(item.quizId) ?? 0) + 1,
    );
  }

  // Retrieve enrolled students for the courses containing these quizzes.
  const enrollmentRows = await db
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

  for (const item of enrollmentRows) {
    if (!studentsByCourse.has(item.courseId)) {
      studentsByCourse.set(item.courseId, new Set());
    }

    studentsByCourse
      .get(item.courseId)!
      .add(item.studentId);
  }

  // Retrieve all attempts for the teacher's quizzes.
  const resultRows = await db
    .select({
      quizId: quizResult.quizId,
      studentId: quizResult.studentId,
      percentage: quizResult.percentage,
      submittedAt: quizResult.submittedAt,
    })
    .from(quizResult)
    .where(inArray(quizResult.quizId, quizIds));

  const resultsByQuiz = new Map<
    string,
    typeof resultRows
  >();

  for (const item of resultRows) {
    if (!resultsByQuiz.has(item.quizId)) {
      resultsByQuiz.set(item.quizId, []);
    }

    resultsByQuiz.get(item.quizId)!.push(item);
  }

  // Calculate metrics for each quiz.
  for (const item of quizRows) {
    const enrolledStudents =
      studentsByCourse.get(item.courseId) ?? new Set<string>();

    const results = resultsByQuiz.get(item.id) ?? [];

    // Count distinct students with at least one submitted attempt.
    const submittedStudentIds = new Set(
      results
        .filter((result) => result.submittedAt !== null)
        .map((result) => result.studentId),
    );

    // Average score across submitted attempts.
    const submittedResults = results.filter(
      (result) => result.submittedAt !== null,
    );

    const averageScore =
      submittedResults.length > 0
        ? Math.round(
            submittedResults.reduce(
              (total, result) => total + result.percentage,
              0,
            ) / submittedResults.length,
          )
        : null;

    const totalStudents = enrolledStudents.size;
    const studentAttempts = submittedStudentIds.size;

    const completionRate =
      totalStudents > 0
        ? Math.min(
            100,
            Math.round(
              (studentAttempts / totalStudents) * 100,
            ),
          )
        : 0;

    metrics.set(item.id, {
      questionCount: questionCounts.get(item.id) ?? 0,
      studentAttempts,
      totalStudents,
      averageScore,
      completionRate,
      totalAttempts: results.length,
    });
  }

  return metrics;
}

// Format one quiz for the teacher dashboard.
function buildTeacherQuizItem({
  item,
  metrics,
}: {
  item: {
    id: string;
    courseId: string;
    courseTitle: string;
    title: string;
    description: string | null;
    totalMarks: number;
    passingMarks: number;
    durationMinutes: number | null;
    isPublished: boolean;
    createdAt: Date;
    updatedAt: Date;
  };
  metrics: QuizMetrics;
}) {
  return {
    ...item,

    status: getQuizStatus({
      isPublished: item.isPublished,
      studentAttempts: metrics.studentAttempts,
      totalStudents: metrics.totalStudents,
    }),

    questionCount: metrics.questionCount,
    studentAttempts: metrics.studentAttempts,
    totalStudents: metrics.totalStudents,
    averageScore: metrics.averageScore,
    completionRate: metrics.completionRate,
    totalAttempts: metrics.totalAttempts,
  };
}
// READ: Get all quizzes belonging to the teacher.
export async function getTeacherQuizzes({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherQuizzesInput;
}) {
  // Fetch quizzes through teacher-owned courses.
  const quizRows = await db
    .select({
      id: quiz.id,
      courseId: quiz.courseId,
      courseTitle: course.title,
      title: quiz.title,
      description: quiz.description,
      totalMarks: quiz.totalMarks,
      passingMarks: quiz.passingMarks,
      durationMinutes: quiz.durationMinutes,
      isPublished: quiz.isPublished,
      createdAt: quiz.createdAt,
      updatedAt: quiz.updatedAt,
    })
    .from(quiz)
    .innerJoin(
      course,
      eq(quiz.courseId, course.id),
    )
    .where(eq(course.teacherId, teacherId))
    .orderBy(desc(quiz.createdAt));

  const metrics = await getTeacherQuizMetrics({
    db,
    quizRows,
  });

  const allQuizzes = quizRows.map((item) =>
    buildTeacherQuizItem({
      item,
      metrics: metrics.get(item.id)!,
    }),
  );

  // Overview statistics are calculated across all teacher quizzes.
  const totalAttempts = allQuizzes.reduce(
    (total, item) => total + item.totalAttempts,
    0,
  );

  const publishedQuizzes = allQuizzes.filter(
    (item) => item.isPublished,
  ).length;

  const allScores = allQuizzes
    .map((item) => {
      const quizMetrics = metrics.get(item.id)!;

      return quizMetrics.averageScore === null
        ? null
        : {
            score: quizMetrics.averageScore,
            attempts: allQuizzes.find(
              (quizItem) => quizItem.id === item.id,
            )?.studentAttempts ?? 0,
          };
    })
    .filter(
      (item): item is { score: number; attempts: number } =>
        item !== null,
    );

  // Calculate global average using submitted attempt counts.
  const submittedResultRows = allQuizzes
    .map((item) => ({
      quizId: item.id,
      metrics: metrics.get(item.id)!,
    }))
    .filter((item) => item.metrics.averageScore !== null);

  const submittedAttemptCount = submittedResultRows.reduce(
    (total, item) => {
      // Each metric's average is based on submitted attempts.
      return total + item.metrics.studentAttempts;
    },
    0,
  );

  const averageScore =
    allScores.length > 0
      ? submittedAttemptCount > 0
        ? Math.round(
            allScores.reduce(
              (total, item) =>
                total + item.score * item.attempts,
              0,
            ) / submittedAttemptCount,
          )
        : Math.round(
            allScores.reduce(
              (total, item) => total + item.score,
              0,
            ) / allScores.length,
          )
      : null;

  // Search quizzes.
  let filteredQuizzes = allQuizzes;

  if (input.search) {
    const search = input.search.toLowerCase();

    filteredQuizzes = filteredQuizzes.filter(
      (item) =>
        item.title.toLowerCase().includes(search) ||
        (item.description?.toLowerCase().includes(search) ?? false) ||
        item.courseTitle.toLowerCase().includes(search),
    );
  }

  // Apply status filter.
  if (input.status !== "all") {
    filteredQuizzes = filteredQuizzes.filter(
      (item) => item.status === input.status,
    );
  }

  const totalQuizzes = filteredQuizzes.length;
  const offset = (input.page - 1) * input.limit;

  return {
    overview: {
      totalQuizzes: quizRows.length,
      publishedQuizzes,
      totalAttempts,
      averageScore,
    },

    quizzes: filteredQuizzes.slice(
      offset,
      offset + input.limit,
    ),

    pagination: {
      page: input.page,
      limit: input.limit,
      totalQuizzes,
      totalPages: Math.ceil(totalQuizzes / input.limit),
    },
  };
}

// READ: Get one quiz and its questions/options.
export async function getTeacherQuizById({
  db,
  teacherId,
  quizId,
}: {
  db: Database;
  teacherId: string;
  quizId: string;
}) {
  const [quizRow] = await db
    .select({
      id: quiz.id,
      courseId: quiz.courseId,
      courseTitle: course.title,
      title: quiz.title,
      description: quiz.description,
      totalMarks: quiz.totalMarks,
      passingMarks: quiz.passingMarks,
      durationMinutes: quiz.durationMinutes,
      isPublished: quiz.isPublished,
      createdAt: quiz.createdAt,
      updatedAt: quiz.updatedAt,
    })
    .from(quiz)
    .innerJoin(
      course,
      eq(quiz.courseId, course.id),
    )
    .where(
      and(
        eq(quiz.id, quizId),
        eq(course.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!quizRow) {
    return null;
  }

  const [metrics] = [
    await getTeacherQuizMetrics({
      db,
      quizRows: [quizRow],
    }),
  ];

  const quizMetrics = metrics.get(quizRow.id)!;

  // Get ordered questions.
  const questionRows = await db
    .select({
      id: quizQuestion.id,
      questionType: quizQuestion.questionType,
      marks: quizQuestion.marks,
      position: quizQuestion.position,
    })
    .from(quizQuestion)
    .where(eq(quizQuestion.quizId, quizId))
    .orderBy(quizQuestion.position);

  const questionIds = questionRows.map((item) => item.id);

  // Get answer options.
  const answerRows = questionIds.length > 0
    ? await db
        .select({
          id: quizAnswer.id,
          quizQuestionId: quizAnswer.quizQuestionId,
          text: quizAnswer.optionText,
          isCorrect: quizAnswer.isCorrect,
          position: quizAnswer.position,
        })
        .from(quizAnswer)
        .where(inArray(quizAnswer.quizQuestionId, questionIds))
        .orderBy(quizAnswer.position)
    : [];

  const answersByQuestion = new Map<
    string,
    typeof answerRows
  >();

  for (const answer of answerRows) {
    if (!answersByQuestion.has(answer.quizQuestionId)) {
      answersByQuestion.set(answer.quizQuestionId, []);
    }

    answersByQuestion
      .get(answer.quizQuestionId)!
      .push(answer);
  }

  const item = buildTeacherQuizItem({
    item: quizRow,
    metrics: quizMetrics,
  });

  return {
    ...item,

    questions: questionRows.map((question) => ({
      id: question.id,
      questionType: question.questionType,
      marks: question.marks,
      position: question.position,

      options: (
        answersByQuestion.get(question.id) ?? []
      ).map((answer) => ({
        id: answer.id,
        text: answer.text,
        isCorrect: answer.isCorrect,
        position: answer.position,
      })),
    })),
  };
}

// CREATE: Create quiz metadata.
export async function createTeacherQuiz({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherQuizCreateInput;
}) {
  // Verify that the selected course belongs to this teacher.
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

  const [createdQuiz] = await db
    .insert(quiz)
    .values({
      id: crypto.randomUUID(),
      courseId: input.courseId,
      title: input.title,
      description: input.description ?? null,
      totalMarks: input.totalMarks,
      passingMarks: input.passingMarks,
      durationMinutes: input.durationMinutes ?? null,
      isPublished: input.isPublished,
    })
    .returning({
      id: quiz.id,
    });

  if (!createdQuiz) {
    throw new Error("Quiz creation failed.");
  }

  return getTeacherQuizById({
    db,
    teacherId,
    quizId: createdQuiz.id,
  });
}

// UPDATE: Update quiz metadata.
export async function updateTeacherQuiz({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: TeacherQuizUpdateInput;
}) {
  const [existingQuiz] = await db
    .select({
      id: quiz.id,
      courseId: quiz.courseId,
      totalMarks: quiz.totalMarks,
      passingMarks: quiz.passingMarks,
    })
    .from(quiz)
    .innerJoin(
      course,
      eq(quiz.courseId, course.id),
    )
    .where(
      and(
        eq(quiz.id, input.quizId),
        eq(course.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!existingQuiz) {
    return null;
  }

  // Verify new course ownership when changing courses.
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

  const nextTotalMarks =
    input.totalMarks ?? existingQuiz.totalMarks;

  const nextPassingMarks =
    input.passingMarks ?? existingQuiz.passingMarks;

  if (nextPassingMarks > nextTotalMarks) {
    throw new QuizMarksValidationError();
  }

  const updateData: Partial<typeof quiz.$inferInsert> = {};

  if (input.courseId !== undefined) {
    updateData.courseId = input.courseId;
  }

  if (input.title !== undefined) {
    updateData.title = input.title;
  }

  if (input.description !== undefined) {
    updateData.description = input.description;
  }

  if (input.totalMarks !== undefined) {
    updateData.totalMarks = input.totalMarks;
  }

  if (input.passingMarks !== undefined) {
    updateData.passingMarks = input.passingMarks;
  }

  if (input.durationMinutes !== undefined) {
    updateData.durationMinutes = input.durationMinutes;
  }

  if (input.isPublished !== undefined) {
    updateData.isPublished = input.isPublished;
  }

  const [updatedQuiz] = await db
    .update(quiz)
    .set({
      ...updateData,
      updatedAt: new Date(),
    })
    .where(eq(quiz.id, input.quizId))
    .returning({
      id: quiz.id,
    });

  if (!updatedQuiz) {
    return null;
  }

  return getTeacherQuizById({
    db,
    teacherId,
    quizId: updatedQuiz.id,
  });
}

// DELETE: Delete quiz.
export async function deleteTeacherQuiz({
  db,
  teacherId,
  quizId,
}: {
  db: Database;
  teacherId: string;
  quizId: string;
}) {
  // Confirm ownership before deleting.
  const [ownedQuiz] = await db
    .select({
      id: quiz.id,
    })
    .from(quiz)
    .innerJoin(
      course,
      eq(quiz.courseId, course.id),
    )
    .where(
      and(
        eq(quiz.id, quizId),
        eq(course.teacherId, teacherId),
      ),
    )
    .limit(1);

  if (!ownedQuiz) {
    return null;
  }

  const [deletedQuiz] = await db
    .delete(quiz)
    .where(eq(quiz.id, quizId))
    .returning({
      id: quiz.id,
    });

  return deletedQuiz ?? null;
}
