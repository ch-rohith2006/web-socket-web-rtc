
import type { Server, Socket } from "socket.io";
import { and, eq } from "drizzle-orm";

import type { Database } from "@web-socket-web-rtc/db";
import {
  conversationParticipant,
} from "@web-socket-web-rtc/db/schema/message";

type AuthenticatedSocket = Socket & {
  data: {
    userId?: string;
  };
};

type MessagePayload = {
  conversationId: string;
  message: unknown;
};

type ReadPayload = {
  conversationId: string;
  messageId?: string;
  readerId: string;
};

// Register message socket handlers.
export function registerMessageHandlers(
  io: Server,
  db: Database,
) {
  io.on("connection", (rawSocket) => {
    const socket = rawSocket as AuthenticatedSocket;

    // Only authenticated sockets can use messaging.
    if (!socket.data.userId) {
      socket.disconnect(true);
      return;
    }

    const userId = socket.data.userId;

    // Join a conversation after verifying membership.
    socket.on(
      "conversation:join",
      async (
        payload: { conversationId: string },
        callback?: (result: { success: boolean; message?: string }) => void,
      ) => {
        try {
          const conversationId = payload?.conversationId;

          if (!conversationId) {
            callback?.({
              success: false,
              message: "Conversation ID is required.",
            });
            return;
          }

          const participant = await db
            .select({ id: conversationParticipant.id })
            .from(conversationParticipant)
            .where(
              and(
                eq(
                  conversationParticipant.conversationId,
                  conversationId,
                ),
                eq(conversationParticipant.userId, userId),
              ),
            )
            .limit(1);

          if (!participant.length) {
            callback?.({
              success: false,
              message: "You are not a participant in this conversation.",
            });
            return;
          }

          await socket.join(`conversation:${conversationId}`);

          callback?.({ success: true });
        } catch (error) {
          console.error("Conversation join error:", error);

          callback?.({
            success: false,
            message: "Unable to join conversation.",
          });
        }
      },
    );

    // Leave a conversation room.
    socket.on(
      "conversation:leave",
      async (payload: { conversationId: string }) => {
        if (!payload?.conversationId) return;

        await socket.leave(
          `conversation:${payload.conversationId}`,
        );
      },
    );

    // Notify other participants that this user is typing.
    socket.on(
      "message:typing",
      async (payload: { conversationId: string }) => {
        if (!payload?.conversationId) return;

        const participant = await db
          .select({ id: conversationParticipant.id })
          .from(conversationParticipant)
          .where(
            and(
              eq(
                conversationParticipant.conversationId,
                payload.conversationId,
              ),
              eq(conversationParticipant.userId, userId),
            ),
          )
          .limit(1);

        if (!participant.length) return;

        socket.to(`conversation:${payload.conversationId}`).emit(
          "message:typing",
          {
            conversationId: payload.conversationId,
            userId,
          },
        );
      },
    );

    // Notify other participants that typing has stopped.
    socket.on(
      "message:stop-typing",
      async (payload: { conversationId: string }) => {
        if (!payload?.conversationId) return;

        const participant = await db
          .select({ id: conversationParticipant.id })
          .from(conversationParticipant)
          .where(
            and(
              eq(
                conversationParticipant.conversationId,
                payload.conversationId,
              ),
              eq(conversationParticipant.userId, userId),
            ),
          )
          .limit(1);

        if (!participant.length) return;

        socket.to(`conversation:${payload.conversationId}`).emit(
          "message:stop-typing",
          {
            conversationId: payload.conversationId,
            userId,
          },
        );
      },
    );
  });
}

// Call this from trusted server-side code AFTER saving a message.
export function emitNewMessage(
  io: Server,
  payload: MessagePayload,
) {
  io.to(`conversation:${payload.conversationId}`).emit(
    "message:received",
    payload,
  );
}

// Call this from trusted server-side code AFTER marking a message read.
export function emitMessageRead(
  io: Server,
  payload: ReadPayload,
) {
  io.to(`conversation:${payload.conversationId}`).emit(
    "message:read",
    payload,
  );
}
