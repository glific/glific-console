import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CheckboxField, FormActions, FormField, UnsavedChangesGuard, useZodForm } from "@/components/form";
import { PageHeader } from "@/components/PageHeader";
import { StatusDot } from "@/components/StatusDot";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import { GraphQLRequestError } from "@/graphql/client";
import { useLastNonNull } from "@/lib/use-last-non-null";
import { ProviderSaveError, type ProviderSettings, useSaveProviderCredential } from "./api";
import { credentialInput, formValues, hasSaved } from "./provider-fields";
import { fieldLabel, type ProviderValues, providerSchema } from "./provider-schema";

// Providers whose save has consequences the user has to agree to first, as in the current app.
const CONFIRM_BEFORE_SAVE = {
  maytapi: { title: "providers.maytapi.confirmTitle", description: "providers.maytapi.confirmDescription" },
} as const;

// A provider's refusal ("Failed to sync WhatsApp data") comes back as a request error and is written for the user.
function saveErrorMessage(error: unknown): string | null {
  if (error instanceof ProviderSaveError) return error.message || null;
  if (error instanceof GraphQLRequestError) return error.errors[0]?.message || null;
  return null;
}

interface ProviderFormProps {
  shortcode: string;
  settings: ProviderSettings;
}

export function ProviderForm({ shortcode, settings }: ProviderFormProps) {
  const { t } = useTranslation();
  const save = useSaveProviderCredential(shortcode);
  const { fields, credential } = settings;
  const schema = useMemo(() => providerSchema(t, fields, credential), [t, fields, credential]);
  const form = useZodForm(schema, formValues(fields, credential));
  const [confirm, setConfirm] = useState<ProviderValues | null>(null);
  const confirmShown = useLastNonNull(confirm);
  const confirmation =
    shortcode in CONFIRM_BEFORE_SAVE ? CONFIRM_BEFORE_SAVE[shortcode as keyof typeof CONFIRM_BEFORE_SAVE] : null;

  async function persist(values: ProviderValues) {
    try {
      await save.mutateAsync({ id: credential?.id ?? null, input: credentialInput(fields, values, credential) });
      form.reset(values);
      toast.success(t("providers.saved", { name: settings.name ?? shortcode }));
    } catch (error) {
      toast.error(saveErrorMessage(error) ?? t("providers.saveError"));
    } finally {
      setConfirm(null);
    }
  }

  const submit = form.handleSubmit(async (values) => {
    if (confirmation) {
      setConfirm(values);
      return;
    }
    await persist(values);
  });

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-section">
      <UnsavedChangesGuard when={form.formState.isDirty && !save.isPending} />
      <PageHeader
        title={settings.name ?? shortcode}
        headingLevel={2}
        actions={
          credential?.isActive ? (
            <Badge variant="success">
              <StatusDot tone="success" />
              {t("providers.connected")}
            </Badge>
          ) : null
        }
      />

      <div className="flex flex-col gap-stack">
        <CheckboxField control={form.control} name="isActive" label={t("providers.active")} />
        {fields
          .filter((field) => !field.readOnly)
          .map((field) => (
            <FormField
              key={field.name}
              control={form.control}
              name={`values.${field.name}`}
              label={fieldLabel(t, field)}
              hint={
                field.writeOnly && hasSaved(field, credential)
                  ? t("providers.savedSecret")
                  : field.hint
                    ? t(field.hint)
                    : undefined
              }
              render={({ field: control, ...aria }) =>
                field.multiline ? (
                  <Textarea
                    {...control}
                    {...aria}
                    rows={6}
                    spellCheck={false}
                    autoComplete="off"
                    placeholder={field.placeholder}
                    className={field.json ? "min-h-32 font-mono" : "min-h-32"}
                  />
                ) : (
                  <Input {...control} {...aria} autoComplete="off" placeholder={field.placeholder} />
                )
              }
            />
          ))}
      </div>

      <FormActions
        variant="inline"
        saving={save.isPending}
        saveDisabled={!form.formState.isDirty}
        onCancel={() => form.reset()}
      />

      {confirmation ? (
        <ConfirmDialog
          open={confirm !== null}
          onOpenChange={(open) => !open && setConfirm(null)}
          title={t(confirmation.title)}
          description={t(confirmation.description)}
          confirm={t("providers.confirm")}
          destructive
          pending={save.isPending}
          onConfirm={() => confirmShown && void persist(confirmShown)}
        />
      ) : null}
    </form>
  );
}
