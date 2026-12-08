import { useMutation } from "@tanstack/react-query";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  GeneratePromptMutation,
  GeneratePromptMutationVariables,
  PromptGenerationQuery,
  PromptGenerationQueryVariables,
  PromptGeneratorInput,
} from "@/graphql/generated/graphql";
import { assertNoInputErrors } from "@/graphql/payload";

const generatePromptMutation = graphql<GeneratePromptMutation, GeneratePromptMutationVariables>(`
  mutation GeneratePrompt($input: PromptGeneratorInput!) {
    generatePrompt(input: $input) {
      promptGeneration {
        id
        status
        generatedPrompt
        errorMessage
      }
      errors {
        message
      }
    }
  }
`);

const promptGenerationQuery = graphql<PromptGenerationQuery, PromptGenerationQueryVariables>(`
  query PromptGeneration($id: ID!) {
    promptGeneration(id: $id) {
      promptGeneration {
        id
        status
        generatedPrompt
        errorMessage
      }
      errors {
        message
      }
    }
  }
`);

const POLL_MS = 2000;
const TIMEOUT_MS = 20_000;

export class PromptGenerationError extends Error {
  override name = "PromptGenerationError";
  constructor(
    readonly reason: "failed" | "timeout",
    message?: string | null,
  ) {
    super(message ?? reason);
  }
}

type Generation = NonNullable<NonNullable<GeneratePromptMutation["generatePrompt"]>["promptGeneration"]>;

function outcome(generation: Generation | null | undefined): string | null {
  if (!generation?.id) throw new PromptGenerationError("failed");
  if (generation.status === "failed") throw new PromptGenerationError("failed", generation.errorMessage);
  if (generation.status === "ready") {
    if (!generation.generatedPrompt?.trim()) throw new PromptGenerationError("failed");
    return generation.generatedPrompt;
  }
  return null;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The backend writes the prompt in the background: ask, then check every 2 seconds for up to 20. */
export function usePromptGenerator() {
  return useMutation({
    mutationFn: async (input: PromptGeneratorInput) => {
      const started = assertNoInputErrors((await request(generatePromptMutation, { input })).generatePrompt);
      const first = outcome(started.promptGeneration);
      if (first) return first;
      const id = started.promptGeneration?.id as string;
      const deadline = Date.now() + TIMEOUT_MS;
      while (Date.now() < deadline) {
        await wait(POLL_MS);
        const polled = assertNoInputErrors((await request(promptGenerationQuery, { id })).promptGeneration);
        const prompt = outcome(polled.promptGeneration);
        if (prompt) return prompt;
      }
      throw new PromptGenerationError("timeout");
    },
  });
}
