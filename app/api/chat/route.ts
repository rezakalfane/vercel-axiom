import {
  convertToModelMessages,
  stepCountIs,
  streamText,
} from "ai";

import { getAIModel } from "@/lib/ai-models";
import { AXIOM_SYSTEM_PROMPT } from "@/lib/ai-prompts";
import {
  MAX_CHAT_BODY_BYTES,
  parseChatRequest,
} from "@/lib/ai-request";
import { createAdvisorTools } from "@/lib/ai-tools";

const MAX_MODEL_STEPS = 4;

export async function POST(request: Request) {
  // Keep the AI endpoint disabled by default.
  if (process.env.AXIOM_AI_ENABLED !== "true") {
    return Response.json(
      { error: "AI advisor unavailable" },
      { status: 503 }
    );
  }

  const contentLength = request.headers.get("content-length");
  if (
    contentLength !== null &&
    Number(contentLength) > MAX_CHAT_BODY_BYTES
  ) {
    return Response.json(
      { error: "Chat request payload too large" },
      { status: 413 }
    );
  }

  let rawBody: string;

  try {
    rawBody = await request.text();
  } catch {
    return Response.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_CHAT_BODY_BYTES) {
    return Response.json(
      { error: "Chat request payload too large" },
      { status: 413 }
    );
  }

  let body: unknown;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json(
      { error: "Invalid JSON" },
      { status: 400 }
    );
  }

  const input = parseChatRequest(body);

  if (!input) {
    return Response.json(
      { error: "Invalid chat request" },
      { status: 400 }
    );
  }

  const requestedModel = getAIModel(input.profile);
  const started = performance.now();
  const advisorTools = createAdvisorTools({
    onSearchComplete(metric) {
      console.info("[AI] Tool searchProducts completed", {
        profile: input.profile,
        status: metric.status,
        durationMs: metric.durationMs,
        returnedCount: metric.returnedCount,
        totalItems: metric.totalItems,
      });
    },
  });

  try {
    const messages = await convertToModelMessages(
      input.messages
    );

    console.info("[AI] Request started", {
      profile: input.profile,
      requestedModel,
      messages: messages.length,
    });

    const result = streamText({
      model: requestedModel,

      system: AXIOM_SYSTEM_PROMPT,

      messages,

      tools: advisorTools.tools,

      stopWhen: stepCountIs(MAX_MODEL_STEPS),

      prepareStep() {
        if (advisorTools.getState().limitReached) {
          return {
            activeTools: [],
          };
        }

        return undefined;
      },

      maxOutputTokens: 1500,

      maxRetries: 0,

      abortSignal: AbortSignal.any([
        request.signal,
        AbortSignal.timeout(60000),
      ]),

      onFinish({ totalUsage, finishReason, steps, response }) {
        const toolState = advisorTools.getState();
        const toolNames = [
          ...new Set(
            steps.flatMap((step) =>
              step.toolCalls.map((call) => call.toolName)
            )
          ),
        ];

        console.info("[AI] Request completed", {
          profile: input.profile,
          requestedModel,
          reportedModel: response.modelId ?? null,
          durationMs: Math.round(performance.now() - started),
          stepCount: steps.length,
          toolNames,
          searchCount: toolState.searchCount,
          toolDurationsMs: toolState.metrics.map(
            (m) => m.durationMs
          ),
          returnedCandidates: toolState.metrics.map(
            (m) => m.returnedCount
          ),
          totalItems: toolState.metrics.map(
            (m) => m.totalItems
          ),
          inputTokens: totalUsage.inputTokens,
          outputTokens: totalUsage.outputTokens,
          totalTokens: totalUsage.totalTokens,
          finishReason,
        });
      },

      onError({ error }) {
        const classification =
          error instanceof Error ? error.name : "UnknownError";

        console.error("[AI] Streaming failed", {
          profile: input.profile,
          requestedModel,
          classification,
        });
      },
    });

    return result.toUIMessageStreamResponse({
      onError: () =>
        "The AI advisor is temporarily unavailable.",
    });
  } catch (error) {
    const classification =
      error instanceof Error ? error.name : "UnknownError";

    console.error("[AI] Request failed", {
      profile: input.profile,
      requestedModel,
      classification,
    });

    return Response.json(
      {
        error: "AI advisor temporarily unavailable",
      },
      { status: 502 }
    );
  }
}
