# Copilot Workspace Instructions for INTEGRAZOO

## Project overview
- Next.js 16 app router, React 19, TypeScript.
- Tailwind CSS v4, shadcn UI components, Drizzle ORM (PostgreSQL/Neon).
- Domain: farm livestock management (bovinos, pesagens, rebanho, reproducao, saídas).

## Developer setup
- `npm install`
- `npm run dev` (local development: `next dev --turbopack`)
- `npm run build` (production build)
- `npm run start` (production server)

## Key source locations
- `src/app/` : Next.js route structure, page layout, api routes.
- `src/app/dashboard/` : protected admin dashboard sections (`@cadastrar`, `@pesagens`, etc.).
- `src/app/api/` : backend REST endpoints (`bovinos`, `dashboard/stats`, auth).
- `src/app/components/` : UI components by area (`bovine`, `disposal`, `reproductive-event`, `weighing`, `ui`).
- `src/db/schema.ts` : Drizzle schema.
- `src/db/index.ts` : database connection and client.
- `src/lib/` : auth helpers, business models, utilities.

## Conventions
- Keep forms in `src/app/components/*` with re-usable small blocks.
- Use Zod for validation and type-safe route handlers.
- Use `@`-prefixed folders in dashboard for feature-like routes.
- Use server components only where needed; keep pure client logic in individual components.

## Copilot-specific behavior
- Prefer actionable changes: `add`, `fix`, `refactor`, `extract`.
- Include which files to edit and why.
- For UI work, prioritize existing `shadcn` components and Radix patterns used in `src/components/ui/`.
- For DB and API changes, keep in sync with `src/db/schema.ts`, migrations, and `src/app/api/bovinos/**`.

## Issue triage hints
- If incident is 500 on `GET /api/bovinos`, inspect `src/app/api/bovinos/route.ts` and `src/db` call chain.
- If form breakage in dashboard, check `src/app/components/*` and state handling in parent pages.

## “Link, don’t embed”
- Prefer linking to existing docs and tests in the repository when adding new instructions, rather than duplicating long sequences. 
