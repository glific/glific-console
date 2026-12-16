import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { FormSection } from "@/components/form";
import { PageHeader } from "@/components/PageHeader";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useMyAccount } from "./api";
import { ChangePasswordForm } from "./ChangePasswordForm";
import { InterfaceLanguageForm } from "./InterfaceLanguageForm";

export function MyAccountPage() {
  const { t, i18n } = useTranslation();
  const account = useMyAccount();
  const user = account.data;

  let content: ReactNode;
  if (account.isError || (account.isSuccess && !user)) {
    content = <ErrorState title={t("account.loadError")} onRetry={() => void account.refetch()} />;
  } else if (!user) {
    content = (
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
  } else {
    const details = [
      { id: "account-name", label: t("account.name"), value: user.name ?? "" },
      { id: "account-phone", label: t("account.phone"), value: user.phone ?? "" },
      { id: "account-email", label: t("account.email"), value: user.email ?? "" },
    ];
    content = (
      <div className="flex flex-col gap-section">
        <FormSection title={t("account.details")}>
          {details.map((detail) => (
            <Field key={detail.id}>
              <FieldLabel htmlFor={detail.id}>{detail.label}</FieldLabel>
              <Input id={detail.id} value={detail.value} readOnly />
            </Field>
          ))}
        </FormSection>
        <InterfaceLanguageForm key={i18n.language} />
        <ChangePasswordForm phone={user.phone ?? ""} />
      </div>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-section">
      <PageHeader title={t("account.title")} />
      {content}
    </div>
  );
}
