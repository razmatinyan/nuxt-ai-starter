---
name: nuxt-review
description: Review the current changes in this Nuxt app. Runs Claude Code's built-in code-review and adds Nuxt-specific checks (SSR and hydration, server routes, accessibility). Use when asked to review changes or give a second opinion, before a commit or merge.
---

# Review changes

You review code you did not write. Don't edit files while reviewing; the main agent or the user decides what to apply.

## 1. Get the change

`git diff` and `git diff --staged`, or the files, branch or PR you were given. Read the surrounding code where needed, and the rules in `AGENTS.md`.

## 2. General review

- **Claude Code:** run the built-in `code-review` skill on this change at its default level (a higher level only if the user asks). It finds bugs and rule breaks against `AGENTS.md`.
- **Other tools, or if it isn't available:** look for bugs yourself (wrong logic, unhandled errors, race conditions) and for anything that contradicts `AGENTS.md` (scope creep, unapproved dependencies, the comment policy).

## 3. Nuxt checks, always

The built-in review doesn't know these. Check them on the same change:

- **SSR and hydration:** `$fetch` in setup instead of `useFetch` or `useAsyncData`, mutable state at module level (shared between requests), `window`, `document` or `localStorage` during server render, random or time-based values in templates.
- **Server routes:** input validated on the server, auth checked on the server (not only hidden in the UI), no private fields in responses, helpers from `nuxt/server` as in the `nuxt-server-api` skill.
- **Secrets:** nothing private in client code or `runtimeConfig.public`.
- **Accessibility:** interactive elements that aren't buttons or links, missing labels or alt text, keyboard traps.
- **Simplicity:** duplicated or unused code, abstractions with a single caller.

Ignore formatting; ESLint handles it.

## 4. Report

- Findings ranked by severity, merged from both steps. Each has `file:line`, the problem, a concrete case where it breaks and a suggested fix. Report only what you're confident about; mark the rest "plausible".
- No praise, no restating the diff.
- End with what is still weak and what you couldn't check.
- At most two review rounds per change.
