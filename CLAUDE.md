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

## Environment

Requires a `.env` file with:
- `DATABASE_URL` — Neon PostgreSQL connection string
- `BETTER_AUTH_SECRET` — Secret for better-auth sessions
- `BETTER_AUTH_URL` — App base URL (e.g. `http://localhost:3000`)

## Architecture

**INTEGRAZOO** is a full-stack livestock management system (Portuguese UI) built with Next.js App Router.

**Stack**: Next.js 16 · React 19 · TypeScript · Drizzle ORM · Neon PostgreSQL · better-auth · Tailwind CSS v4 · Radix UI · React Hook Form + Zod · TanStack Table · Recharts · jsPDF

### Directory structure

```
src/
  app/                   # Next.js App Router
    api/                 # API route handlers
      auth/              # better-auth endpoint
      bovinos/           # Cattle CRUD
      pesagens/          # Weighing records
      reproducao/        # Reproductive events
      saude/             # Health events
      saidas/            # Disposal/exit records
      admin/             # Admin endpoints
    (dashboard)/         # Protected dashboard layout
      rebanho/           # Herd management page
      pesagens/          # Weighings page
      reproducao/        # Reproduction page
      saidas/            # Exits/disposals page
      relatorios/        # Reports page
      cadastrar/         # Registration page
      admin/             # Admin panel
    login/ signup/       # Auth pages
  components/            # Shared React components
    ui/                  # Radix-based primitive components
  db/
    index.ts             # Neon DB connection + Drizzle client
    schema.ts            # Full database schema (single source of truth)
  lib/
    auth.ts              # better-auth server config
    auth-client.ts       # better-auth browser client
    models/              # Business logic helpers
```

### Database schema

Key tables in `src/db/schema.ts`:
- `user` / `session` / `account` / `verification` — better-auth managed
- `bovine` — cattle records with genealogy, sex, status, reproduction type
- `weighing` — weight measurements linked to bovines
- `reproductive_event` — breeding events (inseminação, monta, diagnóstico, parto)
- `health_event` — health records (vacinação, vermifugação, tratamento, exame, etc.)
- `disposal` — exit records (venda, finalizado, morte)

All schema changes must go through Drizzle migrations (`generate` → `migrate`).

### Auth & roles

Authentication uses `better-auth`. Two roles: `USER` and `ADMIN`. Admin routes check role server-side. The auth client (`src/lib/auth-client.ts`) is used in client components; the server config (`src/lib/auth.ts`) is used in API routes and server components.

### Path alias

`@/*` maps to `./src/*` (configured in `tsconfig.json`).
