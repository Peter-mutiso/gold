import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  COMPLETED: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  APPROVED: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  CONFIRMING: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  PROCESSING: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  PENDING: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  REJECTED: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400",
  FAILED: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400",
  CANCELLED: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400",
  SUSPENDED: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400",
  NOT_SUBMITTED: "border-muted-foreground/30 bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={cn("font-medium", STATUS_STYLES[status])}>
      {status.replaceAll("_", " ")}
    </Badge>
  );
}
