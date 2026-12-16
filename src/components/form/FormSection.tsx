import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";

export function FormSection({
  title,
  description,
  aside,
  children,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  /** Shown beside the title, outside the heading so it isn't read as part of its name. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-stack", className)}>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-inline">
          <h2 id={id} className="text-heading">
            {title}
          </h2>
          {aside}
        </div>
        {description ? <p className="text-body text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
