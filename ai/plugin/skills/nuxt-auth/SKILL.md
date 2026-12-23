---
name: nuxt-auth
description: Adding or changing authentication and authorisation (login, sessions, OAuth, protected pages and API routes). Use when working on auth, users, roles or protected routes.
---

# Authentication

Check "Stack notes" in AGENTS.md for which auth module this project uses, then read that module's docs (via the `nuxt` MCP server or the module page) before writing code.

## Rules for any auth setup

1. **Protect on the server.** Every protected API route checks the session itself (or calls a shared `server/utils/` guard). Route middleware in `app/middleware/` is only for redirects/UX.
2. **Authorise, don't just authenticate.** Check that *this* user may access *this* record (ownership/role), not only that someone is logged in.
3. **Never trust client data** for identity or roles; read them from the session on the server.
4. **Secrets** (session password, OAuth secrets, API keys) come from env vars via `runtimeConfig`, never from code, never in `runtimeConfig.public`.
5. **Passwords** are hashed with the module's helper (e.g. `hashPassword` in nuxt-auth-utils); never stored or logged in plain text.
6. **Session data** contains only what the UI needs (id, name, role). No secrets, no tokens you don't need on the client.
7. **Auth changes are risky:** propose a test/verification plan and ask before running it (per AGENTS.md).

## nuxt-auth-utils quick reference

- Server: `setUserSession(event, { user })`, `requireUserSession(event)`, `clearUserSession(event)`, `getUserSession(event)`.
- App: `const { loggedIn, user, fetch, clear } = useUserSession()`.
- OAuth: `defineOAuth<Provider>EventHandler({ onSuccess, onError })` in `server/routes/auth/<provider>.get.ts`.
- `NUXT_SESSION_PASSWORD` (≥ 32 chars) must be set in production.
