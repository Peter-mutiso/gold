import { StatusBadge } from "@/components/status-badge";
import { CurrencyAmount } from "@/components/currency-amount";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateInvestmentProgress } from "@/lib/investment-progress";

type InvestmentCardData = {
  id: string;
  amount: { toString(): string };
  currency: string;
  totalEarned: { toString(): string };
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  startDate: Date;
  endDate: Date | null;
  package: { name: string; durationDays: number };
};

export function InvestmentCard({ investment }: { investment: InvestmentCardData }) {
  const { progressPercent, expectedEnd, daysRemaining } = calculateInvestmentProgress(investment);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-base">{investment.package.name}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            <CurrencyAmount amount={investment.amount.toString()} currency={investment.currency} />
          </p>
        </div>
        <StatusBadge status={investment.status} />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{investment.startDate.toLocaleDateString()}</span>
            <span>
              {investment.status === "ACTIVE"
                ? `${daysRemaining} day${daysRemaining === 1 ? "" : "s"} left`
                : expectedEnd.toLocaleDateString()}
            </span>
          </div>
          <Progress value={progressPercent} aria-label={`${progressPercent}% of term elapsed`} />
        </div>
        <div className="flex items-center justify-between border-t pt-3 text-sm">
          <span className="text-muted-foreground">Accumulated earnings</span>
          <span className="font-medium tabular-nums">
            <CurrencyAmount amount={investment.totalEarned.toString()} currency={investment.currency} />
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
