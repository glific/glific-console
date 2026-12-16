import { describe, expect, it } from "vitest";
import { version } from "./test-version";
import {
  defaultVersion,
  goLiveBlock,
  mergeVersion,
  nextLiveLabel,
  sortVersions,
  type VersionPayload,
} from "./versions";

/** A socket push with only the given fields; the rest arrive as null. */
const push = (fields: Partial<VersionPayload>): VersionPayload => ({
  id: null,
  majorVersion: null,
  minorVersion: null,
  versionLabel: null,
  model: null,
  prompt: null,
  settings: null,
  inputGuardrails: null,
  outputGuardrails: null,
  status: null,
  isLive: null,
  deprecatedAt: null,
  insertedAt: null,
  updatedAt: null,
  vectorStore: null,
  ...fields,
});

describe("versions", () => {
  const versions = sortVersions([version("a", 1, 0), version("c", 2, 1), version("b", 2, 0, { isLive: true })]);

  it("sorts newest first and shows the live one by default", () => {
    expect(versions.map((v) => v.label)).toEqual(["2.1", "2.0", "1.0"]);
    expect(defaultVersion(versions)?.id).toBe("b");
  });

  it("goes live as the next major, or keeps a first whole version's label", () => {
    expect(nextLiveLabel(versions, version("c", 2, 1))).toBe("3.0");
    expect(nextLiveLabel([version("a", 1, 0)], version("a", 1, 0))).toBe("1.0");
    expect(nextLiveLabel([version("a", 1, 0), version("b", 1, 1)], version("b", 1, 1))).toBe("2.0");
  });

  it("says why a version can't go live", () => {
    expect(goLiveBlock(version("a", 1, 0, { isLive: true }))).toBe("live");
    expect(goLiveBlock(version("a", 1, 0, { status: "in_progress" }))).toBe("in_progress");
    expect(goLiveBlock(version("a", 1, 0, { status: "failed" }))).toBe("failed");
    expect(goLiveBlock(version("a", 1, 0))).toBeNull();
  });
});

describe("a version pushed over the socket", () => {
  const cached = version("a", 2, 1, {
    prompt: "Keep it short.",
    knowledgeBase: { id: "vs", versionId: "kbv", files: [] },
    deprecatedAt: "2026-12-09T00:00:00Z",
  });

  it("keeps what's known where the push leaves fields out", () => {
    const merged = mergeVersion(cached, push({ id: "a", status: "ready" }));
    expect(merged.prompt).toBe("Keep it short.");
    expect(merged.model).toBe("gpt-4o");
    expect(merged.knowledgeBase?.versionId).toBe("kbv");
    expect(merged.label).toBe("2.1");
  });

  it("takes what the push sends, and clears a retirement it no longer carries", () => {
    const merged = mergeVersion(cached, push({ id: "a", status: "in_progress", isLive: true, prompt: "New" }));
    expect(merged).toMatchObject({ status: "in_progress", isLive: true, prompt: "New", deprecatedAt: null });
  });
});
