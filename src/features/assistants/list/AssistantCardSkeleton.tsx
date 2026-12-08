import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function AssistantCardSkeleton() {
  return (
    <Card className="gap-stack px-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-lg" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-5 w-2/3" />
    </Card>
  );
}
