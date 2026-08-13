"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createPackageAction, updatePackageAction } from "@/lib/actions/packages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const EARNING_METHODS = ["NONE", "FIXED", "PERCENTAGE", "DURATION_BASED", "PRODUCTION_BASED"] as const;
const EARNING_SCHEDULES = ["DAILY", "WEEKLY", "MONTHLY", "END_OF_TERM"] as const;

const EARNING_METHOD_LABELS: Record<(typeof EARNING_METHODS)[number], string> = {
  NONE: "None — engine credits nothing",
  FIXED: "Fixed amount per cycle",
  PERCENTAGE: "Percentage of principal per cycle",
  DURATION_BASED: "Duration-based (pro-rated demo total)",
  PRODUCTION_BASED: "Mining production-based (no feed yet — credits 0)",
};

export type PackageFormValues = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  minAmount: string;
  maxAmount: string;
  durationDays: string;
  currency: string;
  earningMethod: (typeof EARNING_METHODS)[number];
  earningSchedule: (typeof EARNING_SCHEDULES)[number];
  fixedEarningAmount: string;
  dailyReturnRate: string;
  config: string;
  hashratePower: string;
  imageUrl: string;
  isActive: boolean;
  featured: boolean;
};

const EMPTY: PackageFormValues = {
  name: "",
  slug: "",
  description: "",
  minAmount: "",
  maxAmount: "",
  durationDays: "",
  currency: "USDT",
  earningMethod: "NONE",
  earningSchedule: "DAILY",
  fixedEarningAmount: "",
  dailyReturnRate: "",
  config: "",
  hashratePower: "",
  imageUrl: "",
  isActive: false,
  featured: false,
};

export function PackageFormDialog({
  initial,
  trigger,
}: {
  initial?: PackageFormValues;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<PackageFormValues>(initial ?? EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof PackageFormValues>(key: K, value: PackageFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    let config: Record<string, unknown> = {};
    if (values.config.trim()) {
      try {
        const parsed = JSON.parse(values.config);
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
          throw new Error("not an object");
        }
        config = parsed;
      } catch {
        setError("Extra config must be valid JSON (a plain object), e.g. {\"totalTargetAmount\": 50}.");
        return;
      }
    }

    setLoading(true);

    const input = {
      name: values.name,
      slug: values.slug,
      description: values.description,
      // Amounts are passed through as the raw strings the user typed —
      // the server parses them into exact Prisma.Decimal values itself
      // (see amountSchema/optionalAmountSchema in validations/shared.ts)
      // rather than this component pre-converting through a JS number.
      minAmount: values.minAmount,
      maxAmount: values.maxAmount,
      durationDays: Number(values.durationDays),
      currency: values.currency,
      earningMethod: values.earningMethod,
      earningSchedule: values.earningSchedule,
      fixedEarningAmount: values.fixedEarningAmount,
      dailyReturnRate: values.dailyReturnRate,
      config,
      hashratePower: values.hashratePower,
      imageUrl: values.imageUrl,
      isActive: values.isActive,
      featured: values.featured,
    };

    const result = values.id
      ? await updatePackageAction(values.id, input)
      : await createPackageAction(input);

    setLoading(false);

    if ("error" in result) {
      setError(result.error);
      return;
    }

    setOpen(false);
    if (!values.id) setValues(EMPTY);
    router.refresh();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{values.id ? "Edit package" : "New package"}</DialogTitle>
          <DialogDescription>
            Terms are placeholder until the client approves real business
            rules. Packages default to inactive.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" required value={values.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="slug">Slug</Label>
              <Input id="slug" required value={values.slug} onChange={(e) => set("slug", e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={2}
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="minAmount">Min amount</Label>
              <Input
                id="minAmount"
                type="number"
                step="any"
                required
                value={values.minAmount}
                onChange={(e) => set("minAmount", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxAmount">Max amount</Label>
              <Input
                id="maxAmount"
                type="number"
                step="any"
                required
                value={values.maxAmount}
                onChange={(e) => set("maxAmount", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="durationDays">Duration (days)</Label>
              <Input
                id="durationDays"
                type="number"
                required
                value={values.durationDays}
                onChange={(e) => set("durationDays", e.target.value)}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="currency">Currency</Label>
              <Input
                id="currency"
                required
                value={values.currency}
                onChange={(e) => set("currency", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Earnings engine</p>
              <p className="text-xs text-muted-foreground">
                Terms are not final. NONE keeps this package earning nothing
                until the client approves a real formula.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="earningMethod">Calculation method</Label>
                <Select value={values.earningMethod} onValueChange={(v) => set("earningMethod", v as PackageFormValues["earningMethod"])}>
                  <SelectTrigger id="earningMethod">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EARNING_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {EARNING_METHOD_LABELS[m]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="earningSchedule">Schedule</Label>
                <Select value={values.earningSchedule} onValueChange={(v) => set("earningSchedule", v as PackageFormValues["earningSchedule"])}>
                  <SelectTrigger id="earningSchedule">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EARNING_SCHEDULES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s.replace("_", " ").toLowerCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fixedEarningAmount">Fixed amount per cycle (FIXED method)</Label>
                <Input
                  id="fixedEarningAmount"
                  type="number"
                  step="any"
                  min="0"
                  placeholder="Not final"
                  value={values.fixedEarningAmount}
                  onChange={(e) => set("fixedEarningAmount", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dailyReturnRate">Rate % per cycle (PERCENTAGE method)</Label>
                <Input
                  id="dailyReturnRate"
                  type="number"
                  step="any"
                  placeholder="Not final"
                  value={values.dailyReturnRate}
                  onChange={(e) => set("dailyReturnRate", e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="config">Extra config JSON (DURATION_BASED reads totalTargetAmount here)</Label>
              <Textarea
                id="config"
                rows={2}
                placeholder='e.g. {"totalTargetAmount": 50}'
                value={values.config}
                onChange={(e) => set("config", e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="hashratePower">Mining power / hashrate (optional)</Label>
              <Input
                id="hashratePower"
                placeholder="e.g. 150 TH/s"
                value={values.hashratePower}
                onChange={(e) => set("hashratePower", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="imageUrl">Image URL (optional)</Label>
              <Input
                id="imageUrl"
                type="url"
                placeholder="https://…"
                value={values.imageUrl}
                onChange={(e) => set("imageUrl", e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch
              id="featured"
              checked={values.featured}
              onCheckedChange={(checked) => set("featured", checked)}
            />
            <Label htmlFor="featured" className="font-normal">
              Featured — highlighted first on the packages page
            </Label>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : values.id ? "Save changes" : "Create package"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
