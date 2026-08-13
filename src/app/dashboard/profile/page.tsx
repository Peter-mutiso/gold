import { getMyProfileWithUser } from "@/lib/services/profileService";
import { StatusBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ProfileForm } from "./profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

function initials(name: string | null, email: string) {
  const source = name?.trim() || email;
  return source
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default async function ProfilePage() {
  const user = await getMyProfileWithUser();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold tracking-tight">Profile</h1>
        <div className="flex gap-2">
          <StatusBadge status={user.status} />
          <StatusBadge status={user.kycStatus} />
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row items-center gap-4 space-y-0">
          <Avatar className="size-16">
            <AvatarImage src={user.image ?? undefined} alt="" />
            <AvatarFallback className="text-lg">{initials(user.name, user.email)}</AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-base">{user.name ?? "Account"}</CardTitle>
            <CardDescription>{user.email} — email can&apos;t be changed here.</CardDescription>
            <p className="mt-1 text-xs text-muted-foreground">
              Member since {user.createdAt.toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <ProfileForm
            initialName={user.name ?? ""}
            initialPhone={user.profile?.phone ?? ""}
            initialCountry={user.profile?.country ?? ""}
            initialAddress={user.profile?.address ?? ""}
            initialBio={user.profile?.bio ?? ""}
            initialImage={user.image ?? ""}
          />
        </CardContent>
      </Card>
    </div>
  );
}
