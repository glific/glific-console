import type { TFunction } from "i18next";
import { z } from "zod/mini";

const required = (message: string) => z.string().check(z.trim(), z.minLength(1, message));

export function gupshupSchema(t: TFunction) {
  return z.object({
    appName: required(t("gupshup.errors.appName")),
    apiKey: required(t("gupshup.errors.apiKey")),
    appId: required(t("gupshup.errors.appId")),
  });
}

export type GupshupValues = z.input<ReturnType<typeof gupshupSchema>>;
