import { HttpResponse } from "msw";
import { createGraphQLSubscriptionHandler, graphql } from "msw/graphql";

const api = graphql.link("*/api");
const socket = createGraphQLSubscriptionHandler("*/socket");

interface MockVersion {
  id: string;
  majorVersion: number;
  minorVersion: number;
  versionLabel: string;
  model: string;
  prompt: string;
  settings: string;
  inputGuardrails: string;
  outputGuardrails: string;
  status: string;
  isLive: boolean;
  deprecatedAt: string | null;
  insertedAt: string;
  updatedAt: string;
  vectorStore: { id: string; knowledgeBaseVersionId: string; files: { id: string; name: string; fileSize: number }[] };
}

interface MockAssistant {
  id: string;
  assistantDisplayId: string;
  name: string;
  versions: MockVersion[];
  lastEvaluationSummary: string | null;
  updatedAt: string;
}

export const assistantModels = [
  {
    modelName: "gpt-4o",
    completionType: ["text"],
    config: JSON.stringify({ temperature: { min: 0, max: 2, default: 1, description: "Higher is more varied." } }),
    badge: "Best value",
    category: "recommended",
  },
  {
    modelName: "gpt-5",
    completionType: ["text"],
    config: JSON.stringify({
      effort: { options: ["low", "medium", "high"], default: "medium", description: "More effort, slower replies." },
    }),
    badge: null,
    category: "all",
  },
  {
    modelName: "gpt-4-turbo",
    completionType: ["text"],
    config: JSON.stringify({ temperature: { min: 0, max: 2, default: 1 } }),
    badge: null,
    category: "to_be_deprecated",
  },
  { modelName: "whisper-1", completionType: ["audio"], config: "{}", badge: null, category: "all" },
];

const PROMPT =
  "You are Didi, a health helper for new mothers. Answer only from the handbook, in the language you're asked in. " +
  "If the handbook doesn't cover it, say so and suggest calling the helpline.";

function version(id: string, major: number, minor: number, overrides: Partial<MockVersion> = {}): MockVersion {
  return {
    id,
    majorVersion: major,
    minorVersion: minor,
    versionLabel: `${major}.${minor}`,
    model: "gpt-4o",
    prompt: PROMPT,
    settings: JSON.stringify({ temperature: 0.2 }),
    inputGuardrails: JSON.stringify([{ type: "pii_remover" }]),
    outputGuardrails: "[]",
    status: "ready",
    isLive: false,
    deprecatedAt: null,
    insertedAt: "2026-11-20T10:00:00Z",
    updatedAt: "2026-11-20T10:00:00Z",
    vectorStore: {
      id: "vs-1",
      knowledgeBaseVersionId: "kbv-1",
      files: [{ id: "file-1", name: "mother-and-child-handbook.pdf", fileSize: 1_048_576 }],
    },
    ...overrides,
  };
}

function seed(): MockAssistant[] {
  return [
    {
      id: "1",
      assistantDisplayId: "asst_didi",
      name: "Didi health helper",
      versions: [
        version("10", 1, 0, { deprecatedAt: "2026-12-09T10:00:00Z", prompt: `${PROMPT} The first one.` }),
        version("11", 2, 0, { isLive: true }),
        version("12", 2, 1, { prompt: `${PROMPT} Keep it short.` }),
      ],
      lastEvaluationSummary: JSON.stringify({ overall_score: 4.2 }),
      updatedAt: "2026-11-21T10:00:00Z",
    },
    {
      id: "2",
      assistantDisplayId: "asst_schemes",
      name: "Government schemes guide",
      versions: [version("21", 1, 0, { model: "gpt-4-turbo" })],
      lastEvaluationSummary: null,
      updatedAt: "2026-11-19T10:00:00Z",
    },
  ];
}

let assistants = seed();

/** Puts the mock assistants back as seeded, so tests don't see each other's changes. */
export function resetAssistantMocks() {
  assistants = seed();
}

const find = (id: unknown) => assistants.find((assistant) => assistant.id === id);
const sorted = (versions: MockVersion[]) =>
  [...versions].sort((a, b) => b.majorVersion - a.majorVersion || b.minorVersion - a.minorVersion);

function summary(assistant: MockAssistant) {
  const live = assistant.versions.find((v) => v.isLive);
  return {
    id: assistant.id,
    assistantDisplayId: assistant.assistantDisplayId,
    name: assistant.name,
    liveVersionLabel: live?.versionLabel ?? null,
    activeConfigVersionId: live?.id ?? null,
    lastEvaluationSummary: assistant.lastEvaluationSummary,
    updatedAt: assistant.updatedAt,
  };
}

function detail(assistant: MockAssistant) {
  const latest = sorted(assistant.versions)[0];
  return {
    id: assistant.id,
    assistantDisplayId: assistant.assistantDisplayId,
    name: assistant.name,
    model: latest?.model ?? "gpt-4o",
    instructions: latest?.prompt ?? "",
    temperature: null,
    effort: null,
    cloneStatus: "completed",
    vectorStore: latest?.vectorStore ?? null,
  };
}

interface Input {
  name?: string;
  model?: string;
  instructions?: string;
  temperature?: number;
  effort?: string;
  inputGuardrails?: string;
  outputGuardrails?: string;
}

function addVersion(assistant: MockAssistant, input: Input, major: number, minor: number) {
  const now = new Date().toISOString();
  assistant.versions.push(
    version(String(Date.now()), major, minor, {
      model: input.model ?? "gpt-4o",
      prompt: input.instructions ?? "",
      settings: JSON.stringify({ temperature: input.temperature, effort: input.effort }),
      inputGuardrails: input.inputGuardrails ?? "[]",
      outputGuardrails: input.outputGuardrails ?? "[]",
      insertedAt: now,
      updatedAt: now,
    }),
  );
  assistant.updatedAt = now;
}

export const assistantHandlers = [
  socket("AssistantConfigVersionUpdated", () => {}),
  api.query("Assistants", ({ variables }) => {
    const term = String((variables.filter as { nameOrAssistantId?: string } | undefined)?.nameOrAssistantId ?? "");
    const opts = (variables.opts ?? {}) as { limit?: number; offset?: number };
    const found = [...assistants]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((a) => !term || `${a.name} ${a.assistantDisplayId}`.toLowerCase().includes(term.toLowerCase()));
    const offset = opts.offset ?? 0;
    return HttpResponse.json({
      data: {
        assistants: found.slice(offset, offset + (opts.limit ?? found.length)).map(summary),
        countAssistants: found.length,
      },
    });
  }),
  api.query("Assistant", ({ variables }) => {
    const assistant = find(variables.id);
    return HttpResponse.json({ data: { assistant: { assistant: assistant ? detail(assistant) : null } } });
  }),
  api.query("AssistantVersions", ({ variables }) =>
    HttpResponse.json({ data: { assistantVersions: find(variables.assistantId)?.versions ?? [] } }),
  ),
  api.query("AssistantModels", () => HttpResponse.json({ data: { kaapiModels: assistantModels } })),
  api.mutation("CreateAssistant", ({ variables }) => {
    const input = variables.input as Input;
    const id = String(assistants.length + 100);
    const assistant: MockAssistant = {
      id,
      assistantDisplayId: `asst_${id}`,
      name: input.name ?? "Untitled assistant",
      versions: [],
      lastEvaluationSummary: null,
      updatedAt: new Date().toISOString(),
    };
    addVersion(assistant, input, 1, 0);
    assistants.push(assistant);
    return HttpResponse.json({ data: { createAssistant: { assistant: { id }, errors: null } } });
  }),
  api.mutation("UpdateAssistant", ({ variables }) => {
    const assistant = find(variables.id);
    const input = variables.input as Input;
    if (!assistant) return HttpResponse.json({ data: { updateAssistant: { errors: [{ message: "Not found" }] } } });
    if (input.name) assistant.name = input.name;
    if (input.instructions !== undefined) {
      const latest = sorted(assistant.versions)[0];
      addVersion(assistant, input, latest?.majorVersion ?? 1, (latest?.minorVersion ?? -1) + 1);
    }
    return HttpResponse.json({ data: { updateAssistant: { errors: null } } });
  }),
  api.mutation("SetLiveVersion", ({ variables }) => {
    const assistant = find(variables.assistantId);
    const picked = assistant?.versions.find((v) => v.id === variables.versionId);
    if (!assistant || !picked)
      return HttpResponse.json({ data: { setLiveVersion: { errors: [{ message: "Not found" }] } } });
    const major = Math.max(...assistant.versions.map((v) => v.majorVersion)) + 1;
    for (const v of assistant.versions) v.isLive = false;
    assistant.versions.push({
      ...picked,
      id: String(Date.now()),
      majorVersion: major,
      minorVersion: 0,
      versionLabel: `${major}.0`,
      isLive: true,
    });
    return HttpResponse.json({ data: { setLiveVersion: { errors: null } } });
  }),
  api.mutation("DeleteAssistant", ({ variables }) => {
    assistants = assistants.filter((assistant) => assistant.id !== variables.id);
    return HttpResponse.json({ data: { deleteAssistant: { errors: null } } });
  }),
  api.mutation("CloneAssistant", ({ variables }) => {
    const source = find(variables.id);
    if (source) {
      assistants.push({
        ...structuredClone(source),
        id: String(assistants.length + 200),
        assistantDisplayId: `${source.assistantDisplayId}_copy`,
        name: `Copy of ${source.name}`,
        updatedAt: new Date().toISOString(),
      });
    }
    return HttpResponse.json({ data: { cloneAssistant: { message: null, errors: null } } });
  }),
  api.mutation("GeneratePrompt", () =>
    HttpResponse.json({
      data: { generatePrompt: { promptGeneration: { id: "pg-1", status: "pending" }, errors: null } },
    }),
  ),
  api.query("PromptGeneration", () =>
    HttpResponse.json({
      data: {
        promptGeneration: {
          promptGeneration: { id: "pg-1", status: "ready", generatedPrompt: PROMPT, errorMessage: null },
          errors: null,
        },
      },
    }),
  ),
];
