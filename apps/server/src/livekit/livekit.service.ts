
import { RoomServiceClient } from "livekit-server-sdk";

import { ENV } from "../env.server";

// LiveKit room service client.
// RoomServiceClient expects an HTTP(S) server URL.
const liveKitHttpUrl = ENV.LIVEKIT_URL
  .replace(/^wss:\/\//, "https://")
  .replace(/^ws:\/\//, "http://");

const roomService = new RoomServiceClient(
  liveKitHttpUrl,
  ENV.LIVEKIT_API_KEY,
  ENV.LIVEKIT_API_SECRET,
);

// Generate the same room name used by token.service.ts.
export function getLiveClassRoomName(classId: string) {
  if (!classId) {
    throw new Error("Class ID is required.");
  }

  return `live-class-${classId}`;
}

// Create a room for a live class.
export async function createLiveKitRoom({
  classId,
  maxParticipants = 100,
}: {
  classId: string;
  maxParticipants?: number;
}) {
  const roomName = getLiveClassRoomName(classId);

  if (!Number.isInteger(maxParticipants) || maxParticipants < 1) {
    throw new Error("Maximum participants must be a positive integer.");
  }

  const existingRooms = await roomService.listRooms([roomName]);

  if (existingRooms.length > 0) {
    return existingRooms[0];
  }

  return roomService.createRoom({
    name: roomName,
    emptyTimeout: 10 * 60,
    maxParticipants,
    metadata: JSON.stringify({
      classId,
      type: "live-class",
    }),
  });
}

// Get information about a LiveKit room.
export async function getLiveKitRoom(classId: string) {
  const roomName = getLiveClassRoomName(classId);

  const rooms = await roomService.listRooms([roomName]);

  return rooms[0] ?? null;
}

// Get all participants currently inside a room.
export async function getLiveKitParticipants(classId: string) {
  const roomName = getLiveClassRoomName(classId);

  const room = await getLiveKitRoom(classId);

  if (!room) {
    return null;
  }

  return roomService.listParticipants(roomName);
}

// Remove a participant from a room.
export async function removeLiveKitParticipant({
  classId,
  identity,
}: {
  classId: string;
  identity: string;
}) {
  const roomName = getLiveClassRoomName(classId);

  const room = await getLiveKitRoom(classId);

  if (!room) {
    return null;
  }

  return roomService.removeParticipant(roomName, identity);
}

// Delete a LiveKit room.
export async function deleteLiveKitRoom(classId: string) {
  const roomName = getLiveClassRoomName(classId);

  const room = await getLiveKitRoom(classId);

  if (!room) {
    return {
      deleted: false,
      message: "LiveKit room does not exist.",
    };
  }

  await roomService.deleteRoom(roomName);

  return {
    deleted: true,
    roomName,
  };
}
