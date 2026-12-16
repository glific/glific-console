import type { AssistantVersion } from "./versions";

/** A ready, non-live version on gpt-4o, for tests to override. */
export function version(
  id: string,
  major: number,
  minor: number,
  overrides: Partial<AssistantVersion> = {},
): AssistantVersion {
  return {
    id,
    major,
    minor,
    label: `${major}.${minor}`,
    model: "gpt-4o",
    prompt: "Answer from the handbook.",
    temperature: 0.2,
    effort: null,
    inputGuardrails: "[]",
    outputGuardrails: "[]",
    status: "ready",
    isLive: false,
    deprecatedAt: null,
    savedAt: null,
    knowledgeBase: null,
    ...overrides,
  };
}
