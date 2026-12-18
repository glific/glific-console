import type { TFunction } from "i18next";
import {
  alignText,
  bodyOptional,
  emptyText,
  type LanguageText,
  LIMITS,
  type MessageForm,
  translatedTitleSent,
  writtenLanguages,
} from "./form-state";

/** Errors keyed by field: `<languageId>.title`, `<languageId>.buttons.1`, `<languageId>.sections.0.options.2.title`, `media`. */
export type FormErrors = Record<string, string>;

const EMOJI = /\p{Extended_Pictographic}/u;

/** The current app's rules, for every language that's saved. */
export function validate(
  form: MessageForm,
  baseLanguageId: string,
  t: TFunction,
  { attachmentAdded = false }: { attachmentAdded?: boolean } = {},
): FormErrors {
  const errors: FormErrors = {};
  const shape = form.texts[baseLanguageId];
  const set = (key: string, message: string) => {
    errors[key] ??= message;
  };
  const max = (key: string, value: string, limit: number) => {
    if (value.length > limit) set(key, t("interactiveMessages.errors.max", { max: limit }));
  };

  for (const languageId of writtenLanguages(form, baseLanguageId)) {
    const own = form.texts[languageId] ?? emptyText();
    // Other languages are checked in the default's shape, as they're saved.
    const text: LanguageText = languageId === baseLanguageId || !shape ? own : alignText(own, shape);
    const at = (field: string) => `${languageId}.${field}`;
    if (languageId === baseLanguageId || translatedTitleSent(form)) {
      const required = languageId === baseLanguageId ? "nameRequired" : "titleRequired";
      if (!text.title.trim()) set(at("title"), t(`interactiveMessages.errors.${required}`));
      max(at("title"), text.title, LIMITS.title);
    }
    if (!text.body.trim() && !bodyOptional(form)) set(at("body"), t("interactiveMessages.errors.bodyRequired"));
    max(at("body"), text.body, LIMITS.body);

    if (form.type === "QUICK_REPLY") {
      max(at("footer"), text.footer, LIMITS.footer);
      const seen = new Set<string>();
      text.buttons.forEach((button, i) => {
        const key = at(`buttons.${i}`);
        if (!button.trim()) set(key, t("interactiveMessages.errors.required"));
        max(key, button, LIMITS.button);
        if (seen.has(button.trim())) set(key, t("interactiveMessages.errors.uniqueButton"));
        seen.add(button.trim());
      });
    }

    if (form.type === "LIST") {
      if (!text.listButton.trim()) set(at("listButton"), t("interactiveMessages.errors.required"));
      max(at("listButton"), text.listButton, LIMITS.listButton);
      const seen = new Set<string>();
      text.sections.forEach((section, s) => {
        if (!section.title.trim()) set(at(`sections.${s}.title`), t("interactiveMessages.errors.required"));
        max(at(`sections.${s}.title`), section.title, LIMITS.sectionTitle);
        section.options.forEach((option, o) => {
          const key = at(`sections.${s}.options.${o}.title`);
          if (!option.title.trim()) set(key, t("interactiveMessages.errors.required"));
          if (EMOJI.test(option.title)) set(key, t("interactiveMessages.errors.noEmoji"));
          max(key, option.title, LIMITS.optionTitle);
          if (seen.has(option.title.trim())) set(key, t("interactiveMessages.errors.uniqueOption"));
          seen.add(option.title.trim());
          max(at(`sections.${s}.options.${o}.description`), option.description, LIMITS.optionDescription);
        });
      });
    }
  }

  if (form.type === "QUICK_REPLY" && form.media && !form.media.url.trim()) {
    set("media", t("interactiveMessages.errors.mediaUrl"));
  }
  if (form.type === "QUICK_REPLY" && attachmentAdded && !form.media) {
    set("media", t("interactiveMessages.errors.mediaMissing"));
  }
  return errors;
}

export const GAPS = ["name", "title", "body", "buttons", "list", "attachment", "footer"] as const;
export type Gap = (typeof GAPS)[number];

/** What's still missing, in the form's order, for the summary at its top. */
export function gapsOf(errors: FormErrors, baseLanguageId: string): Gap[] {
  const found = new Set<Gap>();
  for (const key of Object.keys(errors)) {
    if (key === "media") {
      found.add("attachment");
      continue;
    }
    const [languageId, field] = key.split(".");
    if (field === "title") found.add(languageId === baseLanguageId ? "name" : "title");
    else if (field === "body") found.add("body");
    else if (field === "buttons") found.add("buttons");
    else if (field === "listButton" || field === "sections") found.add("list");
    else if (field === "footer") found.add("footer");
  }
  return GAPS.filter((gap) => found.has(gap));
}

/**
 * The first language with an error, so saving can switch to it and show what's wrong. The attachment is shown on the
 * default language's tab only, so its error leads there.
 */
export const languageWithError = (errors: FormErrors, baseLanguageId: string) => {
  const first = Object.keys(errors)[0];
  if (!first) return undefined;
  return first === "media" ? baseLanguageId : first.split(".")[0];
};
