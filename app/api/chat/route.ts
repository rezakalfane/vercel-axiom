import {
    streamText,
    convertToModelMessages,
  } from "ai";
  
  import { getAIModel } from "@/lib/ai-models";
  import { AXIOM_SYSTEM_PROMPT } from "@/lib/ai-prompts";
  import { parseChatRequest } from "@/lib/ai-request";
  
  export async function POST(request: Request) {
    // Keep the AI endpoint disabled by default.
    if (process.env.AXIOM_AI_ENABLED !== "true") {
      return Response.json(
        { error: "AI advisor unavailable" },
        { status: 503 }
      );
    }
  
    let body: unknown;
  
    try {
      body = await request.json();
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
  
    const model = getAIModel(input.profile);
    const started = performance.now();
  
    try {
      const messages =
        await convertToModelMessages(input.messages);
  
      console.info("[AI] Request started", {
        profile: input.profile,
        model,
        messages: messages.length,
      });
  
      const result = streamText({
        model,
  
        system: AXIOM_SYSTEM_PROMPT,
  
        messages,
  
        maxOutputTokens: 1500,
  
        maxRetries: 0,
  
        abortSignal: AbortSignal.any([
          request.signal,
          AbortSignal.timeout(60000),
        ]),
  
        onFinish({ totalUsage, finishReason }) {
          console.info("[AI] Request completed", {
            profile: input.profile,
            model,
            durationMs: Math.round(
              performance.now() - started
            ),
            inputTokens: totalUsage.inputTokens,
            outputTokens: totalUsage.outputTokens,
            totalTokens: totalUsage.totalTokens,
            finishReason,
          });
        },
  
        onError() {
          console.error("[AI] Streaming failed", {
            profile: input.profile,
            model,
          });
        },
      });
  
      return result.toUIMessageStreamResponse({
        onError: () =>
          "The AI advisor is temporarily unavailable.",
      });
    } catch {
      console.error("[AI] Request failed", {
        profile: input.profile,
        model,
      });
  
      return Response.json(
        {
          error: "AI advisor temporarily unavailable",
        },
        { status: 502 }
      );
    }
  }
  