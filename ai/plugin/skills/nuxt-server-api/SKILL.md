---
name: nuxt-server-api
description: Conventions for Nuxt server code (API routes, server middleware, server utils) using nuxt/server so it runs on Nuxt 4 and 5. Use when creating or changing anything in server/.
---

# Server routes and API

## Files

- `server/api/<name>.<method>.ts` → `/api/<name>` for that method (`users.get.ts`, `users.post.ts`, `users/[id].patch.ts`).
- `server/routes/` for non-`/api` routes (feeds, webhooks), `server/middleware/` for code that runs on every request (keep it tiny), `server/utils/` for auto-imported helpers, `server/plugins/` for startup code.
- Types shared with the app go in `shared/types/`.

## Use `nuxt/server`

Import handlers and helpers explicitly from `nuxt/server` (Nuxt 4.6+). It keeps code working when Nuxt 5 switches to Nitro v3 / h3 v2.

```ts
// server/api/todos.post.ts
import { defineHandler, readValidatedBody, setResponseStatus } from 'nuxt/server'
import { z } from 'zod'

const body = z.object({ title: z.string().min(1).max(200) })

export default defineHandler(async (event) => {
	const { title } = await readValidatedBody(event, body)
	setResponseStatus(event, 201)
	return { id: crypto.randomUUID(), title }
})
```

Differences from the old h3 v1 helpers that agents often get wrong:

| Old (h3 v1) | `nuxt/server` |
| --- | --- |
| `createError({ statusCode, statusMessage })` | `createError({ status, statusText })` |
| `useRuntimeConfig(event)` | `useRuntimeConfig()` |
| `getRouterParam` returns decoded values | pass `{ decode: true }` to decode |
| `sendRedirect(...)` sends the response | `return sendRedirect(event, '/login')` |
| global `$fetch` to call our own routes | `serverFetch(event, path)` |
| `readMultipartFormData(event)` | `await event.req.formData()` |
| `event.node`, `event.path` | `event.req`, `event.url.pathname` |

Server storage, caching (`cachedFunction`, `defineCachedEventHandler`), tasks and WebSockets are Nitro features: they're auto-imported and fine to use, but they only run on Nitro.

## Rules

- **Validate every input** (body, query, params) with a schema; never trust the client.
- **Check auth on the server** in every protected route (or a shared util). Client-side middleware only improves UX.
- Return plain serialisable data; never return secrets, password hashes or internal errors.
- Throw `createError({ status, statusText })` for expected failures; let unexpected ones bubble.
- Secrets come from `useRuntimeConfig()` (set via `NUXT_*` env vars), never from hard-coded values.
- Keep handlers thin: put logic in `server/utils/` so it can be tested.

Check exact helper signatures with the `nuxt` MCP server (`/docs/4.x/api/server/...`) when unsure.
