
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
} from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";
import {
  quiz,
  quizQuestion,
  quizAnswer,
} from "@web-socket-web-rtc/db/schema/quiz";
import { quizResult } from "@web-socket-web-rtc/db/schema/quiz-result";
import { studentProfile, studentEnrollment } from "@web-socket-web-rtc/db/schema/student";

import type { QuizListInput } from "../routers/student/quiz.schema";

// Get the student profile ID using the authenticated user ID.
export async function getStudentProfileId({
  db,
  userId,
}: {
  db: Database;
  userId: string;
}) {
  const [profile] = await db
    .select({ id: studentProfile.id })
    .from(studentProfile)
    .where(eq(studentProfile.userId, userId))
    .limit(1);

  if (!profile) {
    throw new Error("Student profile not found");
  }

  return profile.id;
}

// Get quizzes belonging to courses the student is enrolled in.
export async function getStudentQuizzes({
  db,
  studentId,
  input,
}: {
  db: Database;
  studentId: string;
  input: QuizListInput;
}) {
  const conditions = [
    eq(studentEnrollment.studentId, studentId),
    eq(quiz.isPublished, true),
  ];

  if (input.search) {
    conditions.push(
      or(
        ilike(quiz.title, `%${input.search}%`),
        ilike(quiz.description, `%${input.search}%`),
      )!,
    );
  }

  const enrolledQuizzes = await db
    .select({
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      totalMarks: quiz.totalMarks,
      durationMinutes: quiz.durationMinutes,
      createdAt: quiz.createdAt,
    })
    .from(quiz)
    .innerJoin(
      studentEnrollment,
      eq(studentEnrollment.courseId, quiz.courseId),
    )
    .where(and(...conditions))
    .orderBy(desc(quiz.createdAt));

  const quizIds = enrolledQuizzes.map((item) => item.id);

  if (quizIds.length === 0) {
    return {
      overview: {
        total: 0,
        upcoming: 0,
        inProgress: 0,
        completed: 0,
        missed: 0,
        averageScore: 0,
      },
      quizzes: [],
      pagination: {
        page: input.page,
        limit: input.limit,
        totalQuizzes: 0,
        totalPages: 0,
      },
    };
  }

  const results = await db
    .select({
      id: quizResult.id,
      quizId: quizResult.quizId,
      percentage: quizResult.percentage,
      isPassed: quizResult.isPassed,
      submittedAt: quizResult.submittedAt,
      createdAt: quizResult.createdAt,
    })
    .from(quizResult)
    .where(
      and(
        eq(quizResult.studentId, studentId),
        inArray(quizResult.quizId, quizIds),
      ),
    )
    .orderBy(desc(quizResult.createdAt));

  // Keep only the latest attempt for each quiz.
  const latestResults = new Map<
    string,
    (typeof results)[number]
  >();

  for (const result of results) {
    if (!latestResults.has(result.quizId)) {
      latestResults.set(result.quizId, result);
    }
  }

  const quizzes = enrolledQuizzes.map((item) => {
    const latestResult = latestResults.get(item.id);

    let status: "upcoming" | "in-progress" | "completed" = "upcoming";

    if (latestResult) {
      status = latestResult.submittedAt
        ? "completed"
        : "in-progress";
    }

    return {
      id: item.id,
      title: item.title,
      description: item.description,
      totalMarks: item.totalMarks,
      durationMinutes: item.durationMinutes,
      status,
      score: latestResult?.percentage ?? null,
      isPassed: latestResult?.isPassed ?? null,
      attemptedAt: latestResult?.createdAt.toISOString() ?? null,
    };
  });

  const completed = quizzes.filter(
    (item) => item.status === "completed",
  );
  const inProgress = quizzes.filter(
    (item) => item.status === "in-progress",
  );
  const upcoming = quizzes.filter(
    (item) => item.status === "upcoming",
  );

  const averageScore =
    completed.length > 0
      ? Math.round(
          completed.reduce(
            (total, item) => total + (item.score ?? 0),
            0,
          ) / completed.length,
        )
      : 0;

  // Apply the requested status filter.
  const filteredQuizzes = quizzes.filter((item) => {
    if (input.status === "all") return true;
    if (input.status === "missed") return false;
    return item.status === input.status;
  });

  const totalQuizzes = filteredQuizzes.length;
  const offset = (input.page - 1) * input.limit;

  return {
    overview: {
      total: quizzes.length,
      upcoming: upcoming.length,
      inProgress: inProgress.length,
      completed: completed.length,
      missed: 0,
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

// Get one published quiz, only if the student is enrolled
// in the course that contains it.
export async function getStudentQuizById({
  db,
  studentId,
  quizId,
}: {
  db: Database;
  studentId: string;
  quizId: string;
}) {
  const [quizItem] = await db
    .select({
      id: quiz.id,
      title: quiz.title,
      description: quiz.description,
      courseId: quiz.courseId,
      totalMarks: quiz.totalMarks,
      passingMarks: quiz.passingMarks,
      durationMinutes: quiz.durationMinutes,
    })
    .from(quiz)
    .innerJoin(
      studentEnrollment,
      eq(studentEnrollment.courseId, quiz.courseId),
    )
    .where(
      and(
        eq(quiz.id, quizId),
        eq(quiz.isPublished, true),
        eq(studentEnrollment.studentId, studentId),
      ),
    )
    .limit(1);

  if (!quizItem) {
    return null;
  }

  const questions = await db
    .select({
      id: quizQuestion.id,
      questionType: quizQuestion.questionType,
      marks: quizQuestion.marks,
    })
    .from(quizQuestion)
    .where(eq(quizQuestion.quizId, quizId))
    .orderBy(quizQuestion.position);

  const questionIds = questions.map((question) => question.id);

  const answers =
    questionIds.length > 0
      ? await db
          .select({
            id: quizAnswer.id,
            quizQuestionId: quizAnswer.quizQuestionId,
            text: quizAnswer.optionText,
          })
          .from(quizAnswer)
          .where(inArray(quizAnswer.quizQuestionId, questionIds))
          .orderBy(quizAnswer.position)
      : [];

  return {
    ...quizItem,
    questions: questions.map((question) => ({
      ...question,
      options: answers
        .filter(
          (answer) => answer.quizQuestionId === question.id,
        )
        .map((answer) => ({
          id: answer.id,
          text: answer.text,
        })),
    })),
  };
}
