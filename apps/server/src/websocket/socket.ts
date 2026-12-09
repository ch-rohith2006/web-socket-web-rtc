
import { Server as BunEngine } from "@socket.io/bun-engine";
import { Server as SocketIOServer } from "socket.io";

import { ENV } from "../env.server";
import { auth, db } from "../services";

import { registerMessageHandlers } from "./message.handler";
import { registerNotificationHandlers } from "./notifications.handler";
import { registerPresenceHandlers } from "./presence.handler";

export const io = new SocketIOServer({
  cors: {
    origin: ENV.CORS_ORIGIN,
    credentials: true,
  },
});

// Bun Socket.IO engine.
export const engine = new BunEngine({
  path: "/socket.io/",
});

io.bind(engine);

// Authenticate every Socket.IO connection using Better Auth.
io.use(async (socket, next) => {
  try {
    const cookie = socket.handshake.headers.cookie;

    if (!cookie) {
      return next(new Error("Authentication required."));
    }

    const headers = new Headers();
    headers.set("cookie", cookie);

    const session = await auth.api.getSession({
      headers,
    });

    if (!session?.user) {
      return next(new Error("Invalid or expired session."));
    }

    // Store the verified user ID for WebSocket handlers.
    socket.data.userId = session.user.id;
    socket.data.role = session.user.role;

    next();
  } catch (error) {
    console.error("Socket authentication error:", error);
    next(new Error("Socket authentication failed."));
  }
});

// Register real-time messaging handlers.
registerMessageHandlers(io, db);

// Register real-time notification handlers.
registerNotificationHandlers(io);

// Register online/offline presence handlers.
registerPresenceHandlers(io);

// Connection events.
io.on("connection", (socket) => {
  console.log(
    "Socket connected:",
    socket.id,
    "User:",
    socket.data.userId,
  );

  socket.on("disconnect", (reason) => {
    console.log(
      "Socket disconnected:",
      socket.id,
      reason,
    );
  });
});
