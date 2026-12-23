# Architecture

> Fill this in for your project. Agents read it before large changes, so keep it current and short.
> The installed stack is listed in `AGENTS.md` (generated). Here, describe what isn't obvious from the code.

## Purpose

What the app does and for whom, in two or three sentences.

## Main parts

- **Pages / areas**: e.g. marketing pages, dashboard, admin.
- **Data**: main entities and where they live.
- **Integrations**: external APIs, payments, email, analytics.

## Rendering

Rendering mode per area (SSR, prerendered, client-only) and why. Route rules live in `nuxt.config.ts` → `routeRules`.

## Conventions specific to this project

Anything an agent or new developer would otherwise get wrong.

## Deployment

Where and how it runs (Docker, Vercel, Cloudflare, …), environments, how migrations are applied.
