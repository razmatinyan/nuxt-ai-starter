# 0001. AI-assisted development setup

Date: 2026-12-23 · Status: accepted

## Context

Several people and several AI tools (Claude Code, Codex, Cursor, Copilot) work on the same code. Without shared rules, every tool formats differently, runs expensive checks after every edit, and follows a different set of instructions.

## Decision

- `AGENTS.md` is the single instruction file; `CLAUDE.md` imports it. Both are generated from `ai.config.json`.
- Skills come from the starter and are copied to each tool's folder (`.claude/skills/`, `.agents/skills/`).
- ESLint (via `@nuxt/eslint` stylistic rules) is the only formatter. Editors, agent hooks, the pre-commit hook and CI all run it.
- Agents don't run typecheck/build after small changes; they ask first (configurable). CI runs everything.
- Nuxt docs come from the official Nuxt MCP server, not copied docs.

## Consequences

- Change agent rules with `ai:config`, not by editing generated files.
- Adding a formatter or changing style rules affects everyone's diffs; do it through a new decision.
