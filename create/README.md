# create-nuxt-ai-starter

Create a **Nuxt 4** project set up for AI-assisted development with **Claude Code, Codex, Cursor and GitHub Copilot**, in one command.

```bash
npm create nuxt-ai-starter@latest my-app
```

```bash
pnpm create nuxt-ai-starter my-app
```

It runs the setup wizard of the [Nuxt AI starter](https://github.com/razmatinyan/nuxt-ai-starter) and writes only your project's files into `my-app`. The wizard installs the modules you pick and writes the agent rules, skills, MCP config and formatting, so you don't have to remember any of it on every new project. The defaults cover rules that are easy to forget, such as no AI co-author line on commits and no typecheck or build after small edits without asking. It runs `git init` too.

## What the wizard asks

Three steps. Use ↑↓ to move, space to toggle, enter to confirm.

1. **Project**: package manager, starting point (SaaS app · Content site · Minimal · Custom), UI (Nuxt UI, shadcn-vue, UI SDK, Tailwind or none), authentication (nuxt-auth-utils, Better Auth, Supabase), database (PostgreSQL or SQLite with NuxtHub, Drizzle or Prisma, or Supabase)
2. **Features**: one grouped list, pre-selected from the starting point: testing, Zod, Image, Icon, Fonts, VueUse, SEO, Content, i18n, Security, A11y, Sentry, Scripts, AI SDK, GSAP, Lenis, Pinia, Redis, docker compose, Dockerfile
3. **AI agents**: AI tools the team uses, what agents may do without asking (typecheck and build, tests), AI co-author line, decision notes, Playwright MCP, comment style

## In an existing project

```bash
npx create-nuxt-ai-starter@latest --config   # change the AI agent rules
npx create-nuxt-ai-starter@latest --update   # add modules or features
```

Projects get `ai:config` and `ai:update` scripts that run these.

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
| `--editors <list>` | editor settings to write: `vscode` (also Cursor, Windsurf), `zed`, `jetbrains`, comma-separated. Default: the editor whose terminal you run it in, otherwise the installed ones |
| `--yes`, `-y` | accept the defaults without asking |
| `--no-install` | write the files only |
| `--template`, `-t <source>` | another template source, e.g. `gh:razmatinyan/nuxt-ai-starter#my-branch` |
| `--force`, `-f` | use a folder that isn't empty |
| `--no-git` | skip `git init` |
| `--config` / `--update` | run in an existing project (see above) |

## Requirements

Node.js 24 or newer. Git is optional (needed for the pre-commit hook).

## Links

- Template and docs: https://github.com/razmatinyan/nuxt-ai-starter
- Issues: https://github.com/razmatinyan/nuxt-ai-starter/issues

## License

MIT
