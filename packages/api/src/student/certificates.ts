
import { and, desc, eq, ilike, or } from "drizzle-orm";
import type { Database } from "@web-socket-web-rtc/db";
import { certificate } from "@web-socket-web-rtc/db/schema/certificate";

import type {CertificateItem,CertificatesInput,CertificatesResponse,} from "../routers/student/certificates.schema";

type CertificatesDependencies = {
  db: Database;
  studentId: string;
  input: CertificatesInput;
};

// Get all certificates belonging to the logged-in student.
export async function getStudentCertificates({
  db,
  studentId,
  input,
}: CertificatesDependencies): Promise<CertificatesResponse> {
  const { search, category, page, limit } = input;

  // Fetch filtered certificates.
  const rows = await db
    .select({
      id: certificate.id,
      certificateNumber: certificate.certificateNumber,
      courseId: certificate.courseId,
      courseTitle: certificate.courseTitle,
      instructorName: certificate.instructorName,
      category: certificate.category,
      issuedAt: certificate.issuedAt,
      isVerified: certificate.isVerified,
    })
    .from(certificate)
    .where(
      and(
        eq(certificate.studentId, studentId),

        search
          ? or(
              ilike(certificate.courseTitle, `%${search}%`),
              ilike(certificate.instructorName, `%${search}%`),
              ilike(
                certificate.certificateNumber,
                `%${search}%`,
              ),
            )
          : undefined,

        category !== "all"
          ? ilike(certificate.category, category)
          : undefined,
      ),
    )
    .orderBy(desc(certificate.issuedAt));

  // Convert database records into API response items.
  const allCertificates: CertificateItem[] = rows.map((item) => ({
    id: item.id,
    certificateNumber: item.certificateNumber,
    courseId: item.courseId,
    courseTitle: item.courseTitle,
    instructorName: item.instructorName,
    category: item.category,
    issuedAt: item.issuedAt.toISOString(),
    isVerified: item.isVerified,
  }));

  // Fetch all certificates for overview statistics.
  const overviewRows = await db
    .select({
      category: certificate.category,
      isVerified: certificate.isVerified,
    })
    .from(certificate)
    .where(eq(certificate.studentId, studentId));

  const total = overviewRows.length;

  const verified = overviewRows.filter(
    (item) => item.isVerified,
  ).length;

  const learningCategories = new Set(
    overviewRows.map((item) =>
      item.category.trim().toLowerCase(),
    ),
  ).size;

  // Pagination.
  const totalCertificates = allCertificates.length;
  const offset = (page - 1) * limit;

  const paginatedCertificates = allCertificates.slice(
    offset,
    offset + limit,
  );

  return {
    overview: {
      total,
      verified,
      learningCategories,
    },

    certificates: paginatedCertificates,

    pagination: {
      page,
      limit,
      totalCertificates,
      totalPages: Math.ceil(totalCertificates / limit),
    },
  };
}

// Get one certificate belonging to the logged-in student.
export async function getStudentCertificateById({
  db,
  studentId,
  certificateId,
}: {
  db: Database;
  studentId: string;
  certificateId: string;
}): Promise<CertificateItem | null> {
  const [item] = await db
    .select({
      id: certificate.id,
      certificateNumber: certificate.certificateNumber,
      courseId: certificate.courseId,
      courseTitle: certificate.courseTitle,
      instructorName: certificate.instructorName,
      category: certificate.category,
      issuedAt: certificate.issuedAt,
      isVerified: certificate.isVerified,
    })
    .from(certificate)
    .where(
      and(
        eq(certificate.id, certificateId),
        eq(certificate.studentId, studentId),
      ),
    )
    .limit(1);

  if (!item) {
    return null;
  }

  return {
    id: item.id,
    certificateNumber: item.certificateNumber,
    courseId: item.courseId,
    courseTitle: item.courseTitle,
    instructorName: item.instructorName,
    category: item.category,
    issuedAt: item.issuedAt.toISOString(),
    isVerified: item.isVerified,
  };
}
