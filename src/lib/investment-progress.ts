/**
 * Pure presentation math for an investment's time-based progress. Duration
 * comes from the package's configured `durationDays` (admin-set, not a
 * guaranteed maturity/return) — this only visualizes elapsed time.
 */
export function calculateInvestmentProgress(investment: {
  startDate: Date;
  endDate: Date | null;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  package: { durationDays: number };
}) {
  const start = investment.startDate;
  const expectedEnd =
    investment.endDate ??
    new Date(start.getTime() + investment.package.durationDays * 24 * 60 * 60 * 1000);

  if (investment.status === "COMPLETED") {
    return { progressPercent: 100, expectedEnd, daysRemaining: 0 };
  }
  if (investment.status === "CANCELLED") {
    const elapsedAtCancel = investment.endDate
      ? investment.endDate.getTime() - start.getTime()
      : 0;
    const totalMs = investment.package.durationDays * 24 * 60 * 60 * 1000;
    const percent = totalMs > 0 ? Math.min(100, Math.round((elapsedAtCancel / totalMs) * 100)) : 0;
    return { progressPercent: percent, expectedEnd, daysRemaining: 0 };
  }

  const now = Date.now();
  const totalMs = expectedEnd.getTime() - start.getTime();
  const elapsedMs = now - start.getTime();
  const progressPercent =
    totalMs > 0 ? Math.max(0, Math.min(100, Math.round((elapsedMs / totalMs) * 100))) : 0;
  const daysRemaining = Math.max(0, Math.ceil((expectedEnd.getTime() - now) / (24 * 60 * 60 * 1000)));

  return { progressPercent, expectedEnd, daysRemaining };
}
