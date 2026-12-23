# Nuxt AI starter

[![Starter smoke test](https://github.com/razmatinyan/nuxt-ai-starter/actions/workflows/starter.yml/badge.svg)](https://github.com/razmatinyan/nuxt-ai-starter/actions/workflows/starter.yml)

A Nuxt 4 starter set up for AI-assisted development with **Claude Code, Codex, Cursor and GitHub Copilot**. One setup wizard installs the modules you pick and writes the agent rules, skills, MCP config and formatting so people and agents produce the same code.

## Quick start

```bash
# 1. Create a project from this template (Nuxt's own project creator)
npm create nuxt@latest my-app -- -t gh:razmatinyan/nuxt-ai-starter --no-install
cd my-app

# 2. Run the setup wizard (no dependencies needed, it installs them)
node ai/setup/index.mjs
```

Other ways to get the files (all give you a fresh copy without this repo's git history):

- **GitHub:** "Use this template" on the repo page creates your own repo from it, then clone that.
- **pnpm:** `pnpm create nuxt my-app -t gh:razmatinyan/nuxt-ai-starter --no-install`
- **giget:** `npx giget@latest gh:razmatinyan/nuxt-ai-starter my-app`, the UnJS download tool that `create nuxt` uses under the hood.

The wizard asks:

1. **Package manager**: pnpm or npm
2. **Preset**: Minimal · SaaS app · Content site · Custom
3. **Modules** (if you customise):
   - UI: Nuxt UI · shadcn-vue · UI SDK (beta) · Tailwind only · none
   - Auth: nuxt-auth-utils · Better Auth · Supabase · none
   - Database: PostgreSQL · SQLite · Supabase · none, then NuxtHub (Drizzle) · Drizzle · Prisma
   - Redis (KV + cache)
   - Extras: testing, Zod, Image, Icon, Fonts, color mode, VueUse, Hints, SEO, Content, i18n, Security, A11y, Sentry, Scripts, AI SDK, nuxt-ai-ready, GSAP, Lenis, Pinia
   - Docker: compose for local Postgres/Redis, production Dockerfile
4. **AI agent rules**: which tools, comment style, when to run typecheck/build, targeted tests, AI co-author line, decision notes, Playwright MCP

Non-interactive: `node ai/setup/index.mjs --yes --preset saas --pm pnpm` (presets: `minimal`, `saas`, `content`, `custom`).

## What you get

- **`AGENTS.md`**: one instruction file for every agent, generated from your answers. `CLAUDE.md` imports it.
- **Skills** (`ai/plugin/skills/`): feature workflow, data fetching, server API (`nuxt/server`), components, testing, database, auth, Nuxt UI, AI SDK, GSAP/Lenis motion, upgrades, plus `/verify`, `/commit` and `/model-eval`. Copied for Claude Code (`.claude/skills/`) and Codex (`.agents/skills/`).
- **Subagents** for Claude Code: `nuxt-docs-researcher`, `code-reviewer`.
- **Nuxt MCP server** (`https://nuxt.com/mcp`) configured for Claude Code, Codex, Cursor and Copilot.
- **One formatter**: ESLint stylistic (tabs shown 3 wide, single quotes, no semicolons). Runs on save in the editor, after every agent edit (hooks), before every commit and in CI. See [docs/ai-workflow.md](docs/ai-workflow.md#formatting-the-same-bytes-whoever-saves).
- **Sensible agent defaults**: no typecheck/build after small changes without approval, stay in scope, plan before big changes, ask before new dependencies, never read `.env`.
- **Docs**: `docs/architecture.md`, `docs/decisions/`, `docs/ai-workflow.md` (team guide), `docs/ai-evals/` (compare models on your own tasks).
- **CI**: lint, typecheck, test, build on every push and PR.

## Day to day

| Task | pnpm | npm |
| --- | --- | --- |
| Dev server | `pnpm dev` | `npm run dev` |
| Local Postgres/Redis | `pnpm services:up` | `npm run services:up` |
| Lint / fix | `pnpm lint` / `pnpm lint:fix` | `npm run lint` / `npm run lint:fix` |
| Typecheck | `pnpm typecheck` | `npm run typecheck` |
| Tests | `pnpm test` | `npm run test` |
| Change agent rules | `pnpm ai:config` | `npm run ai:config` |

## Existing Nuxt project?

Install the Claude Code plugin from this repo instead of using the template: see [ai/plugin/README.md](ai/plugin/README.md).

## Layout

```
AGENTS.md, CLAUDE.md        agent instructions (generated)
ai.config.json              your setup answers
ai/setup/                   the wizard (zero dependencies)
ai/plugin/                  Claude Code plugin: skills, subagents, format hook (source of truth)
.claude/ .agents/ .codex/   generated per-tool config
app/ server/ shared/        the Nuxt app
docs/                       architecture, decisions, AI workflow, evals
```
