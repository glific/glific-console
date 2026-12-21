import { HttpResponse, http } from "msw";
import { graphql } from "msw/graphql";

const api = graphql.link("*/api");

const ENGLISH = "1";
const HINDI = "2";

interface MockMessage {
  id: string;
  label: string;
  type: "QUICK_REPLY" | "LIST" | "LOCATION_REQUEST_MESSAGE";
  interactiveContent: string;
  translations: string;
  sendWithTitle: boolean;
  language: { id: string };
  tag: { id: string; label: string } | null;
}

const quickReply = (header: string, text: string, options: string[]) => ({
  type: "quick_reply",
  content: { type: "text", header, text },
  options: options.map((title) => ({ type: "text", title })),
});

function seed(): MockMessage[] {
  const consent = quickReply("Consent", "Can we send you reminders about your child's vaccines?", ["Yes", "No"]);
  const consentHi = quickReply("सहमति", "क्या हम आपको बच्चे के टीकों की याद दिला सकते हैं?", ["हाँ", "नहीं"]);
  const topics = {
    type: "list",
    title: "Topics",
    body: "What would you like to learn about?",
    globalButtons: [{ type: "text", title: "See topics" }],
    items: [
      {
        title: "Health",
        subtitle: "Health",
        options: [
          { type: "text", title: "Nutrition", description: "What to feed your child" },
          { type: "text", title: "Vaccines", description: "When each one is due" },
        ],
      },
      { title: "School", subtitle: "School", options: [{ type: "text", title: "Admissions", description: "" }] },
    ],
  };
  const location = {
    type: "location_request_message",
    body: { type: "text", text: "Share where you are, so we can find the nearest centre." },
    action: { name: "send_location" },
  };
  return [
    {
      id: "1",
      label: "Consent",
      type: "QUICK_REPLY",
      interactiveContent: JSON.stringify(consent),
      translations: JSON.stringify({ [ENGLISH]: consent, [HINDI]: consentHi }),
      sendWithTitle: true,
      language: { id: ENGLISH },
      tag: { id: "1", label: "Onboarding" },
    },
    {
      id: "2",
      label: "Topics",
      type: "LIST",
      interactiveContent: JSON.stringify(topics),
      translations: JSON.stringify({ [ENGLISH]: topics }),
      sendWithTitle: false,
      language: { id: ENGLISH },
      tag: null,
    },
    {
      id: "3",
      label: "Nearest centre",
      type: "LOCATION_REQUEST_MESSAGE",
      interactiveContent: JSON.stringify(location),
      translations: JSON.stringify({ [ENGLISH]: location }),
      sendWithTitle: false,
      language: { id: ENGLISH },
      tag: null,
    },
  ];
}

let messages = seed();

/** Puts the mock messages back as seeded, so tests don't see each other's changes. */
export function resetInteractiveMessageMocks() {
  messages = seed();
}

const find = (id: unknown) => messages.find((message) => message.id === id);

interface Input {
  label?: string;
  type?: MockMessage["type"];
  interactiveContent?: string;
  translations?: string;
  sendWithTitle?: boolean;
  languageId?: string;
  tagId?: string | null;
}

export const interactiveMessageHandlers = [
  api.query("InteractiveMessages", ({ variables }) => {
    const filter = (variables.filter ?? {}) as { term?: string; type?: string; tagIds?: number[] };
    const opts = (variables.opts ?? {}) as { limit?: number; offset?: number };
    const term = filter.term?.toLowerCase() ?? "";
    const found = messages
      .filter(
        (m) =>
          (!term || `${m.label} ${m.tag?.label ?? ""}`.toLowerCase().includes(term)) &&
          (!filter.type || m.type === filter.type) &&
          (!filter.tagIds?.length || (m.tag !== null && filter.tagIds.includes(Number(m.tag.id)))),
      )
      .sort((a, b) => a.label.localeCompare(b.label));
    const offset = opts.offset ?? 0;
    return HttpResponse.json({
      data: {
        interactiveTemplates: found.slice(offset, offset + (opts.limit ?? found.length)),
        countInteractiveTemplates: found.length,
      },
    });
  }),
  api.query("InteractiveMessageOrder", () =>
    HttpResponse.json({
      data: {
        interactiveTemplates: [...messages].sort((a, b) => a.label.localeCompare(b.label)).map(({ id }) => ({ id })),
      },
    }),
  ),
  api.query("InteractiveMessage", ({ variables }) =>
    HttpResponse.json({ data: { interactiveTemplate: { interactiveTemplate: find(variables.id) ?? null } } }),
  ),
  api.query("InteractiveLanguages", () =>
    HttpResponse.json({
      data: {
        currentUser: {
          user: {
            organization: {
              defaultLanguage: { id: ENGLISH },
              activeLanguages: [
                { id: ENGLISH, label: "English", labelLocale: "English", locale: "en" },
                { id: HINDI, label: "Hindi", labelLocale: "हिंदी", locale: "hi" },
              ],
            },
          },
        },
      },
    }),
  ),
  api.query("MessageTags", () =>
    HttpResponse.json({
      data: {
        tags: [
          { id: "1", label: "Onboarding" },
          { id: "2", label: "Reminders" },
        ],
      },
    }),
  ),
  api.mutation("CreateInteractiveMessage", ({ variables }) => {
    const input = variables.input as Input;
    const id = String(Math.max(0, ...messages.map((m) => Number(m.id))) + 1);
    messages.push({
      id,
      label: input.label ?? "",
      type: input.type ?? "QUICK_REPLY",
      interactiveContent: input.interactiveContent ?? "{}",
      translations: input.translations ?? "{}",
      sendWithTitle: Boolean(input.sendWithTitle),
      language: { id: input.languageId ?? ENGLISH },
      tag: input.tagId ? { id: input.tagId, label: input.tagId === "1" ? "Onboarding" : "Reminders" } : null,
    });
    return HttpResponse.json({
      data: { createInteractiveTemplate: { interactiveTemplate: { id }, message: null, errors: null } },
    });
  }),
  api.mutation("UpdateInteractiveMessage", ({ variables }) => {
    const message = find(variables.id);
    const input = variables.input as Input;
    if (!message)
      return HttpResponse.json({ data: { updateInteractiveTemplate: { errors: [{ message: "Not found" }] } } });
    Object.assign(message, {
      label: input.label ?? message.label,
      interactiveContent: input.interactiveContent ?? message.interactiveContent,
      translations: input.translations ?? message.translations,
      sendWithTitle: input.sendWithTitle ?? message.sendWithTitle,
    });
    return HttpResponse.json({
      data: { updateInteractiveTemplate: { interactiveTemplate: { id: message.id }, message: null, errors: null } },
    });
  }),
  api.mutation("DeleteInteractiveMessage", ({ variables }) => {
    messages = messages.filter((message) => message.id !== variables.id);
    return HttpResponse.json({ data: { deleteInteractiveTemplate: { errors: null } } });
  }),
  api.mutation("CopyInteractiveMessage", ({ variables }) => {
    const source = find(variables.id);
    if (!source)
      return HttpResponse.json({ data: { copyInteractiveTemplate: { errors: [{ message: "Not found" }] } } });
    const id = String(Math.max(0, ...messages.map((m) => Number(m.id))) + 1);
    messages.push({
      ...structuredClone(source),
      id,
      label: (variables.input as Input).label ?? source.label,
      tag: null,
    });
    return HttpResponse.json({ data: { copyInteractiveTemplate: { interactiveTemplate: { id }, errors: null } } });
  }),
  http.get("*/flow-editor/validate-media", ({ request }) => {
    const url = new URL(request.url).searchParams.get("url") ?? "";
    const valid = !url.includes("broken");
    return HttpResponse.json({ is_valid: valid, message: valid ? "success" : "This media URL is invalid" });
  }),
];
