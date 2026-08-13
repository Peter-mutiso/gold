import type { LucideIcon } from "lucide-react";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="font-heading text-2xl font-semibold tabular-nums">{value}</CardTitle>
        {Icon && (
          <CardAction>
            <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon className="size-4.5" aria-hidden="true" />
            </span>
          </CardAction>
        )}
      </CardHeader>
      {hint && <p className="px-6 pb-6 text-sm text-muted-foreground">{hint}</p>}
    </Card>
  );
}
