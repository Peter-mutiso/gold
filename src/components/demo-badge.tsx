import { Badge } from "@/components/ui/badge";

// Reused anywhere financial figures or business rules are displayed, so it's
// always clear to users and stakeholders that the numbers aren't final/real.
export function DemoBadge({ label = "DEMO DATA" }: { label?: string }) {
  return (
    <Badge
      variant="outline"
      className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
    >
      {label}
    </Badge>
  );
}
