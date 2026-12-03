import "server-only";

export const AI_MODELS = {
  primary:
    process.env.AXIOM_AI_MODEL ??
    "anthropic/claude-sonnet-4.6",
} as const;
