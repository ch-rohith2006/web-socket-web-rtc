
import { AccessToken } from "livekit-server-sdk";

import { ENV } from "../env.server";

type ParticipantRole = "teacher" | "student";

type GenerateLiveKitTokenInput = {
  userId: string;
  classId: string;
  role: ParticipantRole;
  userName?: string;
};

export async function generateLiveKitToken({
  userId,
  classId,
  role,
  userName,
}: GenerateLiveKitTokenInput) {
  if (!userId || !classId) {
    throw new Error("User ID and class ID are required.");
  }

  if (role !== "teacher" && role !== "student") {
    throw new Error("Invalid participant role.");
  }

  const roomName = `live-class-${classId}`;

  const accessToken = new AccessToken(
    ENV.LIVEKIT_API_KEY,
    ENV.LIVEKIT_API_SECRET,
    {
      identity: userId,
      name: userName ?? userId,
      ttl: "10m",
    },
  );

  accessToken.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await accessToken.toJwt();

  return {
    token,
    serverUrl: ENV.LIVEKIT_URL,
    roomName,
    identity: userId,
    role,
  };
}
