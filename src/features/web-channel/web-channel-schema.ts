import type { TFunction } from "i18next";
import { z } from "zod/mini";
import { isHexColour, isNearWhite, normalizeHex } from "./branding";

export const MAX_DISPLAY_NAME = 30;
export const MAX_DESCRIPTION = 140;
// HS256 needs a key of at least 32 bytes; the backend ignores a shorter secret.
export const MIN_SECRET_LENGTH = 32;

const HEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The backend adds https:// to a bare domain, so "example.org" is as valid as a full URL.
export function isWebsite(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return /^[^.\s]+(\.[^.\s]+)+$/.test(url.hostname);
  } catch {
    return false;
  }
}

// Check everything even while another field is invalid, so every error shows at once.
const everyTime = { when: () => true };

/**
 * The current app's rules. Nothing below the switch is on screen while the channel is off, so nothing there is
 * checked then: a hidden error would block every save, including the one that turns the channel off.
 */
export function webChannelSchema(t: TFunction, { savedSecret }: { savedSecret: string }) {
  return z
    .object({
      isActive: z.boolean(),
      logoUrl: z.string(),
      displayName: z.string(),
      primaryColor: z.string(),
      aboutDescription: z.string(),
      aboutWebsite: z.string(),
      aboutAddress: z.string(),
      aboutEmail: z.string(),
      aboutHours: z.string(),
      signingSecret: z.string(),
    })
    .check(
      z.superRefine((values, ctx) => {
        if (!values.isActive) return;
        const fail = (path: keyof typeof values, message: string) =>
          ctx.addIssue({ code: "custom", path: [path], message, input: values[path] });

        if (!values.logoUrl.trim()) fail("logoUrl", t("webChannel.errors.logo"));

        const name = values.displayName.trim();
        if (!name) fail("displayName", t("webChannel.errors.displayName"));
        else if (name.length > MAX_DISPLAY_NAME)
          fail("displayName", t("webChannel.errors.tooLong", { max: MAX_DISPLAY_NAME }));

        const colour = values.primaryColor.trim();
        if (!colour) fail("primaryColor", t("webChannel.errors.colour"));
        else if (!HEX.test(colour)) fail("primaryColor", t("webChannel.errors.colourFormat"));
        else if (isHexColour(normalizeHex(colour)) && isNearWhite(normalizeHex(colour))) {
          fail("primaryColor", t("webChannel.errors.colourWhite"));
        }

        const description = values.aboutDescription.trim();
        if (!description) fail("aboutDescription", t("webChannel.errors.description"));
        else if (description.length > MAX_DESCRIPTION) {
          fail("aboutDescription", t("webChannel.errors.tooLong", { max: MAX_DESCRIPTION }));
        }

        if (!values.aboutWebsite.trim()) fail("aboutWebsite", t("webChannel.errors.website"));
        else if (!isWebsite(values.aboutWebsite)) fail("aboutWebsite", t("webChannel.errors.websiteFormat"));

        if (values.aboutEmail.trim() && !EMAIL.test(values.aboutEmail.trim())) {
          fail("aboutEmail", t("webChannel.errors.email"));
        }

        // Blank is fine only while there is no secret yet: the backend then generates one.
        const secret = values.signingSecret.trim();
        if (!secret && savedSecret) fail("signingSecret", t("webChannel.errors.secretKept"));
        else if (secret && secret.length < MIN_SECRET_LENGTH) {
          fail("signingSecret", t("webChannel.errors.secretLength", { min: MIN_SECRET_LENGTH }));
        }
      }, everyTime),
    );
}

export type WebChannelValues = z.input<ReturnType<typeof webChannelSchema>>;
