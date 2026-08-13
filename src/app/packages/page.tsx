import Image from "next/image";
import Link from "next/link";
import { Pickaxe } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { DemoBadge } from "@/components/demo-badge";
import { listActivePackages } from "@/lib/services/packageService";
import { auth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// Package data is admin-managed and changes independently of deploys, and
// this route has no DB-independent static shell — always render per-request
// rather than requiring DB access at build time.
export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  const [packages, session] = [await listActivePackages(), await auth()];
  const ctaHref = (id: string) =>
    session?.user.role === "USER" ? `/dashboard/mining-packages/${id}` : "/register";

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <div className="mb-8 flex items-center justify-between">
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              Mining packages
            </h1>
            <DemoBadge label="TERMS NOT FINAL" />
          </div>

          {packages.length === 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">No packages configured yet</CardTitle>
                <CardDescription>
                  An administrator has not published any mining packages.
                  Terms, minimums, and durations shown here will always be
                  admin-configured — none are hardcoded.
                </CardDescription>
              </CardHeader>
            </Card>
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
                    <Button asChild size="sm" className="w-full">
                      <Link href={ctaHref(pkg.id)}>
                        {session?.user.role === "USER" ? "Invest" : "Create account to invest"}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
