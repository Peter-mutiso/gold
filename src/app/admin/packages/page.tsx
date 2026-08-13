import Link from "next/link";
import { listAllPackages } from "@/lib/services/packageService";
import { DemoBadge } from "@/components/demo-badge";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PackageFormDialog } from "./package-form-dialog";
import { PackageActiveToggle } from "./package-active-toggle";
import { PackageDangerActions } from "./package-danger-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

export default async function AdminPackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const { archived } = await searchParams;
  const includeArchived = archived === "1";
  const packages = await listAllPackages({ includeArchived });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Mining packages</h1>
        <div className="flex items-center gap-2">
          <DemoBadge label="TERMS NOT FINAL" />
          <PackageFormDialog trigger={<Button size="sm">New package</Button>} />
        </div>
      </div>

      <Link
        href={includeArchived ? "/admin/packages" : "/admin/packages?archived=1"}
        className="text-sm text-primary underline underline-offset-4"
      >
        {includeArchived ? "Hide archived packages" : "Show archived packages"}
      </Link>

      {packages.length === 0 ? (
        <EmptyState
          title="No packages yet"
          description="Create a package to make it available on the public packages page and investor dashboard."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Range</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Earning method</TableHead>
                <TableHead>Featured</TableHead>
                <TableHead>Active</TableHead>
                <TableHead />
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {packages.map((pkg) => (
                <TableRow key={pkg.id} className={pkg.isArchived ? "opacity-60" : undefined}>
                  <TableCell className="font-medium">
                    {pkg.name}
                    {pkg.isArchived && (
                      <Badge variant="outline" className="ml-2 border-muted-foreground/40 text-muted-foreground">
                        Archived
                      </Badge>
                    )}
                    {pkg.hashratePower && (
                      <span className="ml-2 text-xs text-muted-foreground">{pkg.hashratePower}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {pkg.minAmount.toString()}–{pkg.maxAmount.toString()} {pkg.currency}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{pkg.durationDays} days</TableCell>
                  <TableCell className="text-muted-foreground">
                    {pkg.earningMethod === "NONE" ? (
                      <span className="text-xs">Not configured</span>
                    ) : (
                      <span className="text-xs">
                        {pkg.earningMethod.replace("_", " ").toLowerCase()} · {pkg.earningSchedule.toLowerCase()}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    {pkg.featured && (
                      <Badge variant="outline" className="border-primary/40 text-primary">
                        Featured
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <PackageActiveToggle id={pkg.id} isActive={pkg.isActive} isArchived={pkg.isArchived} />
                  </TableCell>
                  <TableCell>
                    <PackageFormDialog
                      initial={{
                        id: pkg.id,
                        name: pkg.name,
                        slug: pkg.slug,
                        description: pkg.description ?? "",
                        minAmount: pkg.minAmount.toString(),
                        maxAmount: pkg.maxAmount.toString(),
                        durationDays: String(pkg.durationDays),
                        currency: pkg.currency,
                        earningMethod: pkg.earningMethod,
                        earningSchedule: pkg.earningSchedule,
                        fixedEarningAmount: pkg.fixedEarningAmount?.toString() ?? "",
                        dailyReturnRate: pkg.dailyReturnRate?.toString() ?? "",
                        config: pkg.config && Object.keys(pkg.config as object).length > 0 ? JSON.stringify(pkg.config) : "",
                        hashratePower: pkg.hashratePower ?? "",
                        imageUrl: pkg.imageUrl ?? "",
                        isActive: pkg.isActive,
                        featured: pkg.featured,
                      }}
                      trigger={
                        <Button size="sm" variant="outline">
                          Edit
                        </Button>
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <PackageDangerActions id={pkg.id} isArchived={pkg.isArchived} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
