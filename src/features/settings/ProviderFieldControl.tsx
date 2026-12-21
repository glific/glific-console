import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ProviderField } from "./provider-fields";

const MASKED_SECRET = /key|token|password|secret/i;

interface ProviderFieldControlProps {
  field: ProviderField;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  placeholder?: string;
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
}

export function ProviderFieldControl({
  field,
  value,
  onChange,
  onBlur,
  placeholder,
  ...aria
}: ProviderFieldControlProps) {
  const { t } = useTranslation();

  if (field.options) {
    return (
      <Select value={value} onValueChange={onChange} disabled={field.viewOnly}>
        <SelectTrigger {...aria} onBlur={onBlur} className="w-full">
          <SelectValue placeholder={t("common.select")} />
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

  const props = {
    ...aria,
    value,
    onBlur,
    placeholder,
    readOnly: field.viewOnly,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  if (field.name === "service_account")
    return <Textarea {...props} rows={6} spellCheck={false} className="font-mono text-body-sm" />;
  if (field.part === "secrets" && MASKED_SECRET.test(field.name)) {
    return <PasswordInput {...props} autoComplete="off" />;
  }
  return <Input {...props} />;
}
