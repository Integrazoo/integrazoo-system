# INTEGRAZOO

**Sistema de gestão de rebanho bovino** — a full-stack livestock management system that replaces paper notebooks and spreadsheets for tracking cattle through their entire lifecycle: registration, weighings, reproductive events, health events, paddock movements, and exits (sale, death, cull).

Built for Brazilian cattle ranchers (Portuguese UI), it works both at the desk for review and reporting and on-site — one-handed on a phone at the chute.

## Features

- **Herd registry (Rebanho)** — register and manage bovines identified by ear tag, with sex, breed, birth date, status, and full per-animal detail pages including a lifecycle timeline
- **Weighings (Pesagens)** — log weighings, track weight gain over time with charts, and compare animals
- **Reproduction (Reprodução)** — record inseminations, natural breeding, pregnancy diagnoses, and calvings; track dams (matrizes) and offspring
- **Health (Saúde)** — vaccinations, deworming, treatments, exams, and vet visits, with health protocols, protocol compliance tracking, and reminders
- **Paddocks (Piquetes)** — manage paddocks and animal movements between them
- **Exits (Saídas)** — record sales, finished animals, and deaths with reasons and values
- **Financial & reports (Financeiro / Relatórios)** — financial overview and PDF report generation (jsPDF)
- **Import / export** — bulk import and export of herd data
- **Dashboard** — herd statistics at a glance
- **Admin panel** — role-gated administration of users and data
- **Multi-user isolation** — every user manages their own herd; ear tags are unique per user, and all data access is scoped to the authenticated user

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack) · React 19 · TypeScript |
| Database | [Neon](https://neon.tech) PostgreSQL · [Drizzle ORM](https://orm.drizzle.team) |
| Auth | [better-auth](https://better-auth.com) (email/password, `USER`/`ADMIN` roles) |
| UI | Tailwind CSS v4 · Radix UI (shadcn/ui) · Lucide icons · Recharts |
| Forms & validation | React Hook Form · Zod |
| Tables | TanStack Table |
| PDF | jsPDF + autotable |
| Tests | Vitest (+ PGlite for in-memory Postgres) |

## Getting Started

### Prerequisites

- Node.js 20+
- A [Neon](https://neon.tech) PostgreSQL database (or any Postgres connection string)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://user:password@host/dbname
BETTER_AUTH_SECRET=your-random-secret
BETTER_AUTH_URL=http://localhost:3000
```

### 3. Run database migrations

```bash
npx drizzle-kit migrate
```

### 4. (Optional) Seed demo data

```bash
npm run seed:demo
```

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, and start managing your herd.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Start production server (after build) |
| `npm test` | Run tests once (Vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run seed:demo` | Seed the database with demo data |
| `npx drizzle-kit generate` | Generate a migration from schema changes |
| `npx drizzle-kit migrate` | Apply migrations |
| `npx drizzle-kit studio` | Open Drizzle Studio (DB browser) |

## Project Structure

```
src/
  app/
    api/                  # Route handlers
      auth/               # better-auth handler
      bovinos/            # Herd CRUD + pesagens, saude, reproductive-event,
                          #   saidas, piquetes, relatorios, import/export, sync…
      admin/              # Admin endpoints (users, stats) — ADMIN only
      dashboard/          # Dashboard stats
    dashboard/            # Protected area (parallel routes per section:
                          #   @rebanho, @pesagens, @reproducao, @saude,
                          #   @saidas, @piquetes, @financeiro, @relatorios…)
      bovino/[earTag]/    # Per-animal detail page
    admin/                # Admin panel (role-gated)
    login/ signup/        # Auth pages
  components/             # UI primitives (shadcn) + feature components
  db/
    schema.ts             # Drizzle schema — single source of truth
    index.ts              # Neon connection + Drizzle client
  lib/
    auth.ts               # better-auth server config + role helpers
    models/               # Zod schemas & types per entity
    utils/                # Shared utilities
  middleware.ts           # Route protection (/dashboard, /admin)
migrations/               # Drizzle SQL migrations
tests/                    # Vitest integration tests (user data isolation)
scripts/                  # Utility scripts (demo seeding)
```

## Architecture Notes

- **Data ownership**: the `bovine` table uses a **composite primary key `(earTag, userId)`** — ear tags are unique per user, not globally. All related tables (weighings, health events, reproductive events, disposals) reference both columns, and every query filters by the session user's id.
- **Dashboard navigation**: dashboard sections are Next.js parallel route slots, switched client-side via the `?pagina=<section>` query param rather than path navigation.
- **Validation convention**: each entity defines two Zod schemas — a `*ZodSchema` for API routes (dates as strings, transformed) and a `*FormSchema` for React Hook Form (native `Date` objects).
- **Roles**: `USER` (default) and `ADMIN`. Middleware guards `/dashboard` (any session) and `/admin` (ADMIN); admin API routes re-check the role server-side.
- **Migrations**: all schema changes go through Drizzle (`generate` → `migrate`) — never edit the database directly.

## Testing

```bash
npm test
```

Integration tests run against an in-memory Postgres (PGlite) and cover per-user data isolation, ensuring one user can never read or mutate another user's herd.

## License

Private — all rights reserved.
