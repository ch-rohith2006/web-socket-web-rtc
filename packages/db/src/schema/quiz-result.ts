
import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

import { studentProfile } from "./student";
import { quiz } from "./quiz";

export const quizResult = pgTable(
  "quiz_result",
  {
    id: text("id").primaryKey(),

    studentId: text("student_id")
      .notNull()
      .references(() => studentProfile.id, {
        onDelete: "cascade",
      }),

    quizId: text("quiz_id")
      .notNull()
      .references(() => quiz.id, {
        onDelete: "cascade",
      }),

    attemptNumber: integer("attempt_number").default(1).notNull(),

    obtainedMarks: integer("obtained_marks").default(0).notNull(),
    totalMarks: integer("total_marks").notNull(),

    percentage: integer("percentage").default(0).notNull(),
    isPassed: boolean("is_passed").default(false).notNull(),

    startedAt: timestamp("started_at").defaultNow().notNull(),
    submittedAt: timestamp("submitted_at"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    // Efficient student quiz-result history
    index("quiz_result_student_created_at_idx").on(
      table.studentId,
      table.createdAt,
    ),

    // Efficient quiz-level result lookup
    index("quiz_result_quiz_id_idx").on(table.quizId),

    // Prevent duplicate attempt numbers for the same student and quiz
    uniqueIndex("quiz_result_attempt_unique").on(
      table.studentId,
      table.quizId,
      table.attemptNumber,
    ),
  ],
);
