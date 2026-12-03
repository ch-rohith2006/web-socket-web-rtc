
import { z } from "zod";

// Search, category filter, and pagination input.
export const certificatesInputSchema = z.object({
  search: z.string().trim().optional(),

  category: z
    .enum(["all", "development", "programming", "design", "other"])
    .default("all"),

  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(50).default(10),
});
// Input for viewing a single certificate.
export const certificateDetailInputSchema = z.object({
  certificateId: z.string().min(1, "Certificate ID is required"),
});
// Inferred input types.
export type CertificatesInput = z.infer<
  typeof certificatesInputSchema
>;
export type CertificateDetailInput = z.infer<
  typeof certificateDetailInputSchema
>;
// Certificate status and details returned to the frontend.
export type CertificateItem = {
  id: string;
  certificateNumber: string;
  courseId: string;
  courseTitle: string;
  instructorName: string;
  category: string;
  issuedAt: string;
  isVerified: boolean;
};
// Overview cards and certificate list response.
export type CertificatesResponse = {
  overview: {
    total: number;
    verified: number;
    learningCategories: number;
  };
  certificates: CertificateItem[];
  pagination: {
    page: number;
    limit: number;
    totalCertificates: number;
    totalPages: number;
  };
};
