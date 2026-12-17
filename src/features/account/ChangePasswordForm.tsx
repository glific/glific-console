import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormActions, FormField, FormSection, useZodForm } from "@/components/form";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { toast } from "@/components/ui/sonner";
import { PasswordCodeError, useSendPasswordCode, useUpdatePassword } from "./api";
import { passwordSchema } from "./password-schema";

const empty = { otp: "", password: "" };

export function ChangePasswordForm({
  phone,
  onDirtyChange,
}: {
  phone: string;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const { t } = useTranslation();
  const [codeSent, setCodeSent] = useState(false);
  const schema = useMemo(() => passwordSchema(t), [t]);
  const form = useZodForm(schema, empty);
  const sendCode = useSendPasswordCode();
  const update = useUpdatePassword();
  const saving = form.formState.isSubmitting || update.isPending;
  const dirty = form.formState.isDirty && !saving;
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  async function requestCode() {
    try {
      await sendCode.mutateAsync(phone);
      setCodeSent(true);
      toast.success(t("account.password.codeSent"));
    } catch {
      toast.error(t("account.password.sendError", { phone }));
    }
  }

  function close() {
    form.reset(empty);
    setCodeSent(false);
  }

  const submit = form.handleSubmit(async (values) => {
    try {
      await update.mutateAsync(values);
      toast.success(t("account.password.saved"));
      close();
    } catch (error) {
      if (error instanceof PasswordCodeError && error.message === "incorrect_code") {
        form.setError("otp", { message: t("account.password.invalidCode") });
        return;
      }
      // Any other refusal is the backend's attempt limit, as in the current app.
      toast.error(
        t(error instanceof PasswordCodeError ? "account.password.tooManyAttempts" : "account.password.error"),
      );
    }
  });

  return (
    <FormSection title={t("account.password.title")} description={codeSent ? undefined : t("account.password.hint")}>
      {codeSent ? (
        <form onSubmit={submit} noValidate className="flex flex-col gap-stack">
          <FormField
            control={form.control}
            name="otp"
            label={t("account.password.code")}
            hint={t("account.password.codeHint")}
            render={({ field, ...aria }) => (
              <Input {...field} {...aria} inputMode="numeric" autoComplete="one-time-code" />
            )}
          />
          <FormField
            control={form.control}
            name="password"
            label={t("account.password.newPassword")}
            render={({ field, ...aria }) => <PasswordInput {...field} {...aria} autoComplete="new-password" />}
          />
          <div className="flex flex-wrap items-center gap-inline">
            <FormActions variant="inline" onCancel={close} saving={saving} />
            <Button
              type="button"
              variant="link"
              onClick={() => void requestCode()}
              disabled={sendCode.isPending || saving}
            >
              {t("account.password.resend")}
            </Button>
          </div>
        </form>
      ) : (
        <div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => void requestCode()}
            disabled={!phone || sendCode.isPending}
          >
            {sendCode.isPending ? <Spinner size="sm" label={t("account.password.sending")} /> : null}
            {t("account.password.sendCode")}
          </Button>
        </div>
      )}
    </FormSection>
  );
}
