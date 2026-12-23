---
name: nuxt-feature
description: Workflow for building a new feature in this Nuxt app end to end (pages, components, composables, server routes, tests). Use when asked to add or build a feature, page or flow, not for one-line fixes.
---

# Build a Nuxt feature

## 1. Pin down "done"

Before writing code, make sure you know how the result will be judged:

- Acceptance criteria, a failing test, a screenshot/design, or an example input → output.
- If none was given and the feature is more than a small change, ask for one (one question, with a proposed answer).
- If a design or screenshot exists, look at it directly instead of working from a description.

## 2. Look before you build

- Read `docs/architecture.md` and related files in `docs/decisions/`.
- Find existing pieces to reuse: `app/components/`, `app/composables/`, `server/utils/`, `shared/`.
- Check the installed modules in AGENTS.md ("Stack notes"); prefer them over new code or new packages.
- Unsure about a Nuxt or module API? Ask the `nuxt` MCP server (or the `nuxt-docs-researcher` subagent) before writing it.

## 3. Plan (when it's not small)

If the feature touches more than ~3 files, adds a dependency, or changes the data model: post a short plan (files, data flow, open questions) and wait for approval.

## 4. Build, outside in

1. **Types** shared by app and server in `shared/types/`.
2. **Server**: route in `server/api/` (see the `nuxt-server-api` skill). Validate input, check auth on the server.
3. **Data**: fetch it in the page/component (see the `nuxt-data-fetching` skill).
4. **UI**: components in `app/components/` (see `nuxt-components`). Pages stay thin.
5. **Tests** for the logic you added, if the project has a test setup.

Keep the change focused: no drive-by refactors. Note other things worth doing for the report.

## 5. Verify, as AGENTS.md says

Follow the verification rules in AGENTS.md exactly. They decide whether you run typecheck/build now or ask first.

## 6. Report

- What changed (files, behaviour).
- What you verified, and what you could not check.
- Open questions, and other work you noticed but left alone.
