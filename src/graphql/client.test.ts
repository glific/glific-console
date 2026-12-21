import { HttpResponse, http } from "msw";
import { createGraphQLSubscriptionHandler } from "msw/graphql";
import { describe, expect, it, vi } from "vitest";
import { getSession, setSession } from "@/lib/session";
import { mockSession } from "@/mocks/auth";
import { glificApi } from "@/mocks/handlers";
import { worker } from "@/test/msw";
import { GraphQLRequestError, request, requestWithFiles } from "./client";
import type { TypedDocument } from "./document";
import { subscribe } from "./subscriptions";

// Not in the schema, so cast rather than graphql(), which codegen would type-check against it.
const ping = "query Ping { ping }" as TypedDocument<{ ping: string }, Record<string, never>>;

describe("GraphQL request", () => {
  it("sends the query with the access token and returns data", async () => {
    let authorization: string | null = null;
    worker.use(
      glificApi.query("Ping", ({ request: req }) => {
        authorization = req.headers.get("authorization");
        return HttpResponse.json({ data: { ping: "pong" } });
      }),
    );
    setSession(mockSession());
    await expect(request(ping)).resolves.toEqual({ ping: "pong" });
    expect(authorization).toBe(getSession()?.access_token);
  });

  it("throws GraphQL errors and signs out on 401", async () => {
    worker.use(
      glificApi.query("Ping", () => HttpResponse.json({ errors: [{ message: "Unauthorized", path: ["ping"] }] })),
    );
    await expect(request(ping)).rejects.toMatchObject({ name: "GraphQLRequestError", message: "Unauthorized" });

    setSession(mockSession());
    worker.use(http.post("*/api", () => HttpResponse.json({ error: "expired" }, { status: 401 })));
    const error = await request(ping).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(GraphQLRequestError);
    expect((error as GraphQLRequestError).status).toBe(401);
    expect(getSession()).toBeNull();
  });
});

describe("GraphQL subscriptions", () => {
  it("receives published messages over graphql-transport-ws with the auth token", async () => {
    setSession(mockSession());
    const subscription = createGraphQLSubscriptionHandler("*/socket");
    worker.use(
      subscription("ReceivedMessage", ({ subscription: sub }) => {
        sub.publish({ data: { receivedMessage: { id: "m1", body: "Hi" } } });
      }),
    );
    const receivedMessage =
      "subscription ReceivedMessage($organizationId: ID!) { receivedMessage(organizationId: $organizationId) { id body } }" as TypedDocument<
        { receivedMessage: { id: string; body: string } },
        { organizationId: string }
      >;
    const next = vi.fn();
    const unsubscribe = subscribe(receivedMessage, { organizationId: "1" }, { next });
    await expect.poll(() => next.mock.calls.length, { timeout: 5000 }).toBe(1);
    expect(next).toHaveBeenCalledWith({ receivedMessage: { id: "m1", body: "Hi" } });
    unsubscribe();
  });

  it("sends files as multipart parts, each named by its variable", async () => {
    let sent: { query: string; variables: unknown; file: File | null } | null = null;
    worker.use(
      http.post("*/api", async ({ request: req }) => {
        const form = await req.formData();
        sent = {
          query: String(form.get("query")),
          variables: JSON.parse(String(form.get("variables"))),
          file: form.get("media") as File | null,
        };
        return HttpResponse.json({ data: { upload: "https://example.org/a.png" } });
      }),
    );
    setSession(mockSession());
    const upload = "mutation Upload($media: Upload!, $folder: String) { upload }" as TypedDocument<
      { upload: string },
      { media: unknown; folder: string }
    >;
    const file = new File(["png"], "a.png", { type: "image/png" });
    await expect(requestWithFiles(upload, { folder: "logos" }, { media: file })).resolves.toEqual({
      upload: "https://example.org/a.png",
    });
    expect(sent).toMatchObject({ query: upload, variables: { folder: "logos", media: "media" } });
    expect(await (sent as unknown as { file: File }).file.text()).toBe("png");
  });
});
