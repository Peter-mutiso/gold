# Aurum — Gold Mining Investment Platform (MVP)

Work-in-progress MVP for a gold mining investment platform. Investment
packages, earning formulas, supported currencies, and deposit/withdrawal
rules are **not final** — the business owner has not approved real
financial logic yet. Everything financial in this codebase is
placeholder/demo data by design, and no real cryptocurrency transfers or
real-money withdrawals are implemented. Every business rule (package terms,
currencies, withdrawal fees/limits) is admin-configurable data rather than
hardcoded logic, so real rules can be plugged in later without a rebuild.

The app has three surfaces:

- **Public** (`/`, `/packages`, `/about`) — marketing pages, no auth required.
- **Investor dashboard** (`/dashboard/*`) — role `USER`: wallet, mining
  packages, deposits/withdrawals, earnings, transactions, profile.
- **Admin dashboard** (`/admin/*`) — role `ADMIN`: user management, package
  configuration, deposit/withdrawal review, manual earnings, audit log,
  platform settings.

## Technology stack

- **Framework**: Next.js 16 (App Router, Turbopack, TypeScript)
- **UI**: Tailwind CSS v4 + shadcn/ui (Radix primitives), Recharts for charts
- **Auth**: Auth.js (NextAuth v5) — credentials provider, JWT sessions,
  role-based access (`USER` / `ADMIN`)
- **Database**: PostgreSQL via Prisma ORM 7, using the `@prisma/adapter-pg`
  driver adapter (no native Prisma query-engine binary — talks to Postgres
  directly over `pg`, which avoids the usual engine/OpenSSL platform
  mismatches on serverless hosts)
- **Validation**: Zod (also used to parse money fields straight into
  `Prisma.Decimal` — see `src/lib/money.ts`)
- **Testing**: Node's built-in test runner (`node:test`), no separate test
  framework dependency

## Local setup

### 1. Start a local Postgres

```bash
docker compose up -d
```

This starts Postgres on `localhost:5432` with credentials matching
`.env.example`. If you don't use Docker, point `DATABASE_URL` at any
Postgres instance instead (a native install, or a free-tier hosted Postgres
like Neon or Supabase).

> `npx prisma dev` (a local ephemeral Postgres Prisma can spin up without
> Docker) also works for one-off `migrate`/`seed` commands, but its local
> proxy was unstable under sustained concurrent connections in testing —
> don't rely on it as the database behind a running `npm run dev` session.

### 2. Configure environment variables

```bash
cp .env.example .env
```

Generate a real `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

See [Environment variables](#environment-variables) below for what each one
does.

### 3. Install dependencies, migrate, and seed

```bash
npm install
npm run db:migrate
npm run db:seed
```

The seed script creates two demo accounts (password `ChangeMe123!` for
both) — **local development only, never run against a real/production
database**:

- `admin@example.com` — role `ADMIN`
- `investor@example.com` — role `USER`

It also creates placeholder investment packages and currencies, all clearly
marked as demo data pending client approval.

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

Set these as real secrets in your deployment platform (e.g. the Vercel
project's Environment Variables settings) — **never commit actual values**.
`.env.example` documents the same list with placeholder values and is safe
to commit.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Postgres connection string (`postgresql://user:pass@host:port/db?schema=public`). In production, use a connection string from a provider meant for serverless (see [Deployment notes](#deployment-notes)). |
| `AUTH_SECRET` | Yes | Auth.js session/JWT signing secret. Generate a fresh 32-byte value per environment — **never reuse the local dev value in production**. |
| `AUTH_URL` | Yes | The canonical base URL of the deployment (e.g. `https://your-app.vercel.app` or a custom domain). Used by Auth.js for callback/redirect URLs. |
| `DEMO_MODE` | Yes | Must stay `"true"` until the client finalizes real financial rules and payment integrations. Gates demo/mock labeling across the app. |
| `CRON_SECRET` | No | Shared secret for `POST /api/cron/run-earnings`. Leave unset to keep that route disabled (it returns `503` with no secret configured). Only set this if you wire up a scheduler (e.g. Vercel Cron) to call it. |

No `NEXT_PUBLIC_*` variables are used — nothing environment-derived is
exposed to the browser.

## Database setup

Schema and migrations live in `prisma/`:

- `prisma/schema.prisma` — data model
- `prisma/migrations/` — versioned SQL migrations, committed to Git and
  applied in order
- `prisma/seed.ts` — demo-only seed data (see [Local setup](#local-setup))

Commands:

```bash
npm run db:migrate   # prisma migrate dev — local development (creates + applies migrations)
npm run db:push      # prisma db push — schema prototyping without a migration (not for production)
npm run db:seed      # prisma db seed — demo data (local/staging only)
npm run db:studio    # prisma studio — visual DB browser
```

In production, migrations are applied with `prisma migrate deploy` (see
[Deployment notes](#deployment-notes)) — never `migrate dev` or `db push`
against a live database.

## Development commands

```bash
npm run dev     # start the dev server (Turbopack)
npm run lint    # ESLint
```

## Test commands

```bash
npm run test    # run the full test suite (node:test)
```

Covers monetary precision (`src/lib/money.ts`), the earnings calculation
engine, input validation edge cases, and wallet balance integration tests
(the last group runs against a real Postgres database — point `DATABASE_URL`
at your local dev database before running).

## Build command

```bash
npm run build   # prisma generate && next build
```

`npm start` runs the built app (`next start`) — this is what a
non-serverless host would run; Vercel invokes the built output directly and
doesn't need `next start`.

## Deployment notes

This app is built for [Vercel](https://vercel.com):

- **Framework detection**: Vercel auto-detects Next.js — no `vercel.json` is
  required for a standard deployment.
- **Build command**: `npm run build` (already wired to run `prisma generate`
  first, so the generated client is always fresh regardless of Vercel's
  install-step caching behavior).
- **Environment variables**: set every variable from
  [Environment variables](#environment-variables) in the Vercel project
  settings for each environment (Production/Preview/Development) you use.
  Generate a distinct `AUTH_SECRET` per environment.
- **Database migrations**: Vercel's build step does not run migrations for
  you. Before (or as part of) each deploy that includes schema changes, run:

  ```bash
  npx prisma migrate deploy
  ```

  against the production `DATABASE_URL`, from CI or a one-off shell with
  that variable set — not from a hook the build itself runs implicitly, so
  a bad migration can't take down the build.

- **Serverless connection limits**: Vercel functions are short-lived and can
  run many concurrent instances, each opening its own Postgres connection.
  A plain Postgres connection string can exhaust the database's connection
  limit under load. Use a connection-pooled URL (e.g. Neon's pooled
  connection string, Supabase's "Transaction" pooler, or PgBouncer in front
  of a self-managed Postgres) for `DATABASE_URL` in production.
- **Runtime**: every route in this app (pages, Server Actions, API routes,
  and `src/proxy.ts`) runs on the Node.js runtime — nothing depends on the
  Edge runtime, so there are no Edge-only API restrictions to work around
  (bcrypt and the Prisma adapter both require Node).
- **Scheduled earnings (optional)**: the earnings engine currently only runs
  when an admin triggers it from `/admin/investments`. If you want it on a
  timer, configure Vercel Cron to `POST /api/cron/run-earnings` with an
  `x-cron-secret` header matching `CRON_SECRET` — until `CRON_SECRET` is
  set, that route stays disabled.

## Project structure

- `src/app/` — routes: public marketing pages, `/dashboard/*` (investor,
  role `USER`+), `/admin/*` (role `ADMIN` only), `/api/auth/*`,
  `/api/cron/*`
- `src/lib/auth.ts` / `src/lib/auth.config.ts` — Auth.js config, split so the
  lightweight route-guard config (`auth.config.ts`) can be shared with
  `src/proxy.ts` without pulling in Node-only code unnecessarily
- `src/proxy.ts` — route protection (Next.js 16's replacement for
  `middleware.ts`)
- `src/lib/prisma.ts` — Prisma client singleton
- `src/lib/money.ts` — the platform's monetary precision policy (exact
  `Prisma.Decimal` arithmetic everywhere; see the file's own doc comment)
- `prisma/schema.prisma` — data model
- `prisma/seed.ts` — demo data seeding

## Design principle: business rules are configuration, not code

Since packages, formulas, currencies, and deposit/withdrawal rules aren't
finalized, they're modeled as **admin-configurable data**:

- `InvestmentPackage.config` is a free-form JSON field for terms — no
  hardcoded earning formula exists anywhere in the app.
- `PlatformSetting` holds platform-wide toggles (e.g. `demoMode`).
- Deposits/withdrawals are request → admin-review workflows, not live
  transfers.
- Anything user-facing that touches money is labeled DEMO/placeholder in the
  UI until the client finalizes rules.

When the client locks in real rules, implement them by teaching the
admin-configuration UI and a calculation service to read `config`, rather
than hardcoding values into components.
