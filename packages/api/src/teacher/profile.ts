
import { and, desc, eq } from "drizzle-orm";
import type { Database } from "@web-socket-web-rtc/db";

import { user } from "@web-socket-web-rtc/db/schema/auth";
import {
  teacherProfile,
  teacherEducation,
  teacherExperience,
  teacherCertification,
} from "@web-socket-web-rtc/db/schema/teacher";

type TeacherProfileInput = {
  name: string;
  phone?: string | null;
  bio?: string | null;
  profileImage?: string | null;
  designation?: string | null;
  specialization?: string | null;
  experienceYears?: number;
};

export async function getTeacherProfile({
  db,
  userId,
}: {
  db: Database;
  userId: string;
}) {
  const [result] = await db
    .select({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      teacherStatus: user.teacherStatus,
      joinedAt: user.createdAt,
      id: teacherProfile.id,
      phone: teacherProfile.phone,
      bio: teacherProfile.bio,
      profileImage: teacherProfile.profileImage,
      designation: teacherProfile.designation,
      specialization: teacherProfile.specialization,
      experienceYears: teacherProfile.experienceYears,
      createdAt: teacherProfile.createdAt,
      updatedAt: teacherProfile.updatedAt,
    })
    .from(user)
    .leftJoin(teacherProfile, eq(teacherProfile.userId, user.id))
    .where(and(eq(user.id, userId), eq(user.role, "teacher")))
    .limit(1);

  if (!result) return null;

  const education = result.id
    ? await db
        .select()
        .from(teacherEducation)
        .where(eq(teacherEducation.teacherId, result.id))
        .orderBy(desc(teacherEducation.createdAt))
    : [];

  const experience = result.id
    ? await db
        .select()
        .from(teacherExperience)
        .where(eq(teacherExperience.teacherId, result.id))
        .orderBy(desc(teacherExperience.createdAt))
    : [];

  const certifications = result.id
    ? await db
        .select()
        .from(teacherCertification)
        .where(eq(teacherCertification.teacherId, result.id))
        .orderBy(desc(teacherCertification.createdAt))
    : [];

  return {
    ...result,
    education,
    experience,
    certifications,
  };
}

export async function updateTeacherProfile({
  db,
  userId,
  input,
}: {
  db: Database;
  userId: string;
  input: TeacherProfileInput;
}) {
  const [teacher] = await db
    .select({ id: teacherProfile.id })
    .from(teacherProfile)
    .where(eq(teacherProfile.userId, userId))
    .limit(1);

  if (!teacher) return null;

  await db
    .update(user)
    .set({ name: input.name })
    .where(eq(user.id, userId));

  const profileValues = {
    phone: input.phone,
    bio: input.bio,
    profileImage: input.profileImage,
    designation: input.designation,
    specialization: input.specialization,
    experienceYears: input.experienceYears,
    updatedAt: new Date(),
  };

  await db
    .update(teacherProfile)
    .set(profileValues)
    .where(eq(teacherProfile.id, teacher.id));

  return getTeacherProfile({ db, userId });
}

// Education CRUD

export async function addTeacherEducation({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: {
    institution: string;
    degree?: string | null;
    fieldOfStudy?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    isCurrentlyStudying: boolean;
  };
}) {
  const id = crypto.randomUUID();

  await db.insert(teacherEducation).values({
    id,
    teacherId,
    institution: input.institution,
    degree: input.degree ?? null,
    fieldOfStudy: input.fieldOfStudy ?? null,
    startDate: input.startDate ?? null,
    endDate: input.endDate ?? null,
    isCurrentlyStudying: input.isCurrentlyStudying,
  });

  return id;
}

export async function updateTeacherEducation({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: {
    educationId: string;
    institution: string;
    degree?: string | null;
    fieldOfStudy?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    isCurrentlyStudying: boolean;
  };
}) {
  const [result] = await db
    .update(teacherEducation)
    .set({
      institution: input.institution,
      degree: input.degree ?? null,
      fieldOfStudy: input.fieldOfStudy ?? null,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      isCurrentlyStudying: input.isCurrentlyStudying,
    })
    .where(
      and(
        eq(teacherEducation.id, input.educationId),
        eq(teacherEducation.teacherId, teacherId),
      ),
    )
    .returning({ id: teacherEducation.id });

  return result ?? null;
}

export async function deleteTeacherEducation({
  db,
  teacherId,
  educationId,
}: {
  db: Database;
  teacherId: string;
  educationId: string;
}) {
  const [result] = await db
    .delete(teacherEducation)
    .where(
      and(
        eq(teacherEducation.id, educationId),
        eq(teacherEducation.teacherId, teacherId),
      ),
    )
    .returning({ id: teacherEducation.id });

  return result ?? null;
}

// Experience CRUD

export async function addTeacherExperience({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: {
    organization: string;
    jobTitle: string;
    description?: string | null;
    startDate: string;
    endDate?: string | null;
    isCurrentlyWorking: boolean;
  };
}) {
  const id = crypto.randomUUID();

  await db.insert(teacherExperience).values({
    id,
    teacherId,
    orgination: input.organization,
    jobTitle: input.jobTitle,
    description: input.description ?? null,
    startDate: input.startDate,
    endDate: input.endDate ?? null,
    isCurrentlyWorking: input.isCurrentlyWorking,
  });

  return id;
}

export async function updateTeacherExperience({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: {
    experienceId: string;
    organization: string;
    jobTitle: string;
    description?: string | null;
    startDate: string;
    endDate?: string | null;
    isCurrentlyWorking: boolean;
  };
}) {
  const [result] = await db
    .update(teacherExperience)
    .set({
      orgination: input.organization,
      jobTitle: input.jobTitle,
      description: input.description ?? null,
      startDate: input.startDate,
      endDate: input.endDate ?? null,
      isCurrentlyWorking: input.isCurrentlyWorking,
    })
    .where(
      and(
        eq(teacherExperience.id, input.experienceId),
        eq(teacherExperience.teacherId, teacherId),
      ),
    )
    .returning({ id: teacherExperience.id });

  return result ?? null;
}

export async function deleteTeacherExperience({
  db,
  teacherId,
  experienceId,
}: {
  db: Database;
  teacherId: string;
  experienceId: string;
}) {
  const [result] = await db
    .delete(teacherExperience)
    .where(
      and(
        eq(teacherExperience.id, experienceId),
        eq(teacherExperience.teacherId, teacherId),
      ),
    )
    .returning({ id: teacherExperience.id });

  return result ?? null;
}

// Certification CRUD

export async function addTeacherCertification({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: {
    certificateName: string;
    issuingOrganization?: string | null;
    issueDate?: string | null;
    expiryDate?: string | null;
    certificateUrl?: string | null;
  };
}) {
  const id = crypto.randomUUID();

  await db.insert(teacherCertification).values({
    id,
    teacherId,
    certificateName: input.certificateName,
    issuingOrganization: input.issuingOrganization ?? null,
    issueDate: input.issueDate ?? null,
    expiryDate: input.expiryDate ?? null,
    certificateUrl: input.certificateUrl ?? null,
  });

  return id;
}

export async function updateTeacherCertification({
  db,
  teacherId,
  input,
}: {
  db: Database;
  teacherId: string;
  input: {
    certificationId: string;
    certificateName: string;
    issuingOrganization?: string | null;
    issueDate?: string | null;
    expiryDate?: string | null;
    certificateUrl?: string | null;
  };
}) {
  const [result] = await db
    .update(teacherCertification)
    .set({
      certificateName: input.certificateName,
      issuingOrganization: input.issuingOrganization ?? null,
      issueDate: input.issueDate ?? null,
      expiryDate: input.expiryDate ?? null,
      certificateUrl: input.certificateUrl ?? null,
    })
    .where(
      and(
        eq(teacherCertification.id, input.certificationId),
        eq(teacherCertification.teacherId, teacherId),
      ),
    )
    .returning({ id: teacherCertification.id });

  return result ?? null;
}

export async function deleteTeacherCertification({
  db,
  teacherId,
  certificationId,
}: {
  db: Database;
  teacherId: string;
  certificationId: string;
}) {
  const [result] = await db
    .delete(teacherCertification)
    .where(
      and(
        eq(teacherCertification.id, certificationId),
        eq(teacherCertification.teacherId, teacherId),
      ),
    )
    .returning({ id: teacherCertification.id });

  return result ?? null;
}
