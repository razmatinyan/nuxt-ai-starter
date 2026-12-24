# Nuxt AI starter

[![npm](https://img.shields.io/npm/v/create-nuxt-ai-starter?color=00dc82&label=npm)](https://www.npmjs.com/package/create-nuxt-ai-starter)
[![Starter smoke test](https://github.com/razmatinyan/nuxt-ai-starter/actions/workflows/starter.yml/badge.svg)](https://github.com/razmatinyan/nuxt-ai-starter/actions/workflows/starter.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**One command sets up a Nuxt 4 project with the right modules and ready-made rules for your AI coding agents.**

Stop remembering which modules to install and which rules to write for the agent on every new project. A setup wizard asks what you need, installs the modules and writes one `AGENTS.md`, skills, MCP config and a shared formatter for Claude Code, Codex, Cursor and GitHub Copilot, so the agents work the way your team agreed. The defaults already cover rules that are easy to forget: no AI co-author line on commits, no typecheck or build after small edits without asking, and never reading `.env`.

```bash
npm create nuxt-ai-starter@latest my-app
```

![The setup wizard: pick a starting point, features and AI tools, then the project is installed](ai/demo/demo.gif)

## Quick start

```bash
npm create nuxt-ai-starter@latest my-app
# or
pnpm create nuxt-ai-starter my-app
```

This starts the setup wizard and writes only your project's files into `my-app` (the wizard itself runs from a temporary copy and isn't left behind). It runs `git init` and installs everything you pick. Skip the questions with wizard options: `npm create nuxt-ai-starter@latest my-app -- --preset saas --pm pnpm --yes`.

The wizard has three steps. Use ↑↓ to move, space to toggle, enter to confirm:

1. **Project**: package manager, starting point (SaaS app · Content site · Minimal · Custom), UI, authentication, database
2. **Features**: one grouped list, pre-selected from the starting point
   - Essentials: testing, Zod, Image, Icon, Fonts, color mode, VueUse, Hints
   - SEO & content: Nuxt SEO, Content, i18n
   - Security & quality: Nuxt Security, A11y, Sentry
   - Scripts & analytics, AI features (AI SDK, nuxt-ai-ready), Animation & scroll (GSAP, Lenis), State (Pinia)
   - Infrastructure: Redis, docker compose, production Dockerfile
3. **AI agents**: AI tools the team uses, what agents may do without asking, co-author line, decision notes, Playwright MCP, and comment style ("None" also keeps comments out of the generated files)

Later, in the project: `npm run ai:config` changes the agent rules, `npm run ai:update` adds features. Both run the latest create package from npm.

### Other ways to get the files

Each gives you a fresh copy without this repo's git history. Then run `npm run setup`, or just start the app (`npm run dev` / `pnpm dev`): the first run starts the wizard. After setup, the wizard removes its own files (`ai/`, `create/` and the template's workflows) from the copy.

- **GitHub:** "Use this template" on the repo page creates your own repo from it; clone that.
- **Nuxt's creator:** `npm create nuxt@latest my-app -- -t gh:razmatinyan/nuxt-ai-starter --no-install`
- **giget:** `npx giget@latest gh:razmatinyan/nuxt-ai-starter my-app`, the UnJS download tool that `create nuxt` and this starter's create command use under the hood.

## What you get

- **`AGENTS.md`**: one instruction file for every agent, generated from your answers. `CLAUDE.md` imports it.
- **Skills**: feature workflow, data fetching, server API (`nuxt/server`), components, testing, database, auth, Nuxt UI, AI SDK, GSAP/Lenis motion, upgrades, plus `/verify`, `/commit` and `/model-eval`. Copied for Claude Code (`.claude/skills/`) and Codex (`.agents/skills/`).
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

## A created project

```
AGENTS.md, CLAUDE.md        agent instructions (generated)
ai.config.json              your setup answers (used by ai:config / ai:update)
.claude/ .agents/ .codex/   per-tool config, skills, subagents, format hook
app/ server/ shared/        the Nuxt app
docs/                       architecture, decisions, AI workflow, evals
```

## Working on the starter itself

```
ai/setup/              the wizard (zero dependencies); catalog.mjs lists every option
ai/plugin/             Claude Code plugin: skills and subagents (source for every project)
ai/plugin-format-hook/ Claude Code plugin: the format-on-edit hook (the wizard copies its script into projects)
create/                the create-nuxt-ai-starter npm package (downloads the template, runs the wizard)
```

- Try a change without publishing: `node ai/setup/index.mjs --target ../test-app`, or `node create/index.mjs ../test-app --template .` (after `npm install --prefix create`).
- `.github/workflows/starter.yml` runs the wizard with several module combinations, in place and through the create command, on every push.
- `.github/workflows/release-create.yml` publishes `create/` to npm through trusted publishing (no token, no 2FA prompt). To release:
  1. Bump `version` in `create/package.json` and commit.
  2. `git tag create-v<version> && git push origin create-v<version>`
- `node ai/demo/social-preview.mjs` renders `ai/demo/social-preview.png`, the repo's social preview (upload it in Settings → General → Social preview).
- `ai/demo/demo.tape` records the GIF above. After a change to the wizard's questions, run the "Record README demo" workflow from the Actions tab; it commits the new GIF.
- Bump `version` in `ai/plugin/.claude-plugin/plugin.json` when the plugin's skills or agents change, so installed copies update.
- None of this ends up in projects. The wizard refuses to run in place inside this repository, so it can't delete its own tooling.

## Questions and ideas

Ask questions or suggest what the starter should support next in [Discussions](https://github.com/razmatinyan/nuxt-ai-starter/discussions). Bugs go to [Issues](https://github.com/razmatinyan/nuxt-ai-starter/issues).

## License

[MIT](LICENSE). The plugins and the create command collect no data: see [PRIVACY.md](PRIVACY.md). Projects you create with the starter are yours: the wizard doesn't copy this license into them, and you don't need to credit the starter.
