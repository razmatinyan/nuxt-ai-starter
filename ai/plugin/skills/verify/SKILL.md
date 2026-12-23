---
name: verify
description: Run the full project check (lint, typecheck, tests, build) and fix what fails. Only when the user explicitly asks to verify, check or run typecheck/build.
disable-model-invocation: true
argument-hint: "[lint|typecheck|test|build]"
---

# Verify the project

The user asked for verification, so you have approval to run these. Use the commands from the table in AGENTS.md (they match the package manager).

If an argument was given (`lint`, `typecheck`, `test` or `build`), run only that step. Otherwise run, in order, stopping to fix before moving on:

1. Lint: `lint`. Fix real problems; formatting is auto-fixed by `lint:fix`.
2. Typecheck: `typecheck`.
3. Tests: `test` (only if the project has a test script).
4. Build: `build`.

Rules:

- Fix failures caused by the current work. For failures in unrelated code, report them and leave them alone.
- At most two fix-and-rerun rounds per step. If it still fails, stop and report what you tried.
- Don't skip, disable or weaken checks (no `@ts-ignore`, `eslint-disable`, `.skip`) to make them pass, unless the user agrees.

Report each step as passed or failed, with the important error lines, and what you changed.
