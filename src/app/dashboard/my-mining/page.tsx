import Link from "next/link";
import { listMyInvestments } from "@/lib/services/investmentService";
import { DemoBadge } from "@/components/demo-badge";
import { EmptyState } from "@/components/empty-state";
import { InvestmentCard } from "@/components/mining/investment-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function MyMiningPage() {
  const investments = await listMyInvestments();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">My mining</h1>
          <p className="text-sm text-muted-foreground">
            Your demo investment positions, active and past.
          </p>
        </div>
        <DemoBadge />
      </div>

      {investments.length === 0 ? (
        <EmptyState
          title="No investments yet"
          description="Browse mining packages to start your first demo investment."
        >
          <Button asChild size="sm" className="mt-4">
            <Link href="/dashboard/mining-packages">Browse mining packages</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {investments.map((inv) => (
            <InvestmentCard key={inv.id} investment={inv} />
          ))}
        </div>
      )}
    </div>
  );
}
