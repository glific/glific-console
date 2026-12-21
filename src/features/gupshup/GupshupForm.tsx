import { CircleCheckIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FormActions, FormField, UnsavedChangesGuard, useZodForm } from "@/components/form";
import { PageHeader } from "@/components/PageHeader";
import { StatusDot } from "@/components/StatusDot";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { toast } from "@/components/ui/sonner";
import { GraphQLRequestError } from "@/graphql/client";
import type { JsonObject } from "@/lib/json-object";
import { useLastNonNull } from "@/lib/use-last-non-null";
import { type GupshupCredential, GupshupSaveError, useSaveGupshup } from "./api";
import { credentialInput, formValues, isLocked } from "./gupshup-credential";
import { type GupshupValues, gupshupSchema } from "./gupshup-schema";

interface GupshupFormProps {
  name: string | null;
  saved: GupshupCredential | null;
  defaultKeys: JsonObject;
}

// Gupshup's own refusals ("App Name and/or App ID invalid") come back as request errors and are written for the user.
function saveErrorMessage(error: unknown): string | null {
  if (error instanceof GupshupSaveError) return error.message || null;
  if (error instanceof GraphQLRequestError) return error.errors[0]?.message || null;
  return null;
}

export function GupshupForm({ name, saved, defaultKeys }: GupshupFormProps) {
  const { t } = useTranslation();
  const save = useSaveGupshup();
  const schema = useMemo(() => gupshupSchema(t), [t]);
  const form = useZodForm(schema, formValues(saved));
  const [confirm, setConfirm] = useState<GupshupValues | null>(null);
  const confirmShown = useLastNonNull(confirm);
  const locked = isLocked(saved);
  const connected = locked && Boolean(saved?.isActive);

  async function persist(values: GupshupValues) {
    try {
      await save.mutateAsync({ id: saved?.id ?? null, input: credentialInput(values, saved, defaultKeys) });
      form.reset(values);
      setConfirm(null);
      toast.success(t("gupshup.saved"));
    } catch (error) {
      setConfirm(null);
      toast.error(saveErrorMessage(error) ?? t("gupshup.saveError"));
    }
  }

  const submit = form.handleSubmit((values) => setConfirm(values));
  const placeholder = (label: string) => t("gupshup.placeholder", { label });

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-section">
      <UnsavedChangesGuard when={form.formState.isDirty && !save.isPending} />
      <PageHeader
        title={name ?? t("gupshup.title")}
        headingLevel={2}
        actions={
          <Badge variant={connected ? "success" : "neutral"}>
            <StatusDot tone={connected ? "success" : "neutral"} />
            {connected ? t("gupshup.connected") : t("gupshup.notConnected")}
          </Badge>
        }
      />

      {saved?.isActive ? (
        <p className="flex items-center gap-inline text-body">
          <CircleCheckIcon aria-hidden="true" className="size-5 fill-primary text-primary-foreground" />
          {t("gupshup.active")}
        </p>
      ) : null}

      <div className="flex flex-col gap-stack">
        <FormField
          control={form.control}
          name="appName"
          label={t("gupshup.appName")}
          render={({ field, ...aria }) => (
            <Input
              {...field}
              {...aria}
              readOnly={locked}
              autoComplete="off"
              placeholder={locked ? undefined : placeholder(t("gupshup.appName"))}
            />
          )}
        />
        <FormField
          control={form.control}
          name="apiKey"
          label={t("gupshup.apiKey")}
          hint={locked ? t("gupshup.lockedHint") : undefined}
          render={({ field, ...aria }) => (
            <PasswordInput
              {...field}
              {...aria}
              readOnly={locked}
              autoComplete="new-password"
              placeholder={locked ? undefined : placeholder(t("gupshup.apiKey"))}
            />
          )}
        />
        {locked ? null : (
          <FormField
            control={form.control}
            name="appId"
            label={t("gupshup.appId")}
            hint={t("gupshup.appIdHint")}
            render={({ field, ...aria }) => (
              <Input {...field} {...aria} autoComplete="off" placeholder={placeholder(t("gupshup.appId"))} />
            )}
          />
        )}
      </div>

      <FormActions
        variant="inline"
        saving={save.isPending}
        saveDisabled={locked || !form.formState.isDirty}
        onCancel={() => form.reset()}
      />

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={t("gupshup.confirm.title")}
        description={t("gupshup.confirm.description")}
        confirm={t("gupshup.confirm.action")}
        pending={save.isPending}
        onConfirm={() => confirm && void persist(confirm)}
      >
        <dl className="flex flex-col gap-1 text-body-sm">
          {(
            [
              ["appName", t("gupshup.appName")],
              ["appId", t("gupshup.appId")],
              ["apiKey", t("gupshup.apiKey")],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="flex gap-inline">
              <dt className="w-20 shrink-0 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-all">{confirmShown?.[key]}</dd>
            </div>
          ))}
        </dl>
      </ConfirmDialog>
    </form>
  );
}
