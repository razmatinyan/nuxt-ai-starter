---
name: nuxt-database
description: Changing the database schema, writing queries and handling migrations (NuxtHub, Drizzle, Prisma or Supabase). Use when working with tables, queries, migrations or seed data.
---

# Database work

Check "Stack notes" in AGENTS.md for the database and toolkit this project uses (NuxtHub/Drizzle, Drizzle, Prisma or Supabase) and the exact commands.

## Schema changes

1. Change the schema file (`server/db/schema.ts` for Drizzle/NuxtHub, `prisma/schema.prisma` for Prisma).
2. Generate the migration with the project's `db:generate` script. **Never write or edit migration files by hand**, and never edit a migration that has already been applied.
3. Show the generated SQL in your report. Call out anything destructive (dropped columns/tables, type changes, `NOT NULL` without default).
4. Applying migrations to anything other than the local dev database (PGlite/SQLite in `.data/`, or the Docker Postgres) needs explicit approval.

## Queries

- Database access lives on the server only (`server/`), never in `app/`.
- NuxtHub: `import { db, schema } from 'hub:db'`. Plain Drizzle: `useDb()` from `server/utils/db.ts`.
- Use the ORM's query builder with parameters; no string-built SQL. If raw SQL is unavoidable, use the ORM's parameterised `sql` template.
- Select only the columns you need; paginate lists; add indexes for columns you filter or join on (in the schema).
- Multi-step writes that must succeed together go in a transaction.
- Return plain objects from API routes; never return password hashes or internal fields.

## Local services

- With Docker set up: start Postgres/Redis with the `services:up` script; connection URLs are in `.env.example`.
- NuxtHub without `DATABASE_URL` uses an embedded database in `.data/` (no Docker needed).

Check exact APIs (NuxtHub: https://hub.nuxt.com/docs, Drizzle: https://orm.drizzle.team/llms.txt) rather than guessing.
