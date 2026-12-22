import { XIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Spinner } from "@/components/Spinner";
import { FileDropzone } from "@/components/ui/file-dropzone";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { GraphQLRequestError } from "@/graphql/client";
import { acceptsFile } from "./accepts-file";
import { type LogoRules, uploadLogo } from "./api";

interface LogoFieldProps {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  rules: LogoRules;
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
}

/** The chat's display picture: upload an image, or paste the link to one hosted elsewhere. */
export function LogoField({
  value,
  onChange,
  onBlur,
  rules,
  id,
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
}: LogoFieldProps) {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  function set(next: string) {
    // A rejection beside a new value reads as a live error.
    setProblem(null);
    onChange(next);
  }

  async function upload([file]: File[]) {
    if (!file) return;
    setProblem(null);
    if (!acceptsFile(file, rules.accept)) {
      setProblem(t("webChannel.logo.wrongType"));
      return;
    }
    if (file.size > rules.maxSizeKb * 1024) {
      setProblem(t("webChannel.logo.tooBig", { size: Math.round(file.size / 1024), max: rules.maxSizeKb }));
      return;
    }
    setUploading(true);
    try {
      const url = await uploadLogo(file, rules);
      if (url) set(url);
      else setProblem(t("webChannel.logo.noFile"));
    } catch (error) {
      // Storage failures say why (billing off, missing bucket); one generic sentence would hide that.
      setProblem(
        error instanceof GraphQLRequestError && error.errors[0]?.message
          ? error.errors[0].message
          : t("webChannel.logo.uploadError"),
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {value ? (
        <div className="flex items-center gap-inline">
          <img src={value} alt={t("webChannel.logo.current")} className="size-16 rounded-lg border object-contain" />
          <IconButton icon={XIcon} label={t("webChannel.logo.remove")} size="sm" onClick={() => set("")} />
        </div>
      ) : null}
      <FileDropzone
        accept={rules.accept}
        disabled={uploading}
        onFiles={(files) => void upload(files)}
        title={value ? t("webChannel.logo.replace") : t("webChannel.logo.upload")}
        hint={rules.hint ?? t("webChannel.logo.hint", { max: rules.maxSizeKb })}
        className={value ? "p-stack" : undefined}
      />
      {uploading ? <Spinner size="sm" label={t("webChannel.logo.uploading")} /> : null}
      <Input
        id={id}
        aria-invalid={invalid || problem !== null}
        aria-describedby={[describedBy, problem ? `${id}-upload-error` : null].filter(Boolean).join(" ") || undefined}
        value={value}
        onChange={(event) => set(event.target.value)}
        onBlur={onBlur}
        placeholder={t("webChannel.logo.urlPlaceholder")}
        inputMode="url"
      />
      {problem ? (
        <p id={`${id}-upload-error`} role="alert" className="text-body-sm text-destructive">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
