
import type { Server, Socket } from "socket.io";

type AuthenticatedSocket = Socket & {
  data: {
    userId?: string;
  };
};

type NotificationPayload = {
  id: string;
  userId: string;
  title: string;
  message: string;
  type:
    | "assignment"
    | "submission"
    | "grade"
    | "live_class"
    | "course"
    | "announcement"
    | "general";
  relatedId?: string | null;
  createdAt: Date | string;
};

// Register notification socket handlers.
export function registerNotificationHandlers(io: Server) {
  io.on("connection", (rawSocket) => {
    const socket = rawSocket as AuthenticatedSocket;

    // Only authenticated users can receive notifications.
    if (!socket.data.userId) {
      socket.disconnect(true);
      return;
    }

    const userId = socket.data.userId;

    // Automatically join this user's private notification room.
    socket.join(`user:${userId}`);
  });
}

// Call this from trusted server-side code AFTER saving the notification.
export function emitNotification(
  io: Server,
  notification: NotificationPayload,
) {
  io.to(`user:${notification.userId}`).emit(
    "notification:received",
    notification,
  );
}

// Notify connected clients that a notification was marked as read.
export function emitNotificationRead(
  io: Server,
  payload: {
    userId: string;
    notificationId: string;
  },
) {
  io.to(`user:${payload.userId}`).emit(
    "notification:read",
    {
      notificationId: payload.notificationId,
    },
  );
}

// Notify connected clients that a notification was deleted.
export function emitNotificationDeleted(
  io: Server,
  payload: {
    userId: string;
    notificationId: string;
  },
) {
  io.to(`user:${payload.userId}`).emit(
    "notification:deleted",
    {
      notificationId: payload.notificationId,
    },
  );
}
