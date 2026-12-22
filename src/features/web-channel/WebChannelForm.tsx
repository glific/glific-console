import { CopyIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FormActions, FormField, FormSection, UnsavedChangesGuard, useZodForm } from "@/components/form";
import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ColorInput } from "@/components/ui/ColorInput";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { toast } from "@/components/ui/sonner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { currentAppUrl } from "@/lib/backend";
import { useLastNonNull } from "@/lib/use-last-non-null";
import { type JsonObject, type LogoRules, type SavedCredential, useSaveWebChannel, WebChannelSaveError } from "./api";
import { normalizeHex, SWATCH_FALLBACK } from "./branding";
import { ColourPreview } from "./ColourPreview";
import { credentialInput, formValues, signingSecretOf } from "./credential-values";
import { LogoField } from "./LogoField";
import { MAX_DESCRIPTION, MAX_DISPLAY_NAME, type WebChannelValues, webChannelSchema } from "./web-channel-schema";
import { webChannelUrl } from "./web-channel-url";

interface WebChannelFormProps {
  saved: SavedCredential | null;
  defaults: JsonObject;
  logo: LogoRules;
  organizationShortcode: string | null;
}

type Confirmation = "turnOff" | "replaceSecret";

export function WebChannelForm({ saved: initial, defaults, logo, organizationShortcode }: WebChannelFormProps) {
  const { t } = useTranslation();
  const save = useSaveWebChannel();
  // What the backend holds now: updated after each save, since a save can generate the signing secret.
  const [saved, setSaved] = useState(initial);
  const [confirm, setConfirm] = useState<{ kind: Confirmation; values: WebChannelValues } | null>(null);
  const savedSecret = signingSecretOf(saved?.secrets ?? {});
  const schema = useMemo(() => webChannelSchema(t, { savedSecret }), [t, savedSecret]);
  const form = useZodForm(schema, formValues(initial, defaults));
  const [isActive, displayName, primaryColor, aboutDescription] = useWatch({
    control: form.control,
    name: ["isActive", "displayName", "primaryColor", "aboutDescription"],
  });
  const confirmShown = useLastNonNull(confirm);
  const link = organizationShortcode ? webChannelUrl(organizationShortcode, globalThis.location.hostname) : null;

  async function persist(values: WebChannelValues) {
    try {
      const next = await save.mutateAsync({ id: saved?.id ?? null, input: credentialInput(values, saved) });
      setSaved(next);
      // Reloads from what the backend stored, which includes a secret it has just generated.
      form.reset(formValues(next, defaults));
      setConfirm(null);
      toast.success(t("webChannel.saved"));
    } catch (error) {
      toast.error(error instanceof WebChannelSaveError && error.message ? error.message : t("webChannel.saveError"));
    }
  }

  const submit = form.handleSubmit(async (values) => {
    if (saved?.isActive && !values.isActive) {
      setConfirm({ kind: "turnOff", values });
      return;
    }
    if (values.isActive && savedSecret && values.signingSecret.trim() !== savedSecret) {
      setConfirm({ kind: "replaceSecret", values });
      return;
    }
    await persist(values);
  });

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t("webChannel.link.copied"));
    } catch {
      toast.error(t("webChannel.link.copyError"));
    }
  }

  const counted = (hint: string, value: string, max: number) => `${hint} ${value.length}/${max}`;

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-section">
      <UnsavedChangesGuard when={form.formState.isDirty && !save.isPending} />
      <PageHeader
        title={t("webChannel.title")}
        headingLevel={2}
        actions={<Badge variant="success">{t("webChannel.new")}</Badge>}
      />

      <Controller
        control={form.control}
        name="isActive"
        render={({ field }) => (
          <Field orientation="horizontal">
            <Switch
              id="web-channel-active"
              checked={field.value}
              onCheckedChange={field.onChange}
              onBlur={field.onBlur}
              aria-describedby="web-channel-active-hint"
            />
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor="web-channel-active">{t("webChannel.active")}</FieldLabel>
              <FieldDescription id="web-channel-active-hint">{t("webChannel.activeHint")}</FieldDescription>
            </div>
          </Field>
        )}
      />

      {saved && !saved.isActive && !isActive ? (
        <Alert variant="warning">
          <AlertTitle>{t("webChannel.off.title")}</AlertTitle>
          <AlertDescription>{t("webChannel.off.description")}</AlertDescription>
        </Alert>
      ) : null}

      {isActive ? (
        <>
          {link ? (
            <Field>
              <FieldLabel htmlFor="web-channel-link">{t("webChannel.link.label")}</FieldLabel>
              <div className="flex items-start gap-inline rounded-lg bg-muted p-4">
                <a
                  id="web-channel-link"
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 break-all font-mono text-body-sm underline-offset-4 hover:underline"
                >
                  {link}
                </a>
                <IconButton
                  icon={CopyIcon}
                  label={t("webChannel.link.copy")}
                  size="sm"
                  onClick={() => void copyLink()}
                />
              </div>
              <FieldDescription>
                {t("webChannel.link.hint")}{" "}
                <a href={currentAppUrl("/flow")} className="text-primary underline-offset-4 hover:underline">
                  {t("webChannel.link.flows")}
                </a>
              </FieldDescription>
            </Field>
          ) : null}

          <FormSection title={t("webChannel.branding.title")}>
            <FormField
              control={form.control}
              name="logoUrl"
              label={t("webChannel.logo.label")}
              hint={t("webChannel.logo.description")}
              render={({ field, ...aria }) => (
                <LogoField value={field.value} onChange={field.onChange} onBlur={field.onBlur} rules={logo} {...aria} />
              )}
            />
            <FormField
              control={form.control}
              name="displayName"
              label={t("webChannel.displayName.label")}
              hint={counted(t("webChannel.displayName.hint"), displayName, MAX_DISPLAY_NAME)}
              render={({ field, ...aria }) => (
                <Input
                  {...field}
                  {...aria}
                  maxLength={MAX_DISPLAY_NAME}
                  placeholder={t("webChannel.displayName.placeholder")}
                />
              )}
            />
            <FormField
              control={form.control}
              name="primaryColor"
              label={t("webChannel.colour.label")}
              hint={t("webChannel.colour.hint")}
              render={({ field, ...aria }) => (
                <ColorInput
                  {...aria}
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={() => {
                    field.onChange(normalizeHex(field.value));
                    field.onBlur();
                  }}
                  fallback={typeof defaults.primary_color === "string" ? defaults.primary_color : SWATCH_FALLBACK}
                />
              )}
            />
            <ColourPreview colour={primaryColor} name={displayName} />
          </FormSection>

          <FormSection title={t("webChannel.about.title")} description={t("webChannel.about.description")}>
            <FormField
              control={form.control}
              name="aboutDescription"
              label={t("webChannel.about.summary")}
              hint={counted(t("webChannel.about.summaryHint"), aboutDescription, MAX_DESCRIPTION)}
              render={({ field, ...aria }) => (
                <Textarea
                  {...field}
                  {...aria}
                  rows={3}
                  maxLength={MAX_DESCRIPTION}
                  placeholder={t("webChannel.about.summaryPlaceholder")}
                />
              )}
            />
            <FormField
              control={form.control}
              name="aboutWebsite"
              label={t("webChannel.about.website")}
              hint={t("webChannel.about.websiteHint")}
              render={({ field, ...aria }) => (
                <Input {...field} {...aria} inputMode="url" placeholder={t("webChannel.about.websitePlaceholder")} />
              )}
            />
            <FormField
              control={form.control}
              name="aboutAddress"
              label={t("webChannel.about.address")}
              hint={t("webChannel.about.addressHint")}
              render={({ field, ...aria }) => <Input {...field} {...aria} />}
            />
            <FormField
              control={form.control}
              name="aboutEmail"
              label={t("webChannel.about.email")}
              hint={t("webChannel.about.emailHint")}
              render={({ field, ...aria }) => <Input {...field} {...aria} type="email" inputMode="email" />}
            />
            <FormField
              control={form.control}
              name="aboutHours"
              label={t("webChannel.about.other")}
              hint={t("webChannel.about.otherHint")}
              render={({ field, ...aria }) => <Input {...field} {...aria} />}
            />
          </FormSection>

          <FormSection title={t("webChannel.secret.title")} description={t("webChannel.secret.description")}>
            <FormField
              control={form.control}
              name="signingSecret"
              label={t("webChannel.secret.label")}
              hint={savedSecret ? t("webChannel.secret.hint") : t("webChannel.secret.empty")}
              render={({ field, ...aria }) => <PasswordInput {...field} {...aria} autoComplete="new-password" />}
            />
          </FormSection>
        </>
      ) : null}

      <FormActions
        variant="inline"
        saving={save.isPending}
        saveDisabled={!form.formState.isDirty}
        onCancel={() => form.reset()}
      />

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirmShown?.kind === "turnOff" ? t("webChannel.off.confirmTitle") : t("webChannel.secret.confirmTitle")
        }
        description={
          confirmShown?.kind === "turnOff" ? t("webChannel.off.description") : t("webChannel.secret.confirmDescription")
        }
        confirm={confirmShown?.kind === "turnOff" ? t("webChannel.off.confirm") : t("webChannel.secret.confirm")}
        destructive
        pending={save.isPending}
        onConfirm={() => confirm && void persist(confirm.values)}
      />
    </form>
  );
}
