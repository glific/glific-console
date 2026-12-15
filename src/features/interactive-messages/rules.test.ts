import i18next from "i18next";
import { describe, expect, it } from "vitest";
import { type MessageContent, parseContent, parseTranslations, serializeContent } from "./content";
import { alignText, emptyText, type MessageForm, newForm, toInput, writtenLanguages } from "./form/form-state";
import { validate } from "./form/validate";

const t = i18next.t;

const examples: MessageContent[] = [
  {
    type: "QUICK_REPLY",
    header: "Consent",
    body: "Can we?",
    footer: "Reply below",
    media: null,
    buttons: ["Yes", "No"],
  },
  {
    type: "QUICK_REPLY",
    header: "",
    body: "Read this",
    footer: "",
    media: { kind: "document", url: "https://example.org/files/guide.pdf" },
    buttons: ["Done"],
  },
  {
    type: "LIST",
    header: "Topics",
    body: "Pick one",
    listButton: "See topics",
    sections: [{ title: "Health", options: [{ title: "Nutrition", description: "Food" }] }],
  },
  { type: "LOCATION_REQUEST_MESSAGE", body: "Where are you?" },
];

describe("content", () => {
  it.each(examples)("round-trips a $type message through the backend's shape", (content) => {
    expect(parseContent(serializeContent(content))).toEqual(content);
    expect(parseContent(JSON.stringify(serializeContent(content)))).toEqual(content);
  });

  it("names a document after its link, and gives each section a subtitle, as the backend expects", () => {
    expect(serializeContent(examples[1] as MessageContent)).toMatchObject({
      content: { type: "file", filename: "guide.pdf" },
    });
    expect(serializeContent(examples[2] as MessageContent)).toMatchObject({
      items: [{ title: "Health", subtitle: "Health" }],
    });
  });

  it("reads translations keyed by language, skipping anything unreadable", () => {
    const translations = parseTranslations(
      JSON.stringify({ "1": serializeContent(examples[3] as MessageContent), "2": { type: "unknown" } }),
    );
    expect([...translations.keys()]).toEqual(["1"]);
    expect(parseContent("not json")).toBeNull();
  });
});

function form(overrides: Partial<MessageForm> = {}): MessageForm {
  return {
    ...newForm("1"),
    texts: { "1": { ...emptyText(), title: "Consent", body: "Can we?", buttons: ["Yes", "No"] } },
    ...overrides,
  };
}

describe("the form", () => {
  it("gives another language the default's buttons and options, keeping what lines up", () => {
    const shape = { ...emptyText(), buttons: ["Yes", "No", "Later"] };
    expect(alignText({ ...emptyText(), buttons: ["हाँ"] }, shape).buttons).toEqual(["हाँ", "", ""]);
  });

  it("saves the default language as the message, and every written language as a translation", () => {
    const written = form({
      texts: {
        ...form().texts,
        "2": { ...emptyText(), title: "सहमति", body: "क्या?", buttons: ["हाँ", "नहीं"] },
        "3": emptyText(),
      },
    });
    expect(writtenLanguages(written, "1")).toEqual(["1", "2"]);
    const input = toInput(written, "1");
    expect(input).toMatchObject({ label: "Consent", type: "QUICK_REPLY", languageId: "1" });
    const translations = JSON.parse(input.translations as string);
    expect(Object.keys(translations)).toEqual(["1", "2"]);
    expect(translations["2"].options).toEqual([
      { type: "text", title: "हाँ" },
      { type: "text", title: "नहीं" },
    ]);
  });

  it("checks the current app's limits in every saved language", () => {
    const long = "x".repeat(21);
    const errors = validate(
      form({
        texts: {
          "1": { ...emptyText(), title: "", body: "Hi", buttons: ["Yes", "Yes", long] },
          "2": { ...emptyText(), title: "हिंदी", body: "", buttons: ["हाँ", "नहीं", "बाद में"] },
        },
      }),
      "1",
      t,
    );
    expect(Object.keys(errors).sort()).toEqual(["1.buttons.1", "1.buttons.2", "1.title", "2.body"]);
  });

  it("needs unique, emoji-free list options and a list button", () => {
    const errors = validate(
      {
        ...newForm("1"),
        type: "LIST",
        texts: {
          "1": {
            ...emptyText(),
            title: "Topics",
            body: "Pick",
            sections: [
              { title: "A", options: [{ title: "Same", description: "" }] },
              {
                title: "B",
                options: [
                  { title: "Same", description: "" },
                  { title: "Go 🚀", description: "" },
                ],
              },
            ],
          },
        },
      },
      "1",
      t,
    );
    expect(Object.keys(errors).sort()).toEqual([
      "1.listButton",
      "1.sections.1.options.0.title",
      "1.sections.1.options.1.title",
    ]);
  });
});
