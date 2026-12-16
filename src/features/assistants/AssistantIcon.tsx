import { BotIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function AssistantIcon({ size = "default" }: { size?: "default" | "lg" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-ai-soft text-ai",
        size === "lg" ? "size-10 [&_svg]:size-5" : "size-9 [&_svg]:size-4",
      )}
    >
      <BotIcon />
    </span>
  );
}
