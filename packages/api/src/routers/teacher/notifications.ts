
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";

import {
  getTeacherNotifications,
  getTeacherNotificationById,
  getTeacherUnreadNotificationCount,
  markTeacherNotificationAsRead,
  markAllTeacherNotificationsAsRead,
  deleteTeacherNotification,
  deleteAllTeacherNotifications,
} from "../../teacher/notifications";

import {
  getTeacherNotificationsSchema,
  getTeacherNotificationByIdSchema,
  markTeacherNotificationAsReadSchema,
  deleteTeacherNotificationSchema,
} from "./notifications.schema";

export const teacherNotificationsRouter = {
  // Get all notifications.
  getAll: protectedProcedure
    .input(getTeacherNotificationsSchema)
    .handler(async ({ context, input }) => {
      return getTeacherNotifications({
        db: context.db,
        userId: context.session.user.id,
        limit: input.limit,
      });
    }),

  // Get one notification.
  getById: protectedProcedure
    .input(getTeacherNotificationByIdSchema)
    .handler(async ({ context, input }) => {
      const result = await getTeacherNotificationById({
        db: context.db,
        userId: context.session.user.id,
        notificationId: input.notificationId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Notification not found.",
        });
      }

      return result;
    }),

  // Get unread notification count.
  unreadCount: protectedProcedure.handler(async ({ context }) => {
    return getTeacherUnreadNotificationCount({
      db: context.db,
      userId: context.session.user.id,
    });
  }),

  // Mark one notification as read.
  markAsRead: protectedProcedure
    .input(markTeacherNotificationAsReadSchema)
    .handler(async ({ context, input }) => {
      const result = await markTeacherNotificationAsRead({
        db: context.db,
        userId: context.session.user.id,
        notificationId: input.notificationId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Notification not found.",
        });
      }

      return result;
    }),

  // Mark all notifications as read.
  markAllAsRead: protectedProcedure.handler(async ({ context }) => {
    return markAllTeacherNotificationsAsRead({
      db: context.db,
      userId: context.session.user.id,
    });
  }),

  // Delete one notification.
  delete: protectedProcedure
    .input(deleteTeacherNotificationSchema)
    .handler(async ({ context, input }) => {
      const result = await deleteTeacherNotification({
        db: context.db,
        userId: context.session.user.id,
        notificationId: input.notificationId,
      });

      if (!result) {
        throw new ORPCError("NOT_FOUND", {
          message: "Notification not found.",
        });
      }

      return result;
    }),

  // Delete all notifications.
  deleteAll: protectedProcedure.handler(async ({ context }) => {
    return deleteAllTeacherNotifications({
      db: context.db,
      userId: context.session.user.id,
    });
  }),
};
