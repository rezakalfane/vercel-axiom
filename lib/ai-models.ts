export const AI_MODELS = {
    fast: "google/gemini-2.5-flash",
    advanced: "anthropic/claude-sonnet-4.6",
  } as const;
  
  export type AIModelProfile =
    keyof typeof AI_MODELS;
  
  export function getAIModel(
    profile: AIModelProfile = "fast"
  ) {
    return AI_MODELS[profile];
  }
  
  export function isAIModelProfile(
    value: unknown
  ): value is AIModelProfile {
    return value === "fast" ||
      value === "advanced";
  }
  