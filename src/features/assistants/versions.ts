import type { AssistantVersionsQuery } from "@/graphql/generated/graphql";
import { asNumber, field, parseJson } from "./json";

export type VersionPayload = NonNullable<NonNullable<AssistantVersionsQuery["assistantVersions"]>[number]>;

export type VersionStatus = "ready" | "in_progress" | "failed";

export interface KnowledgeFile {
  fileId: string;
  filename: string;
  fileSize: number | null;
}

export interface AssistantVersion {
  id: string;
  major: number;
  minor: number;
  label: string;
  model: string;
  prompt: string;
  temperature: number | null;
  effort: string | null;
  inputGuardrails: unknown;
  outputGuardrails: unknown;
  status: VersionStatus;
  isLive: boolean;
  /** Set when the backend retired this version (a model migration); it can then only be looked at. */
  deprecatedAt: string | null;
  savedAt: string | null;
  knowledgeBase: { id: string | null; versionId: string | null; files: KnowledgeFile[] } | null;
}

const asStatus = (status: string | null | undefined): VersionStatus =>
  status === "in_progress" || status === "failed" ? status : "ready";

export function toVersion(payload: VersionPayload): AssistantVersion {
  const major = payload.majorVersion ?? 0;
  const minor = payload.minorVersion ?? 0;
  const settings = parseJson(payload.settings);
  const effort = field(settings, "effort");
  const store = payload.vectorStore;
  return {
    id: payload.id as string,
    major,
    minor,
    label: payload.versionLabel || `${major}.${minor}`,
    model: payload.model ?? "",
    prompt: payload.prompt ?? "",
    temperature: asNumber(field(settings, "temperature")),
    effort: typeof effort === "string" && effort ? effort : null,
    inputGuardrails: payload.inputGuardrails,
    outputGuardrails: payload.outputGuardrails,
    status: asStatus(payload.status),
    isLive: Boolean(payload.isLive),
    deprecatedAt: payload.deprecatedAt ?? null,
    savedAt: payload.updatedAt ?? payload.insertedAt ?? null,
    knowledgeBase: store
      ? {
          id: store.id ?? null,
          versionId: store.knowledgeBaseVersionId ?? null,
          files: (store.files ?? []).flatMap((file) =>
            file?.id ? [{ fileId: file.id, filename: file.name ?? file.id, fileSize: file.fileSize ?? null }] : [],
          ),
        }
      : null,
  };
}

/**
 * A version pushed over the socket, merged into the one already known: socket payloads can leave fields out, and a
 * missing prompt or knowledge base mustn't blank what's on screen (or be saved as empty). `deprecatedAt` is taken
 * as sent, since clearing it is how a retired version comes back.
 */
export function mergeVersion(cached: AssistantVersion, payload: VersionPayload): AssistantVersion {
  const next = toVersion({ ...payload, id: payload.id ?? cached.id });
  const settingsSent = payload.settings != null;
  return {
    id: cached.id,
    major: payload.majorVersion ?? cached.major,
    minor: payload.minorVersion ?? cached.minor,
    label: payload.versionLabel || (payload.majorVersion != null ? next.label : cached.label),
    model: payload.model ?? cached.model,
    prompt: payload.prompt ?? cached.prompt,
    temperature: settingsSent ? next.temperature : cached.temperature,
    effort: settingsSent ? next.effort : cached.effort,
    inputGuardrails: payload.inputGuardrails ?? cached.inputGuardrails,
    outputGuardrails: payload.outputGuardrails ?? cached.outputGuardrails,
    status: payload.status ? next.status : cached.status,
    isLive: payload.isLive ?? cached.isLive,
    deprecatedAt: next.deprecatedAt,
    savedAt: next.savedAt ?? cached.savedAt,
    knowledgeBase: payload.vectorStore ? next.knowledgeBase : cached.knowledgeBase,
  };
}

/** Newest first. */
export const sortVersions = (versions: readonly AssistantVersion[]) =>
  [...versions].sort((a, b) => b.major - a.major || b.minor - a.minor);

/** The version shown when none is picked: the live one, else the newest. */
export const defaultVersion = (sorted: readonly AssistantVersion[]) => sorted.find((v) => v.isLive) ?? sorted[0];

export type GoLiveBlock = "live" | "in_progress" | "failed";

export function goLiveBlock(version: AssistantVersion): GoLiveBlock | null {
  if (version.isLive) return "live";
  if (version.status !== "ready") return version.status;
  return null;
}

/**
 * The label a version gets when it goes live: the next major after the highest one. A first version that's
 * already whole (1.0) keeps its label when nothing has been live yet.
 */
export function nextLiveLabel(versions: readonly AssistantVersion[], version: AssistantVersion): string {
  if (!versions.some((v) => v.isLive) && version.minor === 0) return version.label;
  const highest = versions.reduce((max, v) => Math.max(max, v.major), 0);
  return `${highest + 1}.0`;
}
