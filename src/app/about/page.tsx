import { Construction, ShieldAlert } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <p className="text-xs font-medium uppercase tracking-widest text-primary">About</p>
          <h1 className="font-heading mt-1.5 mb-8 text-3xl font-semibold tracking-tight">
            About this environment
          </h1>

          <div className="space-y-4">
            <Card>
              <CardHeader className="flex-row items-start gap-3 space-y-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Construction className="size-4.5" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle className="text-base">MVP status</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                This platform is under active development. Investment packages,
                earning formulas, supported cryptocurrencies, and deposit or
                withdrawal rules have not been finalized by the business owner.
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-start gap-3 space-y-0">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <ShieldAlert className="size-4.5" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle className="text-base">No real funds involved</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                No real cryptocurrency transfers or real-money withdrawals are
                processed in this environment. Every balance, rate, and
                transaction shown is demo data.
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
