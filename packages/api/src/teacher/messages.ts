
import { and, desc, eq, isNull, ne } from "drizzle-orm";
import type { Database } from "@web-socket-web-rtc/db";

import { user } from "@web-socket-web-rtc/db/schema/auth";
import {
  conversation,
  conversationParticipant,
  message,
} from "@web-socket-web-rtc/db/schema/message";

// Check whether a user belongs to a conversation.
async function isConversationParticipant(
  db: Database,
  conversationId: string,
  userId: string,
) {
  const participant = await db
    .select({ id: conversationParticipant.id })
    .from(conversationParticipant)
    .where(
      and(
        eq(conversationParticipant.conversationId, conversationId),
        eq(conversationParticipant.userId, userId),
      ),
    )
    .limit(1);

  return participant.length > 0;
}

// Create a conversation with a student.
// Reuses an existing one-to-one conversation between the same users.
export async function createTeacherConversation({
  db,
  teacherId,
  studentId,
}: {
  db: Database;
  teacherId: string;
  studentId: string;
}) {
  if (teacherId === studentId) {
    throw new Error("You cannot create a conversation with yourself.");
  }

  const student = await db
    .select({
      id: user.id,
      role: user.role,
    })
    .from(user)
    .where(eq(user.id, studentId))
    .limit(1);

  if (!student.length || student[0].role !== "student") {
    throw new Error("Student not found.");
  }

  // Find conversations already belonging to this teacher.
  const teacherConversations = await db
    .select({
      conversationId: conversationParticipant.conversationId,
    })
    .from(conversationParticipant)
    .where(eq(conversationParticipant.userId, teacherId));

  // Reuse an existing conversation only if it has exactly these two participants.
  for (const item of teacherConversations) {
    const participants = await db
      .select({
        userId: conversationParticipant.userId,
      })
      .from(conversationParticipant)
      .where(
        eq(
          conversationParticipant.conversationId,
          item.conversationId,
        ),
      );

    const participantIds = participants.map((participant) => participant.userId);

    if (
      participants.length === 2 &&
      participantIds.includes(teacherId) &&
      participantIds.includes(studentId)
    ) {
      return {
        conversationId: item.conversationId,
        created: false,
      };
    }
  }

  const conversationId = crypto.randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(conversation).values({
      id: conversationId,
    });

    await tx.insert(conversationParticipant).values([
      {
        id: crypto.randomUUID(),
        conversationId,
        userId: teacherId,
      },
      {
        id: crypto.randomUUID(),
        conversationId,
        userId: studentId,
      },
    ]);
  });

  return {
    conversationId,
    created: true,
  };
}

// Get all conversations belonging to the teacher.
export async function getTeacherConversations({
  db,
  teacherId,
}: {
  db: Database;
  teacherId: string;
}) {
  return db
    .select({
      id: conversation.id,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    })
    .from(conversation)
    .innerJoin(
      conversationParticipant,
      eq(conversation.id, conversationParticipant.conversationId),
    )
    .where(eq(conversationParticipant.userId, teacherId))
    .orderBy(desc(conversation.updatedAt));
}

// Get messages from a conversation.
export async function getTeacherMessages({
  db,
  teacherId,
  conversationId,
  limit = 50,
}: {
  db: Database;
  teacherId: string;
  conversationId: string;
  limit?: number;
}) {
  const isParticipant = await isConversationParticipant(
    db,
    conversationId,
    teacherId,
  );

  if (!isParticipant) {
    return null;
  }

  return db
    .select()
    .from(message)
    .where(
      and(
        eq(message.conversationId, conversationId),
        isNull(message.deletedAt),
      ),
    )
    .orderBy(desc(message.sentAt))
    .limit(limit);
}

// Send a message in a conversation.
export async function sendTeacherMessage({
  db,
  teacherId,
  conversationId,
  content,
  attachmentUrl,
}: {
  db: Database;
  teacherId: string;
  conversationId: string;
  content: string;
  attachmentUrl?: string | null;
}) {
  const isParticipant = await isConversationParticipant(
    db,
    conversationId,
    teacherId,
  );

  if (!isParticipant) {
    return null;
  }

  const [newMessage] = await db
    .insert(message)
    .values({
      id: crypto.randomUUID(),
      conversationId,
      senderId: teacherId,
      content,
      attachmentUrl: attachmentUrl ?? null,
    })
    .returning();

  await db
    .update(conversation)
    .set({
      updatedAt: new Date(),
    })
    .where(eq(conversation.id, conversationId));

  return newMessage;
}

// Mark messages sent by the other participant as read.
export async function markTeacherMessagesAsRead({
  db,
  teacherId,
  conversationId,
}: {
  db: Database;
  teacherId: string;
  conversationId: string;
}) {
  const isParticipant = await isConversationParticipant(
    db,
    conversationId,
    teacherId,
  );

  if (!isParticipant) {
    return null;
  }

  const updatedMessages = await db
    .update(message)
    .set({
      isRead: true,
    })
    .where(
      and(
        eq(message.conversationId, conversationId),
        ne(message.senderId, teacherId),
        eq(message.isRead, false),
        isNull(message.deletedAt),
      ),
    )
    .returning({ id: message.id });

  return {
    updatedCount: updatedMessages.length,
  };
}

// Soft-delete a message sent by the teacher.
export async function deleteTeacherMessage({
  db,
  teacherId,
  messageId,
}: {
  db: Database;
  teacherId: string;
  messageId: string;
}) {
  const [deletedMessage] = await db
    .update(message)
    .set({
      deletedAt: new Date(),
    })
    .where(
      and(
        eq(message.id, messageId),
        eq(message.senderId, teacherId),
        isNull(message.deletedAt),
      ),
    )
    .returning();

  return deletedMessage ?? null;
}
