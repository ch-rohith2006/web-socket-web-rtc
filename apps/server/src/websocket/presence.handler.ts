
import type { Server } from "socket.io";



const onlineUsers = new Map<string, Set<string>>();

function getPresenceRoom(userId: string) {
  return `presence:${userId}`;
}

export function registerPresenceHandlers(io: Server) {
  io.on("connection", (socket) => {
    const userId = socket.data.userId as string | undefined;

    if (!userId) return;

    // Track this socket connection for the user.
    let connections = onlineUsers.get(userId);

    const wasOffline = !connections || connections.size === 0;

    if (!connections) {
      connections = new Set<string>();
      onlineUsers.set(userId, connections);
    }

    connections.add(socket.id);

    // Notify users watching this user's presence.
    if (wasOffline) {
      io.to(getPresenceRoom(userId)).emit("presence:update", {
        userId,
        status: "online",
      });
    }

    // Allow a client to watch selected users.
    socket.on("presence:watch", async (userIds: unknown) => {
      if (!Array.isArray(userIds)) return;

      const validUserIds = userIds
        .filter(
          (id): id is string =>
            typeof id === "string" &&
            id.length > 0 &&
            id.length <= 128
        )
        .slice(0, 100);

      for (const watchedUserId of validUserIds) {
        await socket.join(getPresenceRoom(watchedUserId));

        io.to(socket.id).emit("presence:status", {
          userId: watchedUserId,
          status: onlineUsers.has(watchedUserId)
            ? "online"
            : "offline",
        });
      }
    });

    // Remove the connection when the socket disconnects.
    socket.on("disconnect", () => {
      const userConnections = onlineUsers.get(userId);

      if (!userConnections) return;

      userConnections.delete(socket.id);

      // Only mark offline after the user's last connection closes.
      if (userConnections.size === 0) {
        onlineUsers.delete(userId);

        io.to(getPresenceRoom(userId)).emit("presence:update", {
          userId,
          status: "offline",
        });
      }
    });
  });
}
