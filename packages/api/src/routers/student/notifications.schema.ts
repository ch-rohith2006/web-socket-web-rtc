
import { z } from "zod";

export const getStudentNotificationsSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
});

export const getStudentNotificationByIdSchema = z.object({
  notificationId: z.string().min(1),
});

export const markStudentNotificationAsReadSchema = z.object({
  notificationId: z.string().min(1),
});

export const deleteStudentNotificationSchema = z.object({
  notificationId: z.string().min(1),
});
