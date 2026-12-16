import { GraphQLRequestError } from "./client";

interface WithInputErrors {
  errors?: readonly ({ message?: string | null } | null)[] | null;
}

/** What a mutation said was wrong with its input: written for people, so it can be shown as it is. */
export class InputErrors extends GraphQLRequestError {
  override name = "InputErrors";
}

/**
 * Glific mutations report validation failures inside the payload (`errors`) with a 200 response, so `request()`
 * resolves. This turns them into a rejection, so a mutation's `onError` sees them like any other failure.
 */
export function assertNoInputErrors<T extends WithInputErrors>(payload: T | null | undefined): T {
  const messages = (payload?.errors ?? []).flatMap((error) => (error?.message ? [error.message] : []));
  if (!payload || messages.length > 0) {
    const errors = messages.map((message) => ({ message }));
    throw new InputErrors(messages.join("; ") || "Empty response", errors);
  }
  return payload;
}

/**
 * The message to show for a failed request: the backend's own words for input it rejected, and the fallback for
 * anything else, so transport, resolver and third-party errors never reach a toast as raw text.
 */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof InputErrors && error.errors.length > 0) return error.errors.map((e) => e.message).join("; ");
  return fallback;
}
