import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { runEarningsCycleAsSystem } from "@/lib/services/earningService";

/**
 * Extension point for a future scheduler to trigger the earnings engine
 * without an interactive admin session — no cron currently calls this
 * route. Wiring one up (Vercel Cron, an external scheduler, etc. hitting
 * this URL with the shared secret) is the only step left once the client
 * approves running the engine on a real timer; until then, admins trigger
 * runs manually from /admin/investments.
 *
 * Deliberately disabled unless CRON_SECRET is set, so this can't be called
 * unauthenticated by default.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured — this endpoint is disabled." },
      { status: 503 },
    );
  }

  const provided = request.headers.get("x-cron-secret") ?? "";
  if (!timingSafeStringEqual(provided, secret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const results = await runEarningsCycleAsSystem();
    return NextResponse.json({ ranAt: new Date().toISOString(), results });
  } catch {
    // Never forward internal error details (stack traces, DB errors) to
    // whatever is calling this route — same posture as toErrorMessage()
    // for the rest of the app's server actions.
    return NextResponse.json({ error: "The earnings cycle failed to run." }, { status: 500 });
  }
}

/** Constant-time string comparison — avoids leaking how many leading bytes of CRON_SECRET a guess got right via response timing. */
function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    // Still do a (mismatched-length) comparison so the early return above
    // isn't itself a length oracle via an even-earlier short-circuit.
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}
