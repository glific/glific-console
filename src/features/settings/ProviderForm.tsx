import { useMemo, useState } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormActions, FormField, FormSection, UnsavedChangesGuard, useZodForm } from "@/components/form";
import { StatusDot } from "@/components/StatusDot";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { toast } from "@/components/ui/sonner";
import { CredentialSaveError, useSaveCredential } from "./api";
import { ProviderFieldControl } from "./ProviderFieldControl";
import {
  displayValue,
  gupshupCredentialFields,
  isEditable,
  isSetGupshupValue,
  type ProviderField,
  type ProviderValues,
  parseJsonObject,
  providerSchema,
} from "./provider-fields";

interface StoredCredential {
  id?: string | null;
  isActive?: boolean | null;
  keys?: unknown;
  secrets?: unknown;
}

interface ProviderFormProps {
  shortcode: string;
  name: string;
  fields: ProviderField[];
  credential: StoredCredential | null;
}

export function ProviderForm({ shortcode, name, fields: declared, credential }: ProviderFormProps) {
  const { t } = useTranslation();
  const isGupshup = shortcode === "gupshup";
  const stored = useMemo(
    () => ({ ...parseJsonObject(credential?.keys), ...parseJsonObject(credential?.secrets) }),
    [credential],
  );
  const locked = isGupshup && gupshupCredentialFields.every((field) => isSetGupshupValue(stored[field]));
  const fields = useMemo(
    () =>
      declared.map((field) => ({
        ...field,
        // The backend's labels ("Goth Credentials", "Bucket") don't say what to enter; the design's do.
        label:
          field.name === "service_account"
            ? t("settings.providers.serviceAccount")
            : field.name === "bucket"
              ? t("settings.providers.bucket")
              : field.label,
        viewOnly: field.viewOnly || (locked && !field.hidden),
      })),
    [declared, locked, t],
  );
  const defaults: ProviderValues = useMemo(
    () => ({
      isActive: isGupshup || Boolean(credential?.isActive),
      values: Object.fromEntries(
        fields.map((field) => {
          const value = stored[field.name] ?? field.defaultValue;
          return [field.key, isGupshup && value === "NA" ? "" : displayValue(value)];
        }),
      ),
    }),
    [fields, stored, credential?.isActive, isGupshup],
  );
  const schema = useMemo(() => providerSchema(t, fields, isGupshup), [t, fields, isGupshup]);
  const form = useZodForm(schema, defaults);
  const save = useSaveCredential(shortcode);
  const [pending, setPending] = useState<ProviderValues | null>(null);
  const saving = form.formState.isSubmitting || save.isPending;

  async function persist(values: ProviderValues) {
    const parts = { keys: {} as Record<string, unknown>, secrets: {} as Record<string, unknown> };
    for (const field of fields) {
      const saved = stored[field.name] ?? field.defaultValue;
      const typed = values.values[field.key];
      // A field the form can't change, or one left as it was, sends what's stored in its own type: 40 stays 40.
      const untouched = typeof saved !== "string" && typed === defaults.values[field.key];
      const value = !isEditable(field) || untouched ? saved : typed;
      if (value) parts[field.part][field.name] = value;
    }
    try {
      await save.mutateAsync({
        id: credential?.id ?? null,
        input: {
          shortcode,
          isActive: isGupshup || values.isActive,
          keys: JSON.stringify(parts.keys),
          secrets: JSON.stringify(parts.secrets),
        },
      });
      form.reset(values);
      toast.success(t("settings.saved"));
    } catch (error) {
      toast.error(error instanceof CredentialSaveError && error.message ? error.message : t("settings.saveError"));
    }
  }

  const submit = form.handleSubmit(async (values) => {
    if (isGupshup || shortcode === "maytapi") {
      setPending(values);
      return;
    }
    await persist(values);
  });

  const visible = fields.filter((field) => !field.hidden);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-section">
      <UnsavedChangesGuard when={form.formState.isDirty && !saving} />
      <FormSection
        title={
          <span className="flex flex-wrap items-center justify-between gap-inline">
            {name}{" "}
            {credential?.isActive ? (
              <Badge variant="success">
                <StatusDot tone="success" />
                {t("settings.providers.connected")}
              </Badge>
            ) : null}
          </span>
        }
      >
        {isGupshup ? null : (
          <Controller
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <Field orientation="horizontal">
                <Checkbox
                  id="provider-active"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  onBlur={field.onBlur}
                />
                <FieldLabel htmlFor="provider-active" className="font-normal">
                  {t("settings.providers.active")}
                </FieldLabel>
              </Field>
            )}
          />
        )}
        {visible.map((field) => (
          <FormField
            key={field.key}
            control={form.control}
            name={`values.${field.key}`}
            label={field.label}
            render={({ field: control, ...aria }) => (
              <ProviderFieldControl
                {...aria}
                field={field}
                value={control.value ?? ""}
                onChange={control.onChange}
                onBlur={control.onBlur}
                placeholder={isGupshup ? t("settings.providers.placeholder", { label: field.label }) : undefined}
              />
            )}
          />
        ))}
      </FormSection>
      <FormActions
        variant="inline"
        onCancel={() => form.reset(defaults)}
        saving={saving}
        saveDisabled={locked || !form.formState.isDirty}
        saveLabel={locked ? t("settings.providers.locked") : undefined}
      />

      <AlertDialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isGupshup ? t("settings.providers.gupshupConfirm.title") : t("settings.providers.maytapiConfirm.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isGupshup
                ? t("settings.providers.gupshupConfirm.description")
                : t("settings.providers.maytapiConfirm.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {isGupshup && pending ? (
            <dl className="flex flex-col gap-1 text-body-sm">
              {visible.map((field) => (
                <div key={field.key} className="flex gap-inline">
                  <dt className="text-muted-foreground">{field.label}</dt>
                  <dd className="break-all">{pending.values[field.key] || t("settings.providers.notSet")}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel>{t("form.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const values = pending;
                setPending(null);
                if (values) void persist(values);
              }}
            >
              {t("settings.providers.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
