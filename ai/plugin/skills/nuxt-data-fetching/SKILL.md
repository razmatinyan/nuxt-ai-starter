---
name: nuxt-data-fetching
description: How to fetch data in Nuxt 4 with useFetch, useAsyncData and $fetch without double fetching or hydration bugs. Use before writing or changing any data loading in pages, components or composables.
---

# Data fetching in Nuxt 4

## Pick the right tool

| Situation | Use |
| --- | --- |
| Load data for a page/component from our API or a URL | `useFetch('/api/...')` |
| Load data from something that isn't a single URL (SDK, several calls, computed source) | `useAsyncData(key, () => ...)` |
| React to a user action (submit, click, delete) | `$fetch` inside the event handler |
| Server code calling another route of this app | `serverFetch(event, path)` from `nuxt/server` |

**Never call `$fetch` directly in `<script setup>` to load initial data.** It runs on the server *and* again in the browser. `useFetch`/`useAsyncData` transfer the server result in the payload instead.

## Rules

- Use `status` (`'idle' | 'pending' | 'success' | 'error'`), not the old `pending` flag. Handle `error`.
- `data` starts as `undefined` (Nuxt 4) and is a shallow ref by default: replace objects, don't mutate them deeply (or pass `deep: true` on purpose).
- Reactive params refetch automatically: pass refs/computeds in `query`/`params`, or a getter as the URL. Don't hand-roll watchers.
- Give `useAsyncData` a stable, unique key when the same data is used in several places; the same key shares the data.
- Reduce payload size with `pick` or `transform` when you only need a few fields.
- Client-only or below-the-fold data: `lazy: true` and/or `server: false`, and render a loading state.
- Refresh with the returned `refresh()`/`execute()`, or `refreshNuxtData(key)` from elsewhere.
- Type the response through the API route's return type; don't cast with `as`.
- Wrap repeated fetch logic in a composable in `app/composables/` (e.g. `useProducts()`). For a project-wide custom fetcher (base URL, auth header), Nuxt 4.4+ supports custom `useFetch`/`useAsyncData` factories: check the docs via the `nuxt` MCP server.

## Example

```vue
<script setup lang="ts">
const page = ref(1)
const { data: products, status, error, refresh } = await useFetch('/api/products', {
	query: { page },
	pick: ['items', 'total'],
})

async function remove(id: string) {
	await $fetch(`/api/products/${id}`, { method: 'DELETE' })
	await refresh()
}
</script>
```

When behaviour is unclear (caching, `getCachedData`, `dedupe`, SSR streaming), look it up with the `nuxt` MCP server instead of guessing.
