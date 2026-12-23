---
name: nuxt-testing
description: Writing and running tests with Vitest and @nuxt/test-utils (unit, Nuxt-runtime component tests, end-to-end). Use when adding tests or when a feature needs test coverage.
---

# Testing

The Vitest projects in `vitest.config.ts` decide the environment by folder:

| Folder | Environment | For |
| --- | --- | --- |
| `test/unit/` | plain Node | pure functions, server utils |
| `test/nuxt/` | Nuxt runtime (happy-dom) | components, composables, auto-imports: `mountSuspended`, `mockNuxtImport`, `registerEndpoint` |
| `test/e2e/` | Node + built app | real HTTP/browser flows: `setup`, `$fetch`, `createPage` from `@nuxt/test-utils/e2e` |

A file runs in exactly one environment; never mix `@nuxt/test-utils/runtime` and `@nuxt/test-utils/e2e` in one file.

## What to test

- Logic you added or changed (happy path, one edge case, one failure case).
- Bugs: write the failing test first, then fix.
- Not: framework behaviour, trivial getters, styling.

## Rules

- Run only the tests for what you changed, once, with the test command from AGENTS.md plus the file path, **if AGENTS.md allows it**. The full suite only with approval.
- Don't re-run passing tests. Don't add `.skip`/`.only` to get green; never weaken assertions to make a test pass.
- Tests are independent: no shared mutable state, no reliance on order, mock time and network.
- Prefer testing through public behaviour (rendered output, returned values) over implementation details.

Check helper signatures in the Nuxt testing docs (`/docs/4.x/getting-started/testing` via the `nuxt` MCP server) when unsure.
