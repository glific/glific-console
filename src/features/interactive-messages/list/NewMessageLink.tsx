import { PlusIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export function NewMessageLink() {
  const { t } = useTranslation();
  return (
    <Button asChild>
      <Link to="/interactive-message/add">
        <PlusIcon aria-hidden="true" />
        {t("interactiveMessages.new")}
      </Link>
    </Button>
  );
}
