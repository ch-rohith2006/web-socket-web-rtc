
import { z } from "zod";

// Teacher dashboard overview statistics
export const teacherDashboardOverviewSchema = z.object({
  totalStudents: z.number().int().nonnegative(),
  myCourses: z.number().int().nonnegative(),
  activeCourses: z.number().int().nonnegative(),
  liveClasses: z.number().int().nonnegative(),
  scheduledToday: z.number().int().nonnegative(),
  assignments: z.number().int().nonnegative(),
  awaitingReview: z.number().int().nonnegative(),
});

// Teacher's course information
export const teacherDashboardCourseSchema = z.object({
  id: z.string(),
  title: z.string(),
  category: z.string().nullable(),
  studentCount: z.number().int().nonnegative(),
  progressPercentage: z.number().int().min(0).max(100),
});

// Today's teaching schedule
export const teacherDashboardScheduleSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.literal("live_class"),
  startTime: z.date(),
  endTime: z.date(),
  status: z.enum([
    "upcoming",
    "live",
    "completed",
    "cancelled",
  ]),
});

// Recent teacher activities
export const teacherDashboardActivitySchema = z.object({
  id: z.string(),
  type: z.enum([
    "student_enrolled",
    "assignment_submitted",
    "live_class_completed",
  ]),
  title: z.string(),
  description: z.string(),
  createdAt: z.date(),
});

// Complete teacher dashboard response
export const teacherDashboardResponseSchema = z.object({
  overview: teacherDashboardOverviewSchema,
  courses: z.array(teacherDashboardCourseSchema),
  todaySchedule: z.array(teacherDashboardScheduleSchema),
  recentActivity: z.array(teacherDashboardActivitySchema),
});

// TypeScript types
export type TeacherDashboardOverview = z.infer<typeof teacherDashboardOverviewSchema>;
export type TeacherDashboardCourse = z.infer<typeof teacherDashboardCourseSchema>;
export type TeacherDashboardSchedule = z.infer<typeof teacherDashboardScheduleSchema>;
export type TeacherDashboardActivity = z.infer<typeof teacherDashboardActivitySchema>;
export type TeacherDashboardResponse = z.infer<typeof teacherDashboardResponseSchema>;
