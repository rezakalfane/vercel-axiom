
import { generateText } from "ai";
import { performance } from "node:perf_hooks";

const model =
  process.env.AXIOM_AI_MODEL ??
  "anthropic/claude-sonnet-4.6";

const started = performance.now();

try {
  const result = await generateText({
    model,

    system: `
      You are AXIOM, a technical assistant
      specializing in industrial water quality
      measurement instruments.

      Be concise and technically accurate.

      Do not invent product names, prices,
      inventory or catalog availability.
    `,

    prompt: `
      Explain the difference between pH,
      conductivity, dissolved oxygen and
      turbidity measurements.

      Use one short paragraph for each.
    `,

    maxOutputTokens: 500,
    maxRetries: 0,
    abortSignal: AbortSignal.timeout(30000),
  });

  console.log("\nModel:", model);
  console.log("\nResponse:\n");
  console.log(result.text);

  console.log("\nUsage:");
  console.log(result.usage);

  console.log("\nFinish reason:");
  console.log(result.finishReason);

  console.log(
    "\nDuration:",
    Math.round(performance.now() - started),
    "ms"
  );
} catch (error) {
  console.error(
    "AI Gateway smoke test failed:",
    error instanceof Error
      ? error.name
      : "Unknown error"
  );

  process.exitCode = 1;
}
