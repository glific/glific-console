import { describe, expect, it } from "vitest";
import { acceptsFile } from "./accepts-file";

describe("acceptsFile", () => {
  it("matches MIME types, wildcards and extensions like the native picker", () => {
    expect(acceptsFile({ name: "logo.png", type: "image/png" }, "image/png,image/jpeg")).toBe(true);
    expect(acceptsFile({ name: "logo.gif", type: "image/gif" }, "image/png,image/jpeg")).toBe(false);
    expect(acceptsFile({ name: "logo.gif", type: "image/gif" }, "image/*")).toBe(true);
    expect(acceptsFile({ name: "LOGO.SVG", type: "" }, ".svg")).toBe(true);
    expect(acceptsFile({ name: "anything.bin", type: "" }, "")).toBe(true);
  });
});
