import type { TFunction } from "i18next";
import { z } from "zod/mini";
import { authFields } from "@/features/auth/auth-schemas";

export function passwordSchema(t: TFunction) {
  const fields = authFields(t);
  return z.object({ otp: fields.code, password: fields.newPassword });
}

export type PasswordValues = z.input<ReturnType<typeof passwordSchema>>;
