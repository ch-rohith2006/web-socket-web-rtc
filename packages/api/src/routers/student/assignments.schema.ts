
import { z } from "zod";

export const assignmentsInputSchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(["all", "pending", "submitted", "overdue"]).default("all"),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(50).default(10),
});
export type AssignmentsInput = z.infer<typeof assignmentsInputSchema>;

export type AssignmentStatus =
  | "pending"
  | "submitted"
  | "overdue";

export type AssignmentItem = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  courseTitle: string;
  instructorName: string;
  dueDate: string;
  totalMarks: number;
  marksObtained: number | null;
  status: AssignmentStatus;
  submittedAt: string | null;
  submissionId: string | null;
};
export type AssignmentsResponse = {
  overview: {
    total: number;
    submitted: number;
    pending: number;
    overdue: number;
    completionPercentage: number;
    totalMarksObtained: number;
  };
 assignments: AssignmentItem[];
  pagination: {
    page: number;
    limit: number;
    totalAssignments: number;
    totalPages: number;
  };
};
