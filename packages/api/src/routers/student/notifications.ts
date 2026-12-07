
import { ORPCError } from "@orpc/server";
import { protectedProcedure } from "../../index";

import {
  getStudentNotifications,
  getStudentNotificationById,
  getStudentUnreadNotificationCount,
  markStudentNotificationAsRead,
  markAllStudentNotificationsAsRead,
  deleteStudentNotification,
  deleteAllStudentNotifications,
} from "../../student/notifications";

import {
  getStudentNotificationsSchema,
  getStudentNotificationByIdSchema,
  markStudentNotificationAsReadSchema,
  deleteStudentNotificationSchema,
} from "./notifications.schema";

export const studentNotificationsRouter = {
  // Get all notifications.
  getAll: protectedProcedure
    .input(getStudentNotificationsSchema)
    .handler(async ({ context, input }) => {
      return getStudentNotifications({
        db: context.db,
        userId: context.session.user.id,
        limit: input.limit,
      });
    }),

  // Get one notification.
  getById: protectedProcedure
    .input(getStudentNotificationByIdSchema)
    .handler(async ({ context, input }) => {
      const result = await getStudentNotificationById({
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
    return getStudentUnreadNotificationCount({
      db: context.db,
      userId: context.session.user.id,
    });
  }),

  // Mark one notification as read.
  markAsRead: protectedProcedure
    .input(markStudentNotificationAsReadSchema)
    .handler(async ({ context, input }) => {
      const result = await markStudentNotificationAsRead({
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
    return markAllStudentNotificationsAsRead({
      db: context.db,
      userId: context.session.user.id,
    });
  }),

  // Delete one notification.
  delete: protectedProcedure
    .input(deleteStudentNotificationSchema)
    .handler(async ({ context, input }) => {
      const result = await deleteStudentNotification({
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
    return deleteAllStudentNotifications({
      db: context.db,
      userId: context.session.user.id,
    });
  }),
};
