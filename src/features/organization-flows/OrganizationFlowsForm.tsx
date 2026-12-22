import { useMemo } from "react";
import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { CheckboxField, FormActions, FormField, UnsavedChangesGuard, useZodForm } from "@/components/form";
import { PageHeader } from "@/components/PageHeader";
import { TimePicker } from "@/components/TimePicker";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { OrganizationFlowsSaveError, useUpdateOrganizationFlows } from "./api";
import {
  ALL_DAY_END,
  ALL_DAY_START,
  type OrganizationFlowsValues,
  organizationFlowsSchema,
} from "./organization-flows-schema";
import { DAYS, organizationInput } from "./organization-flows-values";

interface OrganizationFlowsFormProps {
  id: string;
  defaults: OrganizationFlowsValues;
  flows: ComboboxOption[];
}

export function OrganizationFlowsForm({ id, defaults, flows }: OrganizationFlowsFormProps) {
  const { t } = useTranslation();
  const update = useUpdateOrganizationFlows();
  const schema = useMemo(() => organizationFlowsSchema(t), [t]);
  const form = useZodForm(schema, defaults);
  const [defaultFlowEnabled, enabledDays, allDay, newcontactEnabled, optinEnabled, regxEnabled] = useWatch({
    control: form.control,
    name: ["defaultFlowEnabled", "enabledDays", "allDay", "newcontactEnabled", "optinEnabled", "regxEnabled"],
  });

  const dayOptions = DAYS.map((day) => ({ value: day, label: t(`organizationFlows.days.${day}`) }));
  // A saved flow that is no longer published isn't offered, but its name still shows instead of an id.
  const savedFlows = [
    defaults.defaultFlowId,
    defaults.otherFlowId,
    defaults.newcontactFlowId,
    defaults.optinFlowId,
    defaults.regxFlowId,
  ]
    .filter((flowId): flowId is string => Boolean(flowId) && !flows.some((flow) => flow.value === flowId))
    .map((flowId) => ({ value: flowId, label: t("organizationFlows.unpublished") }));
  const flowFor = (name: string) => t("organizationFlows.selectFlowFor", { name });

  const submit = form.handleSubmit(async (values) => {
    try {
      await update.mutateAsync({ id, input: organizationInput(values) });
      form.reset(values);
      toast.success(t("organizationFlows.saved"));
    } catch (error) {
      toast.error(
        error instanceof OrganizationFlowsSaveError && error.message ? error.message : t("organizationFlows.saveError"),
      );
    }
  });

  const flowSelect = (
    name: "defaultFlowId" | "otherFlowId" | "newcontactFlowId" | "optinFlowId" | "regxFlowId",
    accessibleName: string,
    disabled: boolean,
    hint?: string,
  ) => (
    <FormField
      control={form.control}
      name={name}
      label={t("organizationFlows.selectFlow")}
      hint={hint}
      render={({ field, ...aria }) => (
        <Combobox
          {...aria}
          aria-label={accessibleName}
          options={flows}
          selectedOptions={savedFlows}
          value={field.value}
          onValueChange={field.onChange}
          placeholder={t("organizationFlows.pickFlow")}
          searchPlaceholder={t("organizationFlows.searchFlows")}
          emptyText={t("organizationFlows.noFlows")}
          disabled={disabled}
        />
      )}
    />
  );

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-section">
      <UnsavedChangesGuard when={form.formState.isDirty && !update.isPending} />
      <PageHeader
        title={t("organizationFlows.title")}
        description={t("organizationFlows.description")}
        headingLevel={2}
      />

      <div className="flex flex-col gap-stack">
        <CheckboxField control={form.control} name="defaultFlowEnabled" label={t("organizationFlows.defaultFlow")} />
        {flowSelect(
          "defaultFlowId",
          flowFor(t("organizationFlows.defaultFlow")),
          !defaultFlowEnabled,
          t("organizationFlows.defaultFlowHint"),
        )}
        <FormField
          control={form.control}
          name="enabledDays"
          label={t("organizationFlows.selectDays")}
          render={({ field, ...aria }) => (
            <Combobox
              {...aria}
              multiple
              options={dayOptions}
              value={field.value}
              onValueChange={(days) => field.onChange(DAYS.filter((day) => days.includes(day)))}
              placeholder={t("organizationFlows.pickDays")}
              disabled={!defaultFlowEnabled}
            />
          )}
        />
        <CheckboxField
          control={form.control}
          name="allDay"
          label={t("organizationFlows.allDay")}
          disabled={!defaultFlowEnabled}
          onCheckedChange={(checked) => {
            if (!checked) return;
            form.setValue("startTime", ALL_DAY_START, { shouldDirty: true });
            form.setValue("endTime", ALL_DAY_END, { shouldDirty: true });
          }}
        />
        <FormField
          control={form.control}
          name="startTime"
          label={t("organizationFlows.start")}
          hint={t("organizationFlows.startHint")}
          render={({ field, ...aria }) => (
            <TimePicker
              {...aria}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              disabled={!defaultFlowEnabled || allDay}
            />
          )}
        />
        <FormField
          control={form.control}
          name="endTime"
          label={t("organizationFlows.stop")}
          render={({ field, ...aria }) => (
            <TimePicker
              {...aria}
              value={field.value}
              onValueChange={field.onChange}
              onBlur={field.onBlur}
              disabled={!defaultFlowEnabled || allDay}
            />
          )}
        />
        {enabledDays.length > 0
          ? flowSelect(
              "otherFlowId",
              flowFor(t("organizationFlows.otherTimes")),
              !defaultFlowEnabled,
              t("organizationFlows.otherTimesHint"),
            )
          : null}
      </div>

      <div className="flex flex-col gap-stack">
        <CheckboxField control={form.control} name="newcontactEnabled" label={t("organizationFlows.newcontactFlow")} />
        {flowSelect(
          "newcontactFlowId",
          flowFor(t("organizationFlows.newcontactFlow")),
          !newcontactEnabled,
          t("organizationFlows.newcontactHint"),
        )}
      </div>

      <div className="flex flex-col gap-stack">
        <CheckboxField control={form.control} name="optinEnabled" label={t("organizationFlows.optinFlow")} />
        {flowSelect("optinFlowId", flowFor(t("organizationFlows.optinFlow")), !optinEnabled)}
      </div>

      <div className="flex flex-col gap-stack">
        <CheckboxField control={form.control} name="regxEnabled" label={t("organizationFlows.regxFlow")} />
        {flowSelect(
          "regxFlowId",
          flowFor(t("organizationFlows.regxFlow")),
          !regxEnabled,
          t("organizationFlows.regxFlowHint"),
        )}
        <FormField
          control={form.control}
          name="regx"
          label={t("organizationFlows.regx")}
          hint={t("organizationFlows.regxHint")}
          render={({ field, ...aria }) => <Input {...field} {...aria} disabled={!regxEnabled} />}
        />
        <FormField
          control={form.control}
          name="regxOpt"
          label={t("organizationFlows.regxOpt")}
          hint={t("organizationFlows.regxOptHint")}
          render={({ field, ...aria }) => <Input {...field} {...aria} disabled={!regxEnabled} />}
        />
      </div>

      <FormActions
        variant="inline"
        saving={update.isPending}
        saveDisabled={!form.formState.isDirty}
        onCancel={() => form.reset()}
      />
    </form>
  );
}
