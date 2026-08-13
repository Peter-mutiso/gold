import { Skeleton } from "@/components/ui/skeleton";
import { StatCardGridSkeleton, ChartCardSkeleton, TableSkeleton } from "@/components/skeletons";

export default function EarningsLoading() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <StatCardGridSkeleton count={3} />
      <ChartCardSkeleton />
      <div className="space-y-3">
        <Skeleton className="h-6 w-40" />
        <TableSkeleton />
      </div>
    </div>
  );
}
