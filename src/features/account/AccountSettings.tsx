import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { FormSection, UnsavedChangesGuard } from "@/components/form";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyAccount } from "./api";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { InterfaceLanguageForm } from "./InterfaceLanguageForm";

export function AccountSettings() {
  const { t, i18n } = useTranslation();
  const account = useMyAccount();
  // The router honours one blocker at a time, so the two forms share a single guard.
  const [dirty, setDirty] = useState({ language: false, password: false });
  const languageDirty = useCallback((language: boolean) => setDirty((now) => ({ ...now, language })), []);
  const passwordDirty = useCallback((password: boolean) => setDirty((now) => ({ ...now, password })), []);

  const user = account.data;
  // A null user has finished loading too: without this the skeleton would never go away.
  const missing = account.isSuccess && !user;
  if (account.isError || missing) {
    return <ErrorState title={t("account.loadError")} onRetry={() => void account.refetch()} />;
  }

  if (!user) {
    return (
      <div aria-busy="true" className="flex flex-col gap-stack">
        <span className="sr-only">{t("common.loading")}</span>
        {["name", "phone", "email", "language"].map((row) => (
          <div key={row} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    );
  }

  const details = [
    { id: "account-name", label: t("account.name"), value: user.name ?? "" },
    { id: "account-phone", label: t("account.phone"), value: user.phone ?? "" },
    { id: "account-email", label: t("account.email"), value: user.email ?? "" },
  ];
  return (
    <div className="flex flex-col gap-section">
      <UnsavedChangesGuard when={dirty.language || dirty.password} />
      <FormSection title={t("account.details")}>
        {details.map((detail) => (
          <Field key={detail.id}>
            <FieldLabel htmlFor={detail.id}>{detail.label}</FieldLabel>
            <Input id={detail.id} value={detail.value} readOnly />
          </Field>
        ))}
      </FormSection>
      {/* Remount on a new language so the saved one becomes the form's default. */}
      <InterfaceLanguageForm key={i18n.language} onDirtyChange={languageDirty} />
      <ChangePasswordForm phone={user.phone ?? ""} onDirtyChange={passwordDirty} />
    </div>
  );
}
