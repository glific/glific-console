/**
 * An interactive message's content as the backend stores it (`interactiveContent`, and the same shape per language
 * in `translations`), turned into one model the list, the preview and the form share, and back again.
 */

export type MessageType = "QUICK_REPLY" | "LIST" | "LOCATION_REQUEST_MESSAGE";
export const MESSAGE_TYPES: readonly MessageType[] = ["QUICK_REPLY", "LIST", "LOCATION_REQUEST_MESSAGE"];

export type MediaKind = "image" | "video" | "document";

export interface Media {
  kind: MediaKind;
  url: string;
}

export interface ListOption {
  title: string;
  description: string;
}

export interface ListSection {
  title: string;
  options: ListOption[];
}

export type MessageContent =
  | { type: "QUICK_REPLY"; header: string; body: string; footer: string; media: Media | null; buttons: string[] }
  | { type: "LIST"; header: string; body: string; listButton: string; sections: ListSection[] }
  | { type: "LOCATION_REQUEST_MESSAGE"; body: string };

type Json = Record<string, unknown>;

const isRecord = (value: unknown): value is Json => typeof value === "object" && value !== null;
const text = (value: unknown) => (typeof value === "string" ? value : "");
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** The API sends Json fields parsed or as a string. */
export function parseJson(raw: unknown): unknown {
  if (typeof raw !== "string") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

const MEDIA_KIND: Record<string, MediaKind> = { image: "image", video: "video", file: "document" };

export function parseContent(raw: unknown): MessageContent | null {
  const content = parseJson(raw);
  if (!isRecord(content)) return null;
  switch (content.type) {
    case "quick_reply": {
      const inner = isRecord(content.content) ? content.content : {};
      const kind = MEDIA_KIND[text(inner.type)];
      return {
        type: "QUICK_REPLY",
        header: text(inner.header),
        body: text(inner.text),
        footer: text(inner.caption),
        media: kind && text(inner.url) ? { kind, url: text(inner.url) } : null,
        buttons: list(content.options).map((option) => (isRecord(option) ? text(option.title) : "")),
      };
    }
    case "list":
      return {
        type: "LIST",
        header: text(content.title),
        body: text(content.body),
        listButton: list(content.globalButtons).map((b) => (isRecord(b) ? text(b.title) : ""))[0] ?? "",
        sections: list(content.items).flatMap((item) =>
          isRecord(item)
            ? [
                {
                  title: text(item.title),
                  options: list(item.options).flatMap((o) =>
                    isRecord(o) ? [{ title: text(o.title), description: text(o.description) }] : [],
                  ),
                },
              ]
            : [],
        ),
      };
    case "location_request_message":
      return { type: "LOCATION_REQUEST_MESSAGE", body: text(isRecord(content.body) ? content.body.text : "") };
    default:
      return null;
  }
}

const MEDIA_TYPE: Record<MediaKind, string> = { image: "image", video: "video", document: "file" };

/** The backend's shape. A document also names its file, after the last part of its link, as the current app does. */
export function serializeContent(content: MessageContent): Json {
  switch (content.type) {
    case "QUICK_REPLY": {
      const caption = content.footer ? { caption: content.footer } : {};
      const inner: Json = content.media
        ? {
            type: MEDIA_TYPE[content.media.kind],
            url: content.media.url,
            text: content.body,
            ...(content.media.kind === "document" ? { filename: content.media.url.split("/").pop() ?? "" } : {}),
            ...caption,
          }
        : { type: "text", header: content.header, text: content.body, ...caption };
      return {
        type: "quick_reply",
        content: inner,
        options: content.buttons.map((title) => ({ type: "text", title })),
      };
    }
    case "LIST":
      return {
        type: "list",
        title: content.header,
        body: content.body,
        globalButtons: [{ type: "text", title: content.listButton }],
        // The backend expects a subtitle on each section; the current app always sends the title.
        items: content.sections.map((section) => ({
          title: section.title,
          subtitle: section.title,
          options: section.options.map((option) => ({ type: "text", ...option })),
        })),
      };
    case "LOCATION_REQUEST_MESSAGE":
      return {
        type: "location_request_message",
        body: { type: "text", text: content.body },
        action: { name: "send_location" },
      };
  }
}

/** The content in each language it's written in, keyed by language ID. */
export function parseTranslations(raw: unknown): Map<string, MessageContent> {
  const translations = parseJson(raw);
  const byLanguage = new Map<string, MessageContent>();
  if (!isRecord(translations)) return byLanguage;
  for (const [languageId, value] of Object.entries(translations)) {
    const content = parseContent(value);
    if (content) byLanguage.set(languageId, content);
  }
  return byLanguage;
}

export const optionCount = (content: MessageContent | null) =>
  content?.type === "LIST" ? content.sections.reduce((count, section) => count + section.options.length, 0) : 0;
