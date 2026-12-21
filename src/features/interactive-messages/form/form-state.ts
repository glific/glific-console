import type { InteractiveTemplateInput } from "@/graphql/generated/graphql";
import type { InteractiveMessage } from "../api";
import { type ListSection, type Media, type MessageContent, type MessageType, serializeContent } from "../content";

/** What a person writes in one language. Buttons, options and sections are added in the default language only. */
export interface LanguageText {
  title: string;
  body: string;
  footer: string;
  buttons: string[];
  listButton: string;
  sections: ListSection[];
}

export interface MessageForm {
  type: MessageType;
  sendWithTitle: boolean;
  tagId: string | null;
  media: Media | null;
  /** Links with contact variables can't be checked in advance; the person takes responsibility for them. */
  dynamicMedia: boolean;
  /** By language ID; a language with nothing written isn't saved. */
  texts: Record<string, LanguageText>;
}

export const LIMITS = {
  title: 60,
  // WhatsApp's limit for an interactive message's text.
  body: 1024,
  footer: 60,
  button: 20,
  buttons: 3,
  listButton: 20,
  sectionTitle: 24,
  optionTitle: 24,
  optionDescription: 72,
  options: 10,
} as const;

const emptySection = (): ListSection => ({ title: "", options: [{ title: "", description: "" }] });

export const emptyText = (): LanguageText => ({
  title: "",
  body: "",
  footer: "",
  buttons: [""],
  listButton: "",
  sections: [emptySection()],
});

export const newForm = (defaultLanguageId: string): MessageForm => ({
  type: "QUICK_REPLY",
  sendWithTitle: false,
  tagId: null,
  media: null,
  dynamicMedia: false,
  texts: { [defaultLanguageId]: emptyText() },
});

function textOf(content: MessageContent, title: string): LanguageText {
  const base = { ...emptyText(), title, body: content.body };
  if (content.type === "QUICK_REPLY") {
    return { ...base, title: content.header || title, footer: content.footer, buttons: content.buttons };
  }
  if (content.type === "LIST") {
    return { ...base, title: content.header || title, listButton: content.listButton, sections: content.sections };
  }
  return base;
}

const VARIABLE = /@[\w.]+/;

export function formFromMessage(message: InteractiveMessage): MessageForm {
  const texts: Record<string, LanguageText> = {};
  for (const [languageId, content] of message.translations) texts[languageId] = textOf(content, message.label);
  const media = message.content?.type === "QUICK_REPLY" ? message.content.media : null;
  return {
    type: message.type,
    sendWithTitle: message.sendWithTitle,
    tagId: message.tag?.id ?? null,
    media,
    dynamicMedia: Boolean(media && VARIABLE.test(media.url)),
    texts,
  };
}

const written = (text: LanguageText | undefined) =>
  Boolean(
    text &&
      (text.title.trim() ||
        text.body.trim() ||
        text.footer.trim() ||
        text.listButton.trim() ||
        text.buttons.some((b) => b.trim()) ||
        text.sections.some((s) => s.title.trim() || s.options.some((o) => o.title.trim() || o.description.trim()))),
  );

/** The languages saved: the default always, the others once something is written in them. */
export const writtenLanguages = (form: MessageForm, defaultLanguageId: string) =>
  Object.keys(form.texts).filter((id) => id === defaultLanguageId || written(form.texts[id]));

/**
 * Another language takes the default's shape: the same buttons, sections and options, with its own words. Text it
 * already has is kept where it lines up; anything added in the default since starts empty.
 */
export function alignText(text: LanguageText | undefined, shape: LanguageText): LanguageText {
  const own = text ?? emptyText();
  return {
    ...own,
    buttons: shape.buttons.map((_, i) => own.buttons[i] ?? ""),
    sections: shape.sections.map((section, i) => ({
      title: own.sections[i]?.title ?? "",
      options: section.options.map((_, j) => ({
        title: own.sections[i]?.options[j]?.title ?? "",
        description: own.sections[i]?.options[j]?.description ?? "",
      })),
    })),
  };
}

export function contentOf(form: MessageForm, text: LanguageText): MessageContent {
  switch (form.type) {
    case "QUICK_REPLY":
      return {
        type: "QUICK_REPLY",
        header: text.title,
        body: text.body,
        footer: text.footer,
        media: form.media?.url ? form.media : null,
        buttons: text.buttons,
      };
    case "LIST":
      return {
        type: "LIST",
        header: text.title,
        body: text.body,
        listButton: text.listButton,
        sections: text.sections,
      };
    case "LOCATION_REQUEST_MESSAGE":
      return { type: "LOCATION_REQUEST_MESSAGE", body: text.body };
  }
}

/**
 * Whether a translation's title is sent: only lists and reply buttons without an attachment carry a title in the
 * message. Otherwise only the default language's title is kept, as the message's name.
 */
export const translatedTitleSent = (form: MessageForm) =>
  form.type === "LIST" || (form.type === "QUICK_REPLY" && !form.media);

/** As in the current app, reply buttons with a document attached may have no text. */
export const bodyOptional = (form: MessageForm) => form.type === "QUICK_REPLY" && form.media?.kind === "document";

/** The backend's input: the default language's content, and every written language under `translations`. */
export function toInput(form: MessageForm, baseLanguageId: string): InteractiveTemplateInput {
  const shape = form.texts[baseLanguageId] ?? emptyText();
  const translations = Object.fromEntries(
    writtenLanguages(form, baseLanguageId).map((id) => [
      id,
      serializeContent(contentOf(form, id === baseLanguageId ? shape : alignText(form.texts[id], shape))),
    ]),
  );
  return {
    label: shape.title.trim(),
    type: form.type,
    languageId: baseLanguageId,
    sendWithTitle: form.sendWithTitle,
    tagId: form.tagId,
    interactiveContent: JSON.stringify(serializeContent(contentOf(form, shape))),
    translations: JSON.stringify(translations),
  };
}
