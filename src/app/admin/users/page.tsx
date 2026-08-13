import Link from "next/link";
import { auth } from "@/lib/auth";
import { listUsers } from "@/lib/services/userService";
import { DemoBadge } from "@/components/demo-badge";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { UserRowActions } from "./user-row-actions";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const dynamic = "force-dynamic";

type Role = "USER" | "ADMIN";
type Status = "ACTIVE" | "SUSPENDED";
type Kyc = "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; kycStatus?: string }>;
}) {
  const params = await searchParams;
  const session = await auth();

  const users = await listUsers({
    search: params.q,
    role: (params.role as Role) || undefined,
    status: (params.status as Status) || undefined,
    kycStatus: (params.kycStatus as Kyc) || undefined,
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Users</h1>
        <DemoBadge />
      </div>

      <AdminFilterBar
        action="/admin/users"
        searchPlaceholder="Search by name or email…"
        searchDefault={params.q}
        filters={[
          {
            name: "role",
            label: "Role",
            value: params.role,
            options: [
              { label: "User", value: "USER" },
              { label: "Admin", value: "ADMIN" },
            ],
          },
          {
            name: "status",
            label: "Status",
            value: params.status,
            options: [
              { label: "Active", value: "ACTIVE" },
              { label: "Suspended", value: "SUSPENDED" },
            ],
          },
          {
            name: "kycStatus",
            label: "KYC",
            value: params.kycStatus,
            options: [
              { label: "Not submitted", value: "NOT_SUBMITTED" },
              { label: "Pending", value: "PENDING" },
              { label: "Approved", value: "APPROVED" },
              { label: "Rejected", value: "REJECTED" },
            ],
          },
        ]}
      />

      {users.length === 0 ? (
        <EmptyState title="No users match these filters" />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>KYC</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Update</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.name ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell className="text-muted-foreground">{u.role}</TableCell>
                  <TableCell>
                    <StatusBadge status={u.status} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={u.kycStatus} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {u.createdAt.toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <UserRowActions
                      userId={u.id}
                      role={u.role}
                      status={u.status}
                      kycStatus={u.kycStatus}
                      isSelf={u.id === session?.user.id}
                    />
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="text-sm text-primary underline underline-offset-4"
                    >
                      View
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
