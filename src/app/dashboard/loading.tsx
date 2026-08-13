import { Skeleton } from "@/components/ui/skeleton";
import { StatCardGridSkeleton, ChartCardSkeleton, CardGridSkeleton, TableSkeleton } from "@/components/skeletons";

export default function DashboardLoading() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <StatCardGridSkeleton />
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-6 w-40" />
        <CardGridSkeleton />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-6 w-48" />
        <TableSkeleton />
      </div>
    </div>
  );
}
