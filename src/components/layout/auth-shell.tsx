import Link from "next/link";
import { GoldVeinPattern } from "@/components/layout/gold-vein-pattern";

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1">
      <div className="relative hidden w-[42%] shrink-0 overflow-hidden bg-sidebar md:flex md:flex-col md:justify-between md:p-10 lg:p-14">
        <GoldVeinPattern className="pointer-events-none absolute inset-0 h-full w-full text-primary" />
        <div className="relative z-10">
          <Link href="/" className="font-heading text-2xl font-semibold tracking-tight text-foreground">
            Aurum
          </Link>
        </div>
        <div className="relative z-10 max-w-sm">
          <p className="font-heading text-3xl leading-tight text-foreground lg:text-4xl">
            A disciplined approach to gold mining investment.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            This is an MVP demo environment. Every figure, package, and rate
            you see is placeholder data pending final approval — no real
            funds are involved yet.
          </p>
        </div>
        <p className="relative z-10 text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Aurum. Demo environment.
        </p>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-sm">
          <Link
            href="/"
            className="font-heading mb-8 block text-center text-2xl font-semibold tracking-tight md:hidden"
          >
            Aurum
          </Link>
          <div className="mb-8 space-y-1.5 text-center md:text-left">
            <p className="text-xs font-medium uppercase tracking-widest text-primary">{eyebrow}</p>
            <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
