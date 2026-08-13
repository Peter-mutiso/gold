import {
  LayoutDashboard,
  Pickaxe,
  Package,
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  Receipt,
  TrendingUp,
  User,
  Bell,
} from "lucide-react";
import { requireActiveSession } from "@/lib/session";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { NotificationBell } from "@/components/layout/notification-bell";

const iconProps = { className: "size-4 shrink-0", "aria-hidden": true } as const;

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard {...iconProps} /> },
  { label: "My Mining", href: "/dashboard/my-mining", icon: <Pickaxe {...iconProps} /> },
  { label: "Mining Packages", href: "/dashboard/mining-packages", icon: <Package {...iconProps} /> },
  { label: "Wallet", href: "/dashboard/wallet", icon: <Wallet {...iconProps} /> },
  { label: "Deposit", href: "/dashboard/deposit", icon: <ArrowDownToLine {...iconProps} /> },
  { label: "Withdraw", href: "/dashboard/withdraw", icon: <ArrowUpFromLine {...iconProps} /> },
  { label: "Transactions", href: "/dashboard/transactions", icon: <Receipt {...iconProps} /> },
  { label: "Earnings", href: "/dashboard/earnings", icon: <TrendingUp {...iconProps} /> },
  { label: "Profile", href: "/dashboard/profile", icon: <User {...iconProps} /> },
  { label: "Notifications", href: "/dashboard/notifications", icon: <Bell {...iconProps} /> },
];

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireActiveSession();

  return (
    <DashboardShell
      navItems={navItems}
      brandLabel="Investor"
      user={session.user}
      notificationBell={<NotificationBell />}
    >
      {children}
    </DashboardShell>
  );
}
