import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const CARDS = ["a", "b", "c", "d", "e", "f"];

export function GallerySkeleton() {
  return (
    <ul aria-busy="true" className="grid gap-stack sm:grid-cols-2 xl:grid-cols-3">
      {CARDS.map((key) => (
        <li key={key}>
          <Card className="gap-stack px-4">
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </Card>
        </li>
      ))}
    </ul>
  );
}
