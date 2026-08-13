"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { Menu, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { UserMenu } from "@/components/layout/user-menu";
import { DemoBadge } from "@/components/demo-badge";

export type NavItem = {
  label: string;
  href: string;
  // A pre-rendered <Icon /> element, not a component reference — Server
  // Components can pass React elements to Client Components, but not raw
  // function/component references (they aren't serializable).
  icon: React.ReactNode;
};

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" && item.href !== "/admin" && pathname.startsWith(item.href));

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-secondary text-secondary-foreground"
                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
            )}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function LogoutButton({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        onNavigate?.();
        void signOut({ callbackUrl: "/" });
      }}
      className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
    >
      <LogOut className="size-4 shrink-0" aria-hidden="true" />
      Logout
    </button>
  );
}

export function DashboardShell({
  navItems,
  brandLabel,
  user,
  notificationBell,
  children,
}: {
  navItems: NavItem[];
  brandLabel: string;
  user: { name?: string | null; email?: string | null; image?: string | null };
  notificationBell?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="hidden w-64 shrink-0 flex-col border-r px-4 py-6 md:flex">
        <Link href="/" className="font-heading mb-6 block px-2 text-lg font-semibold tracking-tight">
          Aurum
          <span className="ml-2 align-middle font-sans text-xs font-normal text-muted-foreground">
            {brandLabel}
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto">
          <NavLinks items={navItems} />
        </div>
        <div className="mt-4 border-t pt-4">
          <LogoutButton />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/95 px-4 backdrop-blur">
          <div className="flex items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-72 flex-col p-4">
                <SheetTitle className="font-heading mb-4 px-2 text-lg font-semibold">
                  Aurum
                </SheetTitle>
                <div className="flex-1 overflow-y-auto">
                  <NavLinks items={navItems} onNavigate={() => setMobileOpen(false)} />
                </div>
                <div className="mt-4 border-t pt-4">
                  <LogoutButton onNavigate={() => setMobileOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
            <DemoBadge />
          </div>
          <div className="flex items-center gap-1">
            {notificationBell}
            <UserMenu name={user.name} email={user.email} image={user.image} />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
