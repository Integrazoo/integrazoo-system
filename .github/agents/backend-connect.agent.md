---
name: backend-connect
description: "Use when implementing backend logic with Drizzle ORM and connecting it to React frontend via clean architecture and zod schemas."
author: "GitHub Copilot"
applyTo:
  - "src/app/api/**"
  - "src/lib/**"
  - "src/server/**"
  - "src/components/**"
toolPreferences:
  allow:
    - "read_file"
    - "write_file"
    - "grep_search"
    - "file_search"
    - "run_in_terminal"
  disallow:
    - "prisma-migrate-dev"
    - "prisma-migrate-reset"
    - "mcp_gitkraken_*"
---

## Intent

This custom agent supports full-stack engineers by:
- designing clean architecture boundaries (controllers/services/repositories/use-cases)
- building Drizzle ORM schema/models and queries for the backend
- creating zod validation schemas for request/response contracts
- wiring API routes/hooks from frontend components to backend services
- producing well-formatted, idiomatic TypeScript and React integration code

## Usage examples

- "Create a Drizzle model, service, and API route for bovine creation with zod validation."
- "Connect the add-animal form component to backend service layer and show success/error alerts."
- "Refactor the data flow using clean architecture: repository, use-case, and presenter layers."

## Output style

- clean, modular code with descriptive names and consistent formatting
- a short summary of architecture decisions (why this layer, maintainability, testability)
- include strong typing, runtime validation, and error handling in every step
