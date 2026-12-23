---
name: nuxt-components
description: Conventions for Vue components, pages, layouts and composables in this Nuxt app (naming, props, emits, accessibility, auto-imports). Use when creating or changing files in app/components, app/pages, app/layouts or app/composables.
---

# Components, pages and composables

## Where things go

- `app/components/` auto-imports by path: `app/components/product/Card.vue` → `<ProductCard>`. Name files in PascalCase.
- `app/pages/` is the router. Pages stay thin: fetch data, compose components, set meta (`useSeoMeta`).
- `app/layouts/` for shared page chrome; `app/composables/` for reusable stateful logic (`useSomething`); `app/utils/` for pure functions.
- Client-only components: `Name.client.vue` or `<ClientOnly>`. Server-only rendering: `Name.server.vue` (islands).

## Writing components

- `<script setup lang="ts">`, then `<template>`, then `<style>` if needed.
- Typed props and emits with type-only declarations:

```vue
<script setup lang="ts">
const props = defineProps<{ title: string, count?: number }>()
const emit = defineEmits<{ select: [id: string] }>()
const model = defineModel<string>()
</script>
```

- Destructured props keep reactivity in Vue 3.5 (`const { title } = defineProps<...>()`); use defaults there instead of `withDefaults`.
- Derive with `computed`; don't copy props into refs.
- No direct DOM access unless necessary; use template refs (`useTemplateRef`).
- Use the project's UI library components first (see "Stack notes" in AGENTS.md).
- Use `<NuxtLink>` for internal links (and `<NuxtImg>` when Nuxt Image is installed).

## Accessibility (always)

- Semantic elements first (`button`, `nav`, `main`, `label`); a clickable `div` is a bug.
- Every input has a label; every image has `alt` (empty `alt=""` if decorative).
- Keyboard works: focus is visible, dialogs trap and return focus, no keyboard traps.
- Colour is never the only signal; text contrast meets WCAG AA.

## Composables

- Name `useX`, return refs/computeds (not raw values), clean up side effects (`onScopeDispose`).
- Shared state across components: `useState('key', () => initial)`; it's SSR-safe. Never use module-level `ref()` for request data (it leaks between users on the server).

Look up component APIs of installed UI libraries in their docs (or the `nuxt` MCP server for Nuxt UI) instead of guessing props.
