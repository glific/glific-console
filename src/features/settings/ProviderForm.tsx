import { useMemo, useState } from "react";
import { Controller } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { FormActions, FormField, FormSection, UnsavedChangesGuard, useZodForm } from "@/components/form";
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
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import { CredentialSaveError, useSaveCredential } from "./api";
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

export interface StoredCredential {
  id: string | null;
  isActive: boolean;
  keys: unknown;
  secrets: unknown;
}

interface ProviderFormProps {
  shortcode: string;
  name: string;
  fields: ProviderField[];
  credential: StoredCredential | null;
}

const MASKED = /key|token|password|secret/i;

export function ProviderForm({ shortcode, name, fields: declared, credential }: ProviderFormProps) {
  const { t } = useTranslation();
  const isGupshup = shortcode === "gupshup";
  const stored = useMemo(
    () => ({ ...parseJsonObject(credential?.keys), ...parseJsonObject(credential?.secrets) }),
    [credential],
  );
  const locked = isGupshup && gupshupCredentialFields.every((field) => isSetGupshupValue(stored[field]));
  const fields = useMemo(
    () => declared.map((field) => (locked && !field.hidden ? { ...field, viewOnly: true } : field)),
    [declared, locked],
  );
  const defaults: ProviderValues = useMemo(
    () => ({
      isActive: isGupshup || Boolean(credential?.isActive),
      values: Object.fromEntries(
        fields.map((field) => {
          const value = stored[field.name] ?? field.defaultValue;
          return [field.name, isGupshup && value === "NA" ? "" : displayValue(value)];
        }),
      ),
    }),
    [fields, stored, credential, isGupshup],
  );
  const schema = useMemo(() => providerSchema(t, fields, isGupshup), [t, fields, isGupshup]);
  const form = useZodForm(schema, defaults);
  const save = useSaveCredential(shortcode);
  const [pending, setPending] = useState<ProviderValues | null>(null);
  const saving = form.formState.isSubmitting || save.isPending;

  async function persist(values: ProviderValues) {
    const parts = { keys: {} as Record<string, unknown>, secrets: {} as Record<string, unknown> };
    for (const field of fields) {
      // Fields the form can't change keep what's stored, in its own type: a number stays a number.
      const value = isEditable(field) ? values.values[field.name] : (stored[field.name] ?? field.defaultValue);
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

  function renderControl(
    field: ProviderField,
    props: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined },
    value: string,
    onChange: (value: string) => void,
    onBlur: () => void,
  ) {
    if (field.options) {
      return (
        <Select value={value} onValueChange={onChange} disabled={field.viewOnly}>
          <SelectTrigger {...props} onBlur={onBlur} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }
    const common = { ...props, value, onBlur, readOnly: field.viewOnly };
    if (field.name === "service_account") {
      return <Textarea {...common} onChange={(event) => onChange(event.target.value)} rows={6} spellCheck={false} />;
    }
    const placeholder = isGupshup ? t("settings.providers.placeholder", { label: field.label }) : undefined;
    if (field.part === "secrets" && MASKED.test(field.name)) {
      return (
        <PasswordInput
          {...common}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
      );
    }
    return <Input {...common} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />;
  }

  const visible = fields.filter((field) => !field.hidden);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-section">
      <UnsavedChangesGuard when={form.formState.isDirty && !saving} />
      <FormSection
        title={
          <span className="flex flex-wrap items-center gap-inline">
            {name} {credential?.isActive ? <Badge variant="success">{t("settings.providers.connected")}</Badge> : null}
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
            key={field.name}
            control={form.control}
            name={`values.${field.name}`}
            label={field.name === "service_account" ? t("settings.providers.serviceAccount") : field.label}
            render={({ field: control, ...aria }) =>
              renderControl(field, aria, control.value ?? "", control.onChange, control.onBlur)
            }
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
                <div key={field.name} className="flex gap-inline">
                  <dt className="text-muted-foreground">{field.label}</dt>
                  <dd className="break-all">{pending.values[field.name] || t("settings.providers.notSet")}</dd>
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
