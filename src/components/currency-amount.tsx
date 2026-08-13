/** Renders a demo financial amount. Accepts a string/number (never a Prisma Decimal directly — convert with .toString() before passing across a server/client boundary). */
export function CurrencyAmount({
  amount,
  currency,
  className,
}: {
  amount: string | number;
  currency: string;
  className?: string;
}) {
  const value = typeof amount === "number" ? amount : Number(amount);
  const formatted = Number.isFinite(value)
    ? value.toLocaleString(undefined, { maximumFractionDigits: 8 })
    : String(amount);

  return (
    <span className={className}>
      {formatted} {currency}
    </span>
  );
}

function formatOne(amount: string | number) {
  const value = typeof amount === "number" ? amount : Number(amount);
  return Number.isFinite(value) ? value.toLocaleString(undefined, { maximumFractionDigits: 8 }) : String(amount);
}

/** Formats a list of {currency, amount} pairs for a stat card: "0" when empty, "500 USDT" for one, "500 USDT, 0.01 BTC" for several. */
export function formatCurrencyList(items: { currency: string; amount: string | number }[]) {
  if (items.length === 0) return "0";
  return items.map((i) => `${formatOne(i.amount)} ${i.currency}`).join(", ");
}
