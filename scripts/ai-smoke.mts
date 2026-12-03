import { generateText } from "ai";

import {
  getAIModel,
  isAIModelProfile,
} from "../lib/ai-models.ts";

const profile = process.argv[2] ?? "fast";

if (!isAIModelProfile(profile)) {
  console.error(
    "Invalid profile. Use fast or advanced."
  );
  process.exit(1);
}

const model = getAIModel(profile);

console.log("Selected profile:", profile);
console.log("Selected model:", model);

const started = performance.now();

const result = await generateText({
  model,

  system: `
    You are AXIOM, a technical assistant
    specializing in industrial water quality.

    Be concise and technically accurate.

    Do not invent product names, prices,
    specifications or inventory.
  `,

  prompt: `
    Explain the difference between pH,
    conductivity, dissolved oxygen and
    turbidity measurements in industrial
    water quality monitoring.

    Be concise.
  `,

  maxOutputTokens: 1000,
  maxRetries: 0,
  abortSignal: AbortSignal.timeout(60000),
});

console.log("\nResponse:\n");
console.log(result.text);

console.log("\nProfile:", profile);
console.log("Model:", model);
console.log("Usage:", result.usage);
console.log("Finish reason:", result.finishReason);

console.log(
  "Duration:",
  Math.round(performance.now() - started),
  "ms"
);
