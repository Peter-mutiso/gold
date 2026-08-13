import Link from "next/link";
import { SlidersHorizontal, ShieldCheck, ScrollText } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { DemoBadge } from "@/components/demo-badge";
import { GoldVeinPattern } from "@/components/layout/gold-vein-pattern";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FEATURES = [
  {
    icon: SlidersHorizontal,
    title: "Configurable packages",
    description:
      "Investment terms are admin-managed, not hardcoded — real rules can be plugged in without a rebuild.",
  },
  {
    icon: ShieldCheck,
    title: "Reviewed transactions",
    description:
      "Deposits and withdrawals go through a request/review workflow. No live crypto transfers yet.",
  },
  {
    icon: ScrollText,
    title: "Full audit trail",
    description:
      "Every admin action affecting user funds is logged for accountability.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="relative overflow-hidden">
          <GoldVeinPattern className="pointer-events-none absolute inset-0 h-full w-full text-primary opacity-[0.35] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_30%,black,transparent)]" />
          <div className="relative mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
            <div className="mb-6 flex justify-center">
              <DemoBadge label="MVP DEMO ENVIRONMENT" />
            </div>
            <h1 className="font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              Gold Mining Investment Platform
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-muted-foreground">
              This is a work-in-progress MVP. Investment packages, earning
              formulas, supported currencies, and deposit/withdrawal rules are
              not final — everything shown is placeholder data configured by an
              administrator.
            </p>
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/register">Create a demo account</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/packages">View demo packages</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 sm:pb-28">
          <div className="grid gap-4 sm:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <Card key={title}>
                <CardHeader>
                  <span className="mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <CardTitle className="text-base">{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
