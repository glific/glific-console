import { GraphQLRequestError } from "./client";

interface WithInputErrors {
  errors?: readonly ({ message?: string | null } | null)[] | null;
}

/**
 * Glific mutations report validation failures inside the payload (`errors`) with a 200 response, so `request()`
 * resolves. This turns them into a rejection, so a mutation's `onError` sees them like any other failure.
 */
export function assertNoInputErrors<T extends WithInputErrors>(payload: T | null | undefined): T {
  const messages = (payload?.errors ?? []).flatMap((error) => (error?.message ? [error.message] : []));
  if (!payload || messages.length > 0) {
    const errors = messages.map((message) => ({ message }));
    throw new GraphQLRequestError(messages.join("; ") || "Empty response", errors);
  }
  return payload;
}

/** The message to show for a failed request: the server's own words when it gave any. */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof GraphQLRequestError && error.errors.length > 0)
    return error.errors.map((e) => e.message).join("; ");
  return fallback;
}
