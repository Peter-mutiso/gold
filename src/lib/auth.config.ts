import type { NextAuthConfig } from "next-auth";

// Edge-safe config (no Prisma adapter, no bcrypt / Node APIs) so it can be
// shared with the proxy (middleware), which runs on the Edge runtime.
// The full config with providers lives in auth.ts.
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    jwt: async ({ token, user }) => {
      if (user) {
        token.role = user.role as "USER" | "ADMIN";
        token.id = user.id as string;
      }
      return token;
    },
    session: async ({ session, token }) => {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "USER" | "ADMIN";
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
