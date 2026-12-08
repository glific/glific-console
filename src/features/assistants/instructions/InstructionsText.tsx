import { useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The first lines of the instructions, with Show all when there's more. */
export function InstructionsText({ text }: { text: string }) {
  const { t } = useTranslation();
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: measured again whenever the text changes
  useLayoutEffect(() => {
    const node = ref.current;
    if (node && !expanded) setOverflows(node.scrollHeight > node.clientHeight);
  }, [text, expanded]);

  return (
    <div className="flex flex-col items-start gap-2">
      <p ref={ref} className={cn("text-body whitespace-pre-wrap", !expanded && "line-clamp-6")}>
        {text}
      </p>
      {overflows || expanded ? (
        <Button variant="link" size="sm" className="px-0" onClick={() => setExpanded((open) => !open)}>
          {expanded ? t("assistants.instructions.showLess") : t("assistants.instructions.showAll")}
        </Button>
      ) : null}
    </div>
  );
}
