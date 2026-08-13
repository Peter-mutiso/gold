import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pickaxe } from "lucide-react";
import { getActivePackageById } from "@/lib/services/packageService";
import { listMyWallets } from "@/lib/services/walletService";
import { DemoBadge } from "@/components/demo-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PurchaseFlow } from "./purchase-flow";

export const dynamic = "force-dynamic";

export default async function MiningPackageDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const pkg = await getActivePackageById(id);
  if (!pkg) notFound();

  const wallets = await listMyWallets();
  const wallet = wallets.find((w) => w.currency === pkg.currency);
  const availableBalance = wallet ? wallet.balance.toString() : "0";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/dashboard/mining-packages">
          <ArrowLeft className="size-4" />
          Back to packages
        </Link>
      </Button>

      <Card className="overflow-hidden">
        {pkg.imageUrl ? (
          <div className="relative h-48 w-full bg-muted">
            <Image src={pkg.imageUrl} alt="" fill className="object-cover" unoptimized />
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center bg-secondary/40">
            <Pickaxe className="size-10 text-primary/60" aria-hidden="true" />
          </div>
        )}
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="font-heading text-xl">{pkg.name}</CardTitle>
            {pkg.featured && (
              <Badge variant="outline" className="border-primary/40 text-primary">
                Featured
              </Badge>
            )}
            <DemoBadge label="TERMS NOT FINAL" />
          </div>
          {pkg.description && <p className="text-sm text-muted-foreground">{pkg.description}</p>}
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">Investment range</dt>
              <dd className="font-medium">
                {pkg.minAmount.toString()}–{pkg.maxAmount.toString()} {pkg.currency}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Duration</dt>
              <dd className="font-medium">{pkg.durationDays} days</dd>
            </div>
            {pkg.hashratePower && (
              <div>
                <dt className="text-muted-foreground">Mining power</dt>
                <dd className="font-medium">{pkg.hashratePower}</dd>
              </div>
            )}
            <div>
              <dt className="text-muted-foreground">Currency</dt>
              <dd className="font-medium">{pkg.currency}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <PurchaseFlow
        packageId={pkg.id}
        packageName={pkg.name}
        currency={pkg.currency}
        minAmount={pkg.minAmount.toString()}
        maxAmount={pkg.maxAmount.toString()}
        availableBalance={availableBalance}
      />
    </div>
  );
}
