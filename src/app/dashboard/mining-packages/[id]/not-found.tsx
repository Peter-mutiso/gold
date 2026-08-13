import Link from "next/link";
import { PackageX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function PackageNotFound() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Card className="max-w-md">
        <CardHeader className="items-center text-center">
          <PackageX className="mb-2 size-8 text-muted-foreground" aria-hidden="true" />
          <CardTitle>Package not available</CardTitle>
          <CardDescription>
            This mining package doesn&apos;t exist or is no longer active.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button asChild>
            <Link href="/dashboard/mining-packages">Browse active packages</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
