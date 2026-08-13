import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { authConfig } from "@/lib/auth.config";
import { checkRateLimit } from "@/lib/rateLimit";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Custom `code` values the login page maps to specific messages. Thrown
// only after a correct password so we never leak account state (e.g.
// "this account is suspended") to someone who doesn't already know it.
class AccountSuspendedSignInError extends CredentialsSignin {
  code = "account_suspended";
}

class RateLimitedSignInError extends CredentialsSignin {
  code = "rate_limited";
}

// Keyed by the attempted email, not the caller's IP: the goal is to stop
// credential-stuffing against one account regardless of how many source
// IPs it's spread across. See rateLimit.ts for why this is a
// single-instance stopgap, not a production-grade limiter.
const LOGIN_ATTEMPT_LIMIT = 10;
const LOGIN_ATTEMPT_WINDOW_MS = 5 * 60 * 1000;

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (raw) => {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;

        const { allowed } = checkRateLimit(`login:${email}`, LOGIN_ATTEMPT_LIMIT, LOGIN_ATTEMPT_WINDOW_MS);
        if (!allowed) throw new RateLimitedSignInError();

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        if (user.status !== "ACTIVE") throw new AccountSuspendedSignInError();

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
});
