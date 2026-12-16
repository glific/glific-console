import type { ReactNode } from "react";

export function MessageDetail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex gap-stack border-t py-3 text-body first:border-t-0">
      <dt className="w-32 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}
