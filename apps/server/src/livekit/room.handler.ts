
import { and, eq } from "drizzle-orm";
import { WebhookReceiver } from "livekit-server-sdk";

import type { Database } from "@web-socket-web-rtc/db";
import { liveClass } from "@web-socket-web-rtc/db/schema/live-class";

import { ENV } from "../env.server";

const webhookReceiver = new WebhookReceiver(
  ENV.LIVEKIT_API_KEY,
  ENV.LIVEKIT_API_SECRET,
);

const ROOM_PREFIX = "live-class-";

// Extract your class ID from the LiveKit room name.
function getClassIdFromRoomName(roomName: string) {
  if (!roomName.startsWith(ROOM_PREFIX)) {
    return null;
  }

  return roomName.slice(ROOM_PREFIX.length) || null;
}

// Handle incoming LiveKit webhook events.
export async function handleLiveKitWebhook(
  request: Request,
  db: Database,
): Promise<Response> {
  try {
    const authorization = request.headers.get("Authorization");

    if (!authorization) {
      return Response.json(
        { message: "Missing webhook authorization." },
        { status: 401 },
      );
    }

    // Read the raw request body for signature verification.
    const body = await request.text();

    // Verify the webhook signature using LiveKit.
    const event = await webhookReceiver.receive(
      body,
      authorization,
    );

    const roomName = event.room?.name;

    if (!roomName) {
      return Response.json({
        received: true,
        message: "Event does not contain a room.",
      });
    }

    const classId = getClassIdFromRoomName(roomName);

    if (!classId) {
      return Response.json({
        received: true,
        message: "Not an application live-class room.",
      });
    }

    const now = new Date();

    switch (event.event) {
      // A participant has started the room.
      case "room_started": {
        await db
          .update(liveClass)
          .set({
            status: "live",
            startedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(liveClass.id, classId),
              eq(liveClass.status, "scheduled"),
            ),
          );

        break;
      }

      // The room has finished.
      case "room_finished": {
        await db
          .update(liveClass)
          .set({
            status: "completed",
            endedAt: now,
            updatedAt: now,
          })
          .where(
            and(
              eq(liveClass.id, classId),
              eq(liveClass.status, "live"),
            ),
          );

        break;
      }

      // A participant joined the room.
      case "participant_joined": {
        console.log(
          "LiveKit participant joined:",
          event.participant?.identity,
          "Room:",
          roomName,
        );

        break;
      }

      // A participant left the room.
      case "participant_left": {
        console.log(
          "LiveKit participant left:",
          event.participant?.identity,
          "Room:",
          roomName,
        );

        break;
      }

      default: {
        console.log("LiveKit event received:", event.event);
      }
    }

    return Response.json({
      received: true,
      event: event.event,
      roomName,
    });
  } catch (error) {
    console.error("LiveKit webhook error:", error);

    return Response.json(
      { message: "Invalid or failed LiveKit webhook." },
      { status: 400 },
    );
  }
}
