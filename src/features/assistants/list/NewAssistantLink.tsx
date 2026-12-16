import { PlusIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export function NewAssistantLink() {
  const { t } = useTranslation();
  return (
    <Button asChild>
      <Link to="/assistants/add">
        <PlusIcon aria-hidden="true" />
        {t("assistants.new")}
      </Link>
    </Button>
  );
}
