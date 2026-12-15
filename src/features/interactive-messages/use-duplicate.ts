import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "@/components/ui/sonner";
import { errorMessage } from "@/graphql/payload";
import { type InteractiveMessage, useDuplicateMessage } from "./api";

/** Duplicates a message with all its languages and opens the copy to change, as the prototype does. */
export function useDuplicate() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const duplicate = useDuplicateMessage();
  return {
    isPending: duplicate.isPending,
    run: (message: InteractiveMessage) => {
      const label = t("interactiveMessages.duplicate.name", { name: message.label });
      duplicate.mutate(
        { message, label },
        {
          onSuccess: (id) => {
            toast.success(t("interactiveMessages.duplicate.done", { name: label }));
            navigate(`/interactive-message/${id}/edit`);
          },
          onError: (error) => toast.error(errorMessage(error, t("interactiveMessages.duplicate.failed"))),
        },
      );
    },
  };
}
