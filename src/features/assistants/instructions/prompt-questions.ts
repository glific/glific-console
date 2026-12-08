import type { PromptGeneratorInput } from "@/graphql/generated/graphql";

export type PromptQuestion = keyof Required<PromptGeneratorInput>;

/** The nine questions the backend's generator expects, in order; each has its strings under assistants.generator.questions. */
export const PROMPT_QUESTIONS: readonly PromptQuestion[] = [
  "name",
  "purpose",
  "audience",
  "language",
  "tone",
  "format",
  "offLimits",
  "fallback",
  "escalation",
];

export type PromptAnswers = Record<PromptQuestion, string>;

export const emptyAnswers = (): PromptAnswers =>
  Object.fromEntries(PROMPT_QUESTIONS.map((question) => [question, ""])) as PromptAnswers;
