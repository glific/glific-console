import { PlusIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

/** A new message starts with the tag the list is filtered by, as in the current app. */
export function NewMessageLink({ tag = null }: { tag?: string | null }) {
  const { t } = useTranslation();
  return (
    <Button asChild>
      <Link to={tag ? `/interactive-message/add?${new URLSearchParams({ tag })}` : "/interactive-message/add"}>
        <PlusIcon aria-hidden="true" />
        {t("interactiveMessages.new")}
      </Link>
    </Button>
  );
}
