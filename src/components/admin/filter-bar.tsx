import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export type AdminFilterOption = { label: string; value: string };
export type AdminFilterField = {
  name: string;
  label: string;
  value?: string;
  options: AdminFilterOption[];
};

/**
 * A plain GET form — no client JS required. Every admin list page uses the
 * same shape: a free-text search box plus zero or more dropdown filters,
 * all read back server-side from `searchParams` by the page itself.
 */
export function AdminFilterBar({
  action,
  searchPlaceholder = "Search…",
  searchDefault,
  filters,
}: {
  action: string;
  searchPlaceholder?: string;
  searchDefault?: string;
  filters?: AdminFilterField[];
}) {
  const hasActiveFilter = Boolean(searchDefault) || (filters?.some((f) => f.value) ?? false);

  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="min-w-48 flex-1 space-y-1">
        <label htmlFor="q" className="text-xs text-muted-foreground">
          Search
        </label>
        <Input id="q" name="q" placeholder={searchPlaceholder} defaultValue={searchDefault} />
      </div>

      {filters?.map((field) => (
        <div key={field.name} className="space-y-1">
          <label htmlFor={field.name} className="text-xs text-muted-foreground">
            {field.label}
          </label>
          <select
            id={field.name}
            name={field.name}
            defaultValue={field.value ?? ""}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="">All</option>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      ))}

      <Button type="submit" size="sm" variant="secondary">
        Apply
      </Button>
      {hasActiveFilter && (
        <Button asChild type="button" size="sm" variant="ghost">
          <Link href={action}>Clear</Link>
        </Button>
      )}
    </form>
  );
}
