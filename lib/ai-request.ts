import type { UIMessage } from "ai";

import {
  isAIModelProfile,
  type AIModelProfile,
} from "./ai-models";

export type ChatRequest = {
  messages: UIMessage[];
  profile: AIModelProfile;
};

const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_TOTAL_LENGTH = 24000;

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export function parseChatRequest(
  body: unknown
): ChatRequest | null {
  if (!isRecord(body)) {
    return null;
  }

  const profile = body.profile ?? "fast";

  if (!isAIModelProfile(profile)) {
    return null;
  }

  if (
    !Array.isArray(body.messages) ||
    body.messages.length === 0 ||
    body.messages.length > MAX_MESSAGES
  ) {
    return null;
  }

  const messages: UIMessage[] = [];
  let totalLength = 0;

  for (const message of body.messages) {
    if (
      !isRecord(message) ||
      typeof message.id !== "string" ||
      message.id.length === 0 ||
      message.id.length > 200 ||
      (
        message.role !== "user" &&
        message.role !== "assistant"
      ) ||
      !Array.isArray(message.parts) ||
      message.parts.length === 0 ||
      message.parts.length > 20
    ) {
      return null;
    }

    const parts: {
      type: "text";
      text: string;
    }[] = [];

    let messageLength = 0;

    for (const part of message.parts) {
      if (
        !isRecord(part) ||
        part.type !== "text" ||
        typeof part.text !== "string"
      ) {
        return null;
      }

      messageLength += part.text.length;

      parts.push({
        type: "text",
        text: part.text,
      });
    }

    if (
      messageLength === 0 ||
      messageLength > MAX_MESSAGE_LENGTH ||
      !parts.some(part => part.text.trim())
    ) {
      return null;
    }

    totalLength += messageLength;

    if (totalLength > MAX_TOTAL_LENGTH) {
      return null;
    }

    messages.push({
      id: message.id,
      role: message.role,
      parts,
    });
  }

  if (messages.at(-1)?.role !== "user") {
    return null;
  }

  return {
    messages,
    profile,
  };
}
