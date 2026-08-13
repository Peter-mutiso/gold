import { Skeleton } from "@/components/ui/skeleton";
import { StatCardGridSkeleton, TableSkeleton } from "@/components/skeletons";

export default function AdminLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <StatCardGridSkeleton />
      <div className="space-y-3">
        <Skeleton className="h-6 w-40" />
        <TableSkeleton />
      </div>
    </div>
  );
}
