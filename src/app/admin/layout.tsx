import {
  LayoutDashboard,
  Users,
  Package,
  Pickaxe,
  ArrowDownToLine,
  ArrowUpFromLine,
  TrendingUp,
  ArrowLeftRight,
  WalletCards,
  Bell,
  Settings,
  ScrollText,
} from "lucide-react";
import { requireActiveSession } from "@/lib/session";
import { DashboardShell, type NavItem } from "@/components/layout/dashboard-shell";
import { NotificationBell } from "@/components/layout/notification-bell";

const iconProps = { className: "size-4 shrink-0", "aria-hidden": true } as const;

const navItems: NavItem[] = [
  { label: "Overview", href: "/admin", icon: <LayoutDashboard {...iconProps} /> },
  { label: "Users", href: "/admin/users", icon: <Users {...iconProps} /> },
  { label: "Mining Packages", href: "/admin/packages", icon: <Package {...iconProps} /> },
  { label: "Investments", href: "/admin/investments", icon: <Pickaxe {...iconProps} /> },
  { label: "Deposits", href: "/admin/deposits", icon: <ArrowDownToLine {...iconProps} /> },
  { label: "Withdrawals", href: "/admin/withdrawals", icon: <ArrowUpFromLine {...iconProps} /> },
  { label: "Earnings", href: "/admin/earnings", icon: <TrendingUp {...iconProps} /> },
  { label: "Transactions", href: "/admin/transactions", icon: <ArrowLeftRight {...iconProps} /> },
  { label: "Wallets", href: "/admin/wallets", icon: <WalletCards {...iconProps} /> },
  { label: "Notifications", href: "/admin/notifications", icon: <Bell {...iconProps} /> },
  { label: "Audit Logs", href: "/admin/audit-log", icon: <ScrollText {...iconProps} /> },
  { label: "Settings", href: "/admin/settings", icon: <Settings {...iconProps} /> },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireActiveSession("ADMIN");

  return (
    <DashboardShell
      navItems={navItems}
      brandLabel="Admin"
      user={session.user}
      notificationBell={<NotificationBell />}
    >
      {children}
    </DashboardShell>
  );
}
