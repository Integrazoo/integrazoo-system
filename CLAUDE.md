# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server with Turbopack
npm run build    # Production build with Turbopack
npm start        # Start production server (requires build first)

npx drizzle-kit generate   # Generate migration from schema changes
npx drizzle-kit migrate    # Apply migrations to database
npx drizzle-kit studio     # Open Drizzle Studio (DB browser)
```

There is no test runner or lint script configured.

## Environment

Requires a `.env` file with:
- `DATABASE_URL` — Neon PostgreSQL connection string
- `BETTER_AUTH_SECRET` — Secret for better-auth sessions
- `BETTER_AUTH_URL` — App base URL (e.g. `http://localhost:3000`)

## Production deployment (Vercel)

- Vercel project `integrazoo` (team `integrazoo`, renamed from `integrazoo-system`), linked to GitHub `Integrazoo/integrazoo-system`. Pushing to `main` deploys production at https://integrazoo.vercel.app (the old `integrazoo-system.vercel.app` domain is still attached); other branches get preview deployments.
- Production env vars live in Vercel, not in `.env`: `BETTER_AUTH_SECRET` (randomly generated, sensitive), `BETTER_AUTH_URL` (production URL, Production target only), and `DATABASE_URL` plus other `PG*`/`POSTGRES_*` vars injected by the Neon Marketplace integration (sensitive; cannot be read back).
- The production database is a separate Neon database from the local `.env` one. Its schema was created with `drizzle-kit push`, not `migrate`.
- **Never run `drizzle-kit migrate` against production.** Migrations `0000` and `0001` are empty placeholders (the original base schema was created with `push` and never committed), so migrations cannot build a database from scratch, and production's `__drizzle_migrations` table has no records. `migrate` would replay from `0002` and fail. Apply schema changes to production with `drizzle-kit push`, or first set up a migration baseline.
- The Vercel build command is the default (`next build`); do not put `drizzle-kit push --force` back in it, since it auto-approves data-loss changes.
- Preview deployments share the production database: Neon set `DATABASE_URL` for both Preview and Production.
- Login does not work on preview URLs, because `BETTER_AUTH_URL` is set for Production only.

## Architecture

**INTEGRAZOO** is a full-stack livestock management system (Portuguese UI) built with Next.js App Router.

**Stack**: Next.js 16 · React 19 · TypeScript · Drizzle ORM · Neon PostgreSQL · better-auth · Tailwind CSS v4 · Radix UI · React Hook Form + Zod · TanStack Table · Recharts · jsPDF

### Directory structure

```
src/
  app/
    api/                   # Route handlers (auth, bovinos, pesagens, reproducao, saude, saidas, admin, dashboard)
    (dashboard)/           # Protected area
      dashboard/           # Main dashboard with parallel routes + bovino detail
      admin/               # Admin panel (role-gated)
    login/ signup/         # Auth pages
  components/
    ui/                    # Radix-based primitive components (shadcn)
    bovine/                # Bovine detail blocks and actions
    weighing/              # Weighing modals and charts
    disposal/              # Disposal modals
    reproductive-event/    # Reproductive event modals
    health/                # Health event blocks
  db/
    index.ts               # Neon DB connection + Drizzle client
    schema.ts              # Full database schema (single source of truth)
  lib/
    auth.ts                # better-auth server config (isAdmin, requireAdmin helpers)
    auth-client.ts         # better-auth browser client
    models/                # Zod schemas and TypeScript types per entity
    utils/                 # Shared utilities (bovine-calculations, etc.)
```

### Dashboard navigation pattern

The dashboard uses Next.js parallel routes (`@rebanho`, `@pesagens`, `@reproducao`, `@saidas`, `@relatorios`, `@cadastrar`) but page switching is **not** done via URL path navigation. Instead, `src/app/dashboard/layout.tsx` is a client component that reads `?pagina=<slot>` from `useSearchParams` and manually renders the matching parallel route slot. All `default.tsx` files in the parallel route folders export `null`. Navigate between sections by setting `?pagina=rebanho`, `?pagina=pesagens`, etc.

The bovine detail page lives at `src/app/dashboard/bovino/[earTag]/page.tsx` (a real nested route, not a parallel slot).

### Data ownership & composite primary key

The `bovine` table has a **composite primary key** of `(earTag, userId)` — ear tags are unique per user, not globally. All related tables (`weighing`, `disposal`, `reproductive_event`, `health_event`) reference both `bovineEarTag` and `bovineUserId`. Every DB query must filter by the session user's `userId`. The API pattern is:

```ts
const session = await auth.api.getSession({ headers: await headers() });
if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
// then always .where(and(eq(table.field, value), eq(table.userId, session.user.id)))
```

### Zod schema convention

Each entity in `src/lib/models/` defines **two schemas**:
- `*ZodSchema` — for API route validation; date fields accept `string` and transform to `Date`
- `*FormSchema` — for React Hook Form; date fields accept native `Date` objects

Both export TypeScript types via `z.infer`.

### Auth & roles

Two roles: `USER` (default) and `ADMIN`. Middleware (`src/middleware.ts`) guards `/dashboard` (requires any session) and `/admin` (requires ADMIN role). The `isAdmin()` and `requireAdmin()` helpers are in `src/lib/auth.ts`. Admin routes also re-check the role server-side in their route handlers.

### Database schema

All schema changes must go through Drizzle migrations (`generate` → `migrate`). Key enums defined in `schema.ts`:
- `bovineSexEnum`: `macho | fêmea`
- `bovineStatusEnum`: `ativo | vendido | finalizado | morto`
- `eventTypeEnum`: `inseminação | monta | diagnóstico de gestação | parto`
- `healthEventTypeEnum`: `vacinação | vermifugação | tratamento | exame | consulta veterinária | outro`
- `disposalReasonEnum`: `venda | finalizado | morte`
