import { CopyIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useWatch } from "react-hook-form";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { toast } from "@/components/ui/sonner";
import { OrganizationSaveError, useUpdateOrganization } from "./api";
import { type OrganizationValues, organizationSchema } from "./organization-schema";

interface OrganizationFormProps {
  id: string;
  defaults: OrganizationValues;
  languages: ComboboxOption[];
  allowPhoneUpdate: boolean;
  tier: string | null;
}

export function OrganizationForm({ id, defaults, languages, allowPhoneUpdate, tier }: OrganizationFormProps) {
  const { t } = useTranslation();
  const schema = useMemo(() => organizationSchema(t, { phoneEditable: allowPhoneUpdate }), [t, allowPhoneUpdate]);
  const form = useZodForm(schema, defaults);
  const update = useUpdateOrganization();
  const [pendingPhone, setPendingPhone] = useState<OrganizationValues | null>(null);
  const activeLanguageIds = useWatch({ control: form.control, name: "activeLanguageIds" });
  const sendWarningMail = useWatch({ control: form.control, name: "sendWarningMail" });
  const defaultLanguageId = useWatch({ control: form.control, name: "defaultLanguageId" });
  const activeLanguages = languages.filter((language) => activeLanguageIds.includes(language.value));
  // handleSubmit validates before save() runs, so update.isPending alone leaves Save enabled for a second click.
  const saving = form.formState.isSubmitting || update.isPending;

  async function save(values: OrganizationValues) {
    try {
      await update.mutateAsync({
        id,
        input: {
          name: values.name,
          activeLanguageIds: values.activeLanguageIds,
          defaultLanguageId: values.defaultLanguageId,
          signaturePhrase: values.signaturePhrase,
          setting: {
            sendWarningMail: values.sendWarningMail,
            // Hidden while warning emails are off: leaving them out keeps the stored thresholds.
            ...(values.sendWarningMail
              ? {
                  lowBalanceThreshold: values.lowBalanceThreshold,
                  criticalBalanceThreshold: values.criticalBalanceThreshold,
                }
              : {}),
          },
          // The backend refuses a new number unless Glific has allowed it, and then only once.
          ...(allowPhoneUpdate ? { phone: values.phone } : {}),
        },
      });
      form.reset(values);
      toast.success(t("settings.saved"));
    } catch (error) {
      toast.error(error instanceof OrganizationSaveError && error.message ? error.message : t("settings.saveError"));
    }
  }

  const submit = form.handleSubmit(async (values) => {
    if (allowPhoneUpdate && values.phone !== defaults.phone) {
      setPendingPhone(values);
      return;
    }
    await save(values);
  });

  async function copyPhone() {
    try {
      await navigator.clipboard.writeText(form.getValues("phone"));
      toast.success(t("settings.organization.phoneCopied"));
    } catch {
      toast.error(t("settings.organization.copyError"));
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-section">
      <UnsavedChangesGuard when={form.formState.isDirty && !saving} />
      <FormSection title={t("settings.tabs.organization")}>
        <FormField
          control={form.control}
          name="name"
          label={t("settings.organization.name")}
          render={({ field, ...aria }) => <Input {...field} {...aria} />}
        />
        <FormField
          control={form.control}
          name="activeLanguageIds"
          label={t("settings.organization.languages")}
          render={({ field, ...aria }) => (
            <Combobox
              multiple
              options={languages}
              value={field.value}
              onValueChange={field.onChange}
              lockedValues={defaultLanguageId ? [defaultLanguageId] : []}
              placeholder={t("settings.organization.languagesPlaceholder")}
              {...aria}
            />
          )}
        />
        <FormField
          control={form.control}
          name="defaultLanguageId"
          label={t("settings.organization.defaultLanguage")}
          render={({ field, ...aria }) => (
            <Combobox
              options={activeLanguages}
              // Names a default that is no longer supported, so it shows with its error rather than as an id.
              selectedOptions={languages}
              value={field.value || null}
              onValueChange={(value) => field.onChange(value ?? "")}
              placeholder={t("settings.organization.defaultLanguagePlaceholder")}
              {...aria}
            />
          )}
        />
        <FormField
          control={form.control}
          name="signaturePhrase"
          label={t("settings.organization.signature")}
          render={({ field, ...aria }) => (
            <Input {...field} {...aria} placeholder={t("settings.organization.signaturePlaceholder")} />
          )}
        />
        <FormField
          control={form.control}
          name="phone"
          label={t("settings.organization.phone")}
          hint={allowPhoneUpdate ? t("settings.organization.phoneHint") : undefined}
          render={({ field, ...aria }) => (
            <InputGroup>
              <InputGroupInput {...field} {...aria} readOnly={!allowPhoneUpdate} inputMode="tel" />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-xs"
                  aria-label={t("settings.organization.copyPhone")}
                  onClick={() => void copyPhone()}
                >
                  <CopyIcon aria-hidden="true" />
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          )}
        />
        {tier ? (
          <Field>
            <FieldLabel htmlFor="whatsapp-tier">{t("settings.organization.tier")}</FieldLabel>
            <Input id="whatsapp-tier" value={tier} readOnly />
          </Field>
        ) : null}
        <Controller
          control={form.control}
          name="sendWarningMail"
          render={({ field }) => (
            <Field orientation="horizontal">
              <Checkbox
                id="send-warning-mail"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                onBlur={field.onBlur}
              />
              <FieldLabel htmlFor="send-warning-mail" className="font-normal">
                {t("settings.organization.warningMail")}
              </FieldLabel>
            </Field>
          )}
        />
        {sendWarningMail ? (
          <div className="grid grid-cols-1 gap-stack sm:grid-cols-2">
            <FormField
              control={form.control}
              name="lowBalanceThreshold"
              label={t("settings.organization.lowBalance")}
              hint={t("settings.organization.lowBalanceHint")}
              render={({ field, ...aria }) => <Input {...field} {...aria} type="number" min={0} inputMode="decimal" />}
            />
            <FormField
              control={form.control}
              name="criticalBalanceThreshold"
              label={t("settings.organization.criticalBalance")}
              hint={t("settings.organization.criticalBalanceHint")}
              render={({ field, ...aria }) => <Input {...field} {...aria} type="number" min={0} inputMode="decimal" />}
            />
          </div>
        ) : null}
      </FormSection>
      <FormActions
        onCancel={() => form.reset(defaults)}
        variant="inline"
        saving={saving}
        saveDisabled={!form.formState.isDirty}
      />

      <AlertDialog open={pendingPhone !== null} onOpenChange={(open) => !open && setPendingPhone(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("settings.organization.phoneConfirm.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("settings.organization.phoneConfirm.description", { phone: pendingPhone?.phone ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("form.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const values = pendingPhone;
                setPendingPhone(null);
                if (values) void save(values);
              }}
            >
              {t("settings.organization.phoneConfirm.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
