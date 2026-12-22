import { type ReactNode, useId } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";

interface CheckboxFieldProps<Values extends FieldValues, Name extends FieldPath<Values>> {
  control: Control<Values, unknown, FieldValues>;
  name: Name;
  label: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  /** Runs after the value changes, for fields that follow this one (filling in times when "All day" is ticked). */
  onCheckedChange?: (checked: boolean) => void;
}

/** A boolean form value as a checkbox with its label beside it. */
export function CheckboxField<Values extends FieldValues, Name extends FieldPath<Values>>({
  control,
  name,
  label,
  hint,
  disabled,
  onCheckedChange,
}: CheckboxFieldProps<Values, Name>) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal" data-disabled={disabled || undefined}>
          <Checkbox
            id={id}
            name={field.name}
            checked={field.value === true}
            disabled={disabled}
            aria-describedby={hint ? `${id}-hint` : undefined}
            onCheckedChange={(checked) => {
              field.onChange(checked === true);
              onCheckedChange?.(checked === true);
            }}
            onBlur={field.onBlur}
          />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor={id} className="font-normal">
              {label}
            </FieldLabel>
            {hint ? <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription> : null}
          </div>
        </Field>
      )}
    />
  );
}
