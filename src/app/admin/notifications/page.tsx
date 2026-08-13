import Link from "next/link";
import { listAllNotifications } from "@/lib/services/notificationService";
import { DemoBadge } from "@/components/demo-badge";
import { EmptyState } from "@/components/empty-state";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

type NotifType = "GENERAL" | "DEPOSIT" | "WITHDRAWAL" | "INVESTMENT" | "EARNING" | "KYC" | "SYSTEM";

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string }>;
}) {
  const params = await searchParams;
  const notifications = await listAllNotifications({
    search: params.q,
    type: (params.type as NotifType) || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Notifications</h1>
        <DemoBadge />
      </div>
      <p className="text-sm text-muted-foreground">
        Read-only view of every notification the platform has sent to a
        user — the same messages they see in their own notification bell.
      </p>

      <AdminFilterBar
        action="/admin/notifications"
        searchPlaceholder="Search user, email, title, or message…"
        searchDefault={params.q}
        filters={[
          {
            name: "type",
            label: "Type",
            value: params.type,
            options: [
              { label: "General", value: "GENERAL" },
              { label: "Deposit", value: "DEPOSIT" },
              { label: "Withdrawal", value: "WITHDRAWAL" },
              { label: "Investment", value: "INVESTMENT" },
              { label: "Earning", value: "EARNING" },
              { label: "KYC", value: "KYC" },
              { label: "System", value: "SYSTEM" },
            ],
          },
        ]}
      />

      {notifications.length === 0 ? (
        <EmptyState title="No notifications match these filters" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Message</TableHead>
                <TableHead>Read</TableHead>
                <TableHead>Sent</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notifications.map((n) => (
                <TableRow key={n.id}>
                  <TableCell>
                    <Link href={`/admin/users/${n.user.id}`} className="font-medium underline-offset-4 hover:underline">
                      {n.user.name ?? "—"}
                    </Link>
                    <div className="text-xs text-muted-foreground">{n.user.email}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{n.type}</TableCell>
                  <TableCell className="font-medium">{n.title}</TableCell>
                  <TableCell className="max-w-80 truncate text-muted-foreground" title={n.message}>
                    {n.message}
                  </TableCell>
                  <TableCell>
                    {n.isRead ? (
                      <Badge variant="outline" className="text-xs">
                        Read
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-primary/40 text-xs text-primary">
                        Unread
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{n.createdAt.toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
