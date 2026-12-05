
import { and, desc, eq } from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";
import { quiz } from "@web-socket-web-rtc/db/schema/quiz";
import { quizResult } from "@web-socket-web-rtc/db/schema/quiz-result";

// Get all quiz attempts/results for one student.
export async function getStudentQuizResults({
  db,
  studentId,
}: {
  db: Database;
  studentId: string;
}) {
  const results = await db
    .select({
      id: quizResult.id,
      quizId: quizResult.quizId,
      quizTitle: quiz.title,
      attemptNumber: quizResult.attemptNumber,
      obtainedMarks: quizResult.obtainedMarks,
      totalMarks: quizResult.totalMarks,
      percentage: quizResult.percentage,
      isPassed: quizResult.isPassed,
      startedAt: quizResult.startedAt,
      submittedAt: quizResult.submittedAt,
      createdAt: quizResult.createdAt,
    })
    .from(quizResult)
    .innerJoin(quiz, eq(quizResult.quizId, quiz.id))
    .where(eq(quizResult.studentId, studentId))
    .orderBy(desc(quizResult.createdAt));

  return results;
}

// Get one result, ensuring it belongs to the logged-in student.
export async function getStudentQuizResultById({
  db,
  studentId,
  resultId,
}: {
  db: Database;
  studentId: string;
  resultId: string;
}) {
  const [result] = await db
    .select({
      id: quizResult.id,
      quizId: quizResult.quizId,
      quizTitle: quiz.title,
      attemptNumber: quizResult.attemptNumber,
      obtainedMarks: quizResult.obtainedMarks,
      totalMarks: quizResult.totalMarks,
      percentage: quizResult.percentage,
      isPassed: quizResult.isPassed,
      startedAt: quizResult.startedAt,
      submittedAt: quizResult.submittedAt,
      createdAt: quizResult.createdAt,
    })
    .from(quizResult)
    .innerJoin(quiz, eq(quizResult.quizId, quiz.id))
    .where(
      and(
        eq(quizResult.id, resultId),
        eq(quizResult.studentId, studentId),
      ),
    )
    .limit(1);

  return result ?? null;
}

// Get all attempts for one quiz, ensuring they belong to the student.
export async function getStudentQuizAttempts({
  db,
  studentId,
  quizId,
}: {
  db: Database;
  studentId: string;
  quizId: string;
}) {
  const attempts = await db
    .select({
      id: quizResult.id,
      quizId: quizResult.quizId,
      quizTitle: quiz.title,
      attemptNumber: quizResult.attemptNumber,
      obtainedMarks: quizResult.obtainedMarks,
      totalMarks: quizResult.totalMarks,
      percentage: quizResult.percentage,
      isPassed: quizResult.isPassed,
      startedAt: quizResult.startedAt,
      submittedAt: quizResult.submittedAt,
      createdAt: quizResult.createdAt,
    })
    .from(quizResult)
    .innerJoin(quiz, eq(quizResult.quizId, quiz.id))
    .where(
      and(
        eq(quizResult.studentId, studentId),
        eq(quizResult.quizId, quizId),
      ),
    )
    .orderBy(desc(quizResult.attemptNumber));

  return attempts;
}
