import { describe, expect, it } from "vitest";
import { webChannelUrl } from "./web-channel-url";

describe("webChannelUrl", () => {
  it("puts the chat on the console's own domain", () => {
    expect(webChannelUrl("protsahan", "protsahan.glific.com", null)).toBe("https://web.protsahan.glific.com");
    expect(webChannelUrl("protsahan", "protsahan.staging.glific.com", null)).toBe(
      "https://web.protsahan.staging.glific.com",
    );
  });

  it("falls back to glific.com on a bare host, and prefers a configured address", () => {
    expect(webChannelUrl("protsahan", "localhost", null)).toBe("https://web.protsahan.glific.com");
    expect(webChannelUrl("protsahan", "glific.test", "https://web.glific.test:3333/")).toBe(
      "https://web.glific.test:3333",
    );
  });
});
