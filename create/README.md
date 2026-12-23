# create-nuxt-ai-starter

Create a **Nuxt 4** project set up for AI-assisted development with **Claude Code, Codex, Cursor and GitHub Copilot**, in one command.

```bash
npm create nuxt-ai-starter@latest my-app
```

```bash
pnpm create nuxt-ai-starter my-app
```

It downloads the [Nuxt AI starter](https://github.com/razmatinyan/nuxt-ai-starter) template into `my-app`, runs `git init` and starts the setup wizard. The wizard installs the modules you pick and writes the agent rules, skills, MCP config and formatting, so people and AI agents produce the same code.

## What the wizard asks

1. **Package manager**: pnpm or npm
2. **Preset**: Minimal · SaaS app · Content site · Custom
3. **Modules**:
   - UI: Nuxt UI, shadcn-vue, UI SDK, Tailwind only or none
   - Auth: nuxt-auth-utils, Better Auth or Supabase
   - Database: PostgreSQL, SQLite or Supabase, with NuxtHub, Drizzle or Prisma; Redis
   - Extras: testing, Zod, Image, Icon, Fonts, VueUse, SEO, Content, i18n, Security, A11y, Sentry, Scripts, AI SDK, GSAP, Lenis, Pinia and more
   - Docker: compose for local PostgreSQL/Redis, production Dockerfile
4. **AI agent rules**: which tools the team uses, comment style, when agents may run typecheck and build, AI co-author line on commits

## What you get

- **`AGENTS.md`**, one instruction file for every agent, generated from your answers. `CLAUDE.md` imports it.
- **Skills and subagents** for Nuxt work: features, data fetching, server routes, database, auth, testing, UI, animation, upgrades.
- **The official Nuxt MCP server** configured for Claude Code, Codex, Cursor and Copilot.
- **One formatter**: ESLint with tabs, single quotes and no semicolons. It runs on save, after every agent edit, before every commit and in CI.
- **Sensible defaults for agents**: no typecheck or build after small changes without approval, stay in scope, never read `.env`.
- **CI**, team docs and an eval kit for comparing AI models on your own tasks.

## Options

Skip the questions by passing wizard options after `--` (npm) or directly (pnpm):

```bash
npm create nuxt-ai-starter@latest my-app -- --preset saas --pm pnpm --yes
```

| Option | Does |
| --- | --- |
| `--preset <name>` | `minimal`, `saas`, `content` or `custom` |
| `--pm <name>` | `pnpm` or `npm` |
| `--yes`, `-y` | accept the defaults without asking |
| `--no-install` | write the files only |
| `--template`, `-t <source>` | another template source, e.g. `gh:razmatinyan/nuxt-ai-starter#my-branch` |
| `--force`, `-f` | use a folder that isn't empty |
| `--no-git` | skip `git init` |

Change the agent rules later from the project folder with `npm run ai:config` or `pnpm ai:config`.

## Requirements

Node.js 24 or newer. Git is optional (needed for the pre-commit hook).

## Links

- Template and docs: https://github.com/razmatinyan/nuxt-ai-starter
- Issues: https://github.com/razmatinyan/nuxt-ai-starter/issues
