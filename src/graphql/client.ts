import { fetchWithSession } from "@/lib/auth";
import { apiBaseUrl } from "@/lib/backend";
import type { TypedDocument } from "./document";

export class GraphQLRequestError extends Error {
  override name = "GraphQLRequestError";
  constructor(
    message: string,
    readonly errors: readonly { message: string; path?: readonly (string | number)[] }[],
    readonly status?: number,
  ) {
    super(message);
  }
}

/** Runs a typed query or mutation against the Glific GraphQL API (`/api`), with the session's access token. */
export async function request<TResult, TVariables>(
  document: TypedDocument<TResult, TVariables>,
  ...[variables]: TVariables extends Record<string, never> ? [] : [TVariables]
): Promise<TResult> {
  const response = await fetchWithSession(apiBaseUrl(), {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ query: document, variables }),
  });
  return readResult<TResult>(response);
}

/**
 * Runs a mutation that takes files. Glific's backend (Absinthe) reads each `Upload` variable as the name of a multipart
 * part, so each file goes in its own part and its variable holds that part's name.
 */
export async function requestWithFiles<
  TResult,
  TVariables,
  TFiles extends Partial<Record<keyof TVariables & string, File>>,
>(
  document: TypedDocument<TResult, TVariables>,
  variables: Omit<TVariables, keyof TFiles>,
  files: TFiles,
): Promise<TResult> {
  const form = new FormData();
  form.append("query", document);
  const fileVariables = Object.fromEntries(Object.keys(files).map((name) => [name, name]));
  form.append("variables", JSON.stringify({ ...variables, ...fileVariables }));
  for (const [name, file] of Object.entries(files)) if (file instanceof File) form.append(name, file);

  // No Content-Type: the browser sets multipart/form-data with its boundary.
  const response = await fetchWithSession(apiBaseUrl(), {
    method: "POST",
    headers: { Accept: "application/json" },
    body: form,
  });
  return readResult<TResult>(response);
}

async function readResult<TResult>(response: Response): Promise<TResult> {
  const body = (await response.json().catch(() => null)) as {
    data?: TResult;
    errors?: GraphQLRequestError["errors"];
  } | null;

  if (!response.ok || !body) {
    throw new GraphQLRequestError(`Request failed: ${response.status}`, body?.errors ?? [], response.status);
  }
  if (body.errors?.length) {
    throw new GraphQLRequestError(body.errors.map((error) => error.message).join("; "), body.errors, response.status);
  }
  return body.data as TResult;
}
