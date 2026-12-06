import type { UIMessage } from "ai";

import {
  isAIModelProfile,
  type AIModelProfile,
} from "./ai-models";

export type ChatRequest = {
  messages: UIMessage[];
  profile: AIModelProfile;
};

export const MAX_CHAT_BODY_BYTES = 128 * 1024;
export const MAX_MESSAGES = 20;
export const MAX_PARTS_PER_MESSAGE = 40;
export const MAX_USER_MESSAGE_LENGTH = 4000;
export const MAX_ASSISTANT_MESSAGE_LENGTH = 12000;
export const MAX_TOTAL_TEXT_LENGTH = 24000;

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isStrippableAssistantPartType(type: string): boolean {
  return (
    type.startsWith("tool-") ||
    type === "dynamic-tool" ||
    type === "step-start" ||
    type === "reasoning" ||
    type === "source-url" ||
    type === "source-document" ||
    type === "file"
  );
}

export function sanitizeMessagesForTransport(
  messages: UIMessage[]
): UIMessage[] {
  const sanitized: UIMessage[] = [];

  for (const message of messages) {
    if (
      message.role !== "user" &&
      message.role !== "assistant"
    ) {
      continue;
    }

    const textParts = message.parts
      .filter(
        (part): part is { type: "text"; text: string } =>
          part.type === "text" && typeof part.text === "string"
      )
      .map((part) => ({
        type: "text" as const,
        text: part.text,
      }));

    if (
      message.role === "assistant" &&
      !textParts.some((part) => part.text.trim())
    ) {
      continue;
    }

    sanitized.push({
      id: message.id,
      role: message.role,
      parts: textParts,
    });
  }

  return sanitized;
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

  // The original final message must be a user message.
  const originalLast = body.messages[body.messages.length - 1];
  if (!isRecord(originalLast) || originalLast.role !== "user") {
    return null;
  }

  const messages: UIMessage[] = [];
  let totalLength = 0;

  for (const rawMessage of body.messages) {
    if (
      !isRecord(rawMessage) ||
      typeof rawMessage.id !== "string" ||
      rawMessage.id.length === 0 ||
      rawMessage.id.length > 200 ||
      (rawMessage.role !== "user" &&
        rawMessage.role !== "assistant") ||
      !Array.isArray(rawMessage.parts) ||
      rawMessage.parts.length === 0 ||
      rawMessage.parts.length > MAX_PARTS_PER_MESSAGE
    ) {
      return null;
    }

    const textParts: { type: "text"; text: string }[] = [];
    let messageLength = 0;

    for (const part of rawMessage.parts) {
      if (!isRecord(part) || typeof part.type !== "string") {
        return null;
      }

      if (part.type === "text") {
        if (typeof part.text !== "string") {
          return null;
        }

        messageLength += part.text.length;
        textParts.push({
          type: "text",
          text: part.text,
        });
        continue;
      }

      // User messages may only contain plain text parts (no attachments/files/tools).
      if (rawMessage.role === "user") {
        return null;
      }

      // Assistant messages: strip historical tool outputs and SDK internal parts.
      if (isStrippableAssistantPartType(part.type)) {
        continue;
      }

      return null;
    }

    const hasMeaningfulText = textParts.some((part) =>
      part.text.trim()
    );

    if (rawMessage.role === "user") {
      if (
        !hasMeaningfulText ||
        messageLength > MAX_USER_MESSAGE_LENGTH
      ) {
        return null;
      }
    } else {
      if (!hasMeaningfulText) {
        // Skip historical assistant messages that only contained tool parts.
        continue;
      }

      if (messageLength > MAX_ASSISTANT_MESSAGE_LENGTH) {
        return null;
      }
    }

    totalLength += messageLength;

    if (totalLength > MAX_TOTAL_TEXT_LENGTH) {
      return null;
    }

    messages.push({
      id: rawMessage.id,
      role: rawMessage.role,
      parts: textParts,
    });
  }

  if (
    messages.length === 0 ||
    messages[messages.length - 1]?.role !== "user"
  ) {
    return null;
  }

  return {
    messages,
    profile,
  };
}
