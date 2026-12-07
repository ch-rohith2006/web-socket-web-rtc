
import { and, count, desc, eq } from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";
import { notification } from "@web-socket-web-rtc/db/schema/notifications";

// Get all notifications for a student.
export async function getStudentNotifications({
  db,
  userId,
  limit = 20,
}: {
  db: Database;
  userId: string;
  limit?: number;
}) {
  return db
    .select()
    .from(notification)
    .where(eq(notification.userId, userId))
    .orderBy(desc(notification.createdAt))
    .limit(limit);
}

// Get one notification.
export async function getStudentNotificationById({
  db,
  userId,
  notificationId,
}: {
  db: Database;
  userId: string;
  notificationId: string;
}) {
  const [result] = await db
    .select()
    .from(notification)
    .where(
      and(
        eq(notification.id, notificationId),
        eq(notification.userId, userId),
      ),
    )
    .limit(1);

  return result ?? null;
}

// Get unread notification count.
export async function getStudentUnreadNotificationCount({
  db,
  userId,
}: {
  db: Database;
  userId: string;
}) {
  const [result] = await db
    .select({ total: count() })
    .from(notification)
    .where(
      and(
        eq(notification.userId, userId),
        eq(notification.isRead, false),
      ),
    );

  return result?.total ?? 0;
}

// Mark one notification as read.
export async function markStudentNotificationAsRead({
  db,
  userId,
  notificationId,
}: {
  db: Database;
  userId: string;
  notificationId: string;
}) {
  const [result] = await db
    .update(notification)
    .set({
      isRead: true,
      readAt: new Date(),
    })
    .where(
      and(
        eq(notification.id, notificationId),
        eq(notification.userId, userId),
      ),
    )
    .returning();

  return result ?? null;
}

// Mark all notifications as read.
export async function markAllStudentNotificationsAsRead({
  db,
  userId,
}: {
  db: Database;
  userId: string;
}) {
  const results = await db
    .update(notification)
    .set({
      isRead: true,
      readAt: new Date(),
    })
    .where(
      and(
        eq(notification.userId, userId),
        eq(notification.isRead, false),
      ),
    )
    .returning({ id: notification.id });

  return { updatedCount: results.length };
}

// Delete one notification.
export async function deleteStudentNotification({
  db,
  userId,
  notificationId,
}: {
  db: Database;
  userId: string;
  notificationId: string;
}) {
  const [result] = await db
    .delete(notification)
    .where(
      and(
        eq(notification.id, notificationId),
        eq(notification.userId, userId),
      ),
    )
    .returning();

  return result ?? null;
}

// Delete all notifications.
export async function deleteAllStudentNotifications({
  db,
  userId,
}: {
  db: Database;
  userId: string;
}) {
  const results = await db
    .delete(notification)
    .where(eq(notification.userId, userId))
    .returning({ id: notification.id });

  return { deletedCount: results.length };
}
