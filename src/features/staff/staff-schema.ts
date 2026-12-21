import type { TFunction } from "i18next";
import { z } from "zod/mini";

export function staffSchema(t: TFunction) {
  return z.object({
    name: z.string().check(z.trim(), z.minLength(1, t("staff.errors.name"))),
    roleIds: z.array(z.string()).check(z.minLength(1, t("staff.errors.roles"))),
    groupIds: z.array(z.string()),
    isRestricted: z.boolean(),
  });
}
