import Image from "next/image";
import Link from "next/link";
import { Pickaxe } from "lucide-react";
import { listActivePackages } from "@/lib/services/packageService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function MiningPackagesPage() {
  const packages = await listActivePackages();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">Mining packages</h1>
          <p className="text-sm text-muted-foreground">
            Terms, minimums, and durations are admin-configured and not final.
          </p>
        </div>
        <DemoBadge label="TERMS NOT FINAL" />
      </div>

      {packages.length === 0 ? (
        <EmptyState
          icon={Pickaxe}
          title="No packages available"
          description="An administrator hasn't activated any mining packages yet."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <Card
              key={pkg.id}
              className="flex flex-col overflow-hidden transition-shadow hover:shadow-lg hover:shadow-black/20 hover:ring-primary/25"
            >
              {pkg.imageUrl ? (
                <div className="relative h-32 w-full bg-muted">
                  <Image src={pkg.imageUrl} alt="" fill className="object-cover" unoptimized />
                </div>
              ) : (
                <div className="flex h-24 items-center justify-center bg-secondary/40">
                  <Pickaxe className="size-8 text-primary/60" aria-hidden="true" />
                </div>
              )}
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">{pkg.name}</CardTitle>
                  {pkg.featured && (
                    <Badge variant="outline" className="border-primary/40 text-primary">
                      Featured
                    </Badge>
                  )}
                </div>
                <CardDescription>{pkg.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                <div className="space-y-1 text-sm text-muted-foreground">
                  <p>
                    {pkg.minAmount.toString()}–{pkg.maxAmount.toString()} {pkg.currency} ·{" "}
                    {pkg.durationDays} days
                  </p>
                  {pkg.hashratePower && <p>Mining power: {pkg.hashratePower}</p>}
                </div>
                <div className="flex items-center justify-between">
                  <StatusBadge status="ACTIVE" />
                  <Button asChild size="sm">
                    <Link href={`/dashboard/mining-packages/${pkg.id}`}>Invest</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
