import { cn } from "@/lib/utils";

/**
 * The asterisk after a label for something needed to save; the field itself says so to screen readers. Labels are
 * flex rows with a gap, so it's pulled in to sit against the word; `inline` is for text that isn't (a legend).
 */
export function RequiredMark({ inline = false }: { inline?: boolean }) {
  return (
    <span aria-hidden="true" className={cn("text-destructive", inline ? "ml-0.5" : "-ml-1.5")}>
      *
    </span>
  );
}
