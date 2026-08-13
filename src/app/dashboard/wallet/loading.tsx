import { Skeleton } from "@/components/ui/skeleton";
import { StatCardGridSkeleton } from "@/components/skeletons";

export default function WalletLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>
      <StatCardGridSkeleton count={3} />
      <div className="flex gap-3">
        <Skeleton className="h-9 w-24" />
        <Skeleton className="h-9 w-24" />
      </div>
    </div>
  );
}
