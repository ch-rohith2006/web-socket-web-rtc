
import { z } from "zod";

export const getTeacherNotificationsSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
});

export const getTeacherNotificationByIdSchema = z.object({
  notificationId: z.string().min(1),
});

export const markTeacherNotificationAsReadSchema = z.object({
  notificationId: z.string().min(1),
});

export const deleteTeacherNotificationSchema = z.object({
  notificationId: z.string().min(1),
});
