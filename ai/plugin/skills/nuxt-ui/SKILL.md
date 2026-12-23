---
name: nuxt-ui
description: Building UI with Nuxt UI (U* components, theming, forms, overlays). Use when creating or changing UI in a project that has @nuxt/ui installed.
---

# Nuxt UI

- The app is wrapped in `<UApp>` (in `app/app.vue`); toasts, tooltips and overlays depend on it.
- Use Nuxt UI components before writing your own: layout (`UContainer`, `UPage*`, `UDashboard*`), forms (`UForm`, `UFormField`, `UInput`, `USelect`…), feedback (`UAlert`, `useToast()`), overlays (`UModal`, `USlideover`, `UPopover`, `useOverlay()`), data (`UTable`), navigation (`UNavigationMenu`, `UBreadcrumb`).
- **Look up props, slots and examples** in the Nuxt UI docs (`https://ui.nuxt.com/llms.txt`, any page + `.md`) or the `nuxt` MCP server before using a component. The API changes between majors; don't rely on memory.
- Theme: colours and component defaults in `app.config.ts` (`ui: { colors: { primary: '…' } }`); Tailwind CSS v4 tokens in `app/assets/css/main.css`. Don't hard-code colours that should follow the theme; use semantic ones (`text-muted`, `bg-elevated`, `primary`).
- Customise a single instance with the `ui` prop / `class`; customise all instances in `app.config.ts`.
- Forms: `UForm` with a Standard Schema (e.g. Zod) via `:schema` and `:state`; handle `@submit`, show field errors through `UFormField`.
- Icons: `i-<collection>-<name>` (e.g. `i-lucide-check`) through the built-in Nuxt Icon.
- Dark mode is built in (color mode); test both themes.
