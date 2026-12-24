# Working with AI agents in this repo

A guide for the people on the team. The agents' own instructions are in `AGENTS.md`.

## What's set up

| File / folder | For | Notes |
| --- | --- | --- |
| `AGENTS.md` | Every agent (Codex, Cursor, Copilot, Claude via import) | Generated from `ai.config.json`. Keep it short |
| `CLAUDE.md` | Claude Code | Imports `AGENTS.md`, adds Claude-only notes |
| `ai.config.json` | Your answers from the setup wizard | Change with `ai:config` |
| `.claude/skills/`, `.agents/skills/` | Skills for Claude Code and Codex | The starter's skills are refreshed by `ai:config`; skills you add are kept |
| `.claude/agents/` | Claude subagents (docs researcher, code reviewer) | |
| `.agents/hooks/format-file.mjs` | Formats files after Claude Code or Codex edits them | |
| `.claude/settings.json` | Team permissions, format hook, commit attribution | Personal overrides: `.claude/settings.local.json` (git-ignored) |
| `.codex/config.toml`, `.codex/hooks.json` | Codex MCP server and format hook | Loaded after you trust the project |
| `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json` | Nuxt MCP server for Claude, Cursor, Copilot | |
| `.vscode/settings.json`, `.zed/settings.json` | ESLint fix on save in VS Code (and Cursor, Windsurf) or Zed | Only for the editors picked in `ai:config` |
| `docs/ai-evals/` | Small eval set to compare models and instruction changes | See its README |

## Formatting: the same bytes whoever saves

There is **one formatter: ESLint** with stylistic rules (tabs shown 3 wide, single quotes, no semicolons), configured in `nuxt.config.ts` under `eslint.config`.

| Who saves | What formats |
| --- | --- |
| You in VS Code / Cursor / Windsurf | ESLint fix on save (`.vscode/settings.json`); the editor's own formatter and Prettier are off |
| You in Zed | ESLint fix-all on save (`.zed/settings.json`); Zed's formatters and Prettier are off. Zed offers to install its Vue extension when you open a `.vue` file |
| Claude Code | PostToolUse hook → `.agents/hooks/format-file.mjs` |
| Codex | PostToolUse hook (`.codex/hooks.json`) → same script |
| Anything else | `pre-commit` hook → lint-staged → `eslint --fix` |
| Everyone | CI runs `lint` |

`.editorconfig` and `.gitattributes` (`eol=lf`) keep indentation and line endings identical on Windows, macOS and Linux.

**JetBrains (WebStorm/IntelliJ):** Settings → Languages & Frameworks → JavaScript → Code Quality Tools → ESLint → "Automatic ESLint configuration" + "Run eslint --fix on save". Turn off "Reformat code" on save and Prettier.

**Don't** add Prettier, change the stylistic rules, or reformat files you didn't otherwise change.

## Changing agent preferences

```bash
pnpm ai:config        # or: npm run ai:config
```

Re-asks the AI agent step only (tools, what agents may do without asking, co-author line, decision notes, Playwright MCP, comment style, editors) and regenerates `AGENTS.md`, `CLAUDE.md`, settings, MCP configs, editor settings and the starter's skills. It never touches app code. It runs the latest `create-nuxt-ai-starter` from npm, so the project doesn't carry the wizard around. Commit the result so the whole team gets it.

To add modules or features the starter offers (GSAP, Redis, Docker, …) later: `pnpm ai:update` / `npm run ai:update`.

To add your own skill: create `.claude/skills/<name>/SKILL.md` with frontmatter `name` and a "Use when…" `description`, and copy the folder to `.agents/skills/` for Codex. `ai:config` leaves your own skills alone.

## The default rules, and why

- **No typecheck/build after small changes; ask first.** Newer models check their own work a lot by default. That's slow and costly on small edits, so checks are capped in `AGENTS.md` and CI is the safety net. `ai:config` can switch to "after each finished feature".
- **Stay in scope.** Agents list other work they notice instead of doing it.
- **Plan before big changes**, ask before new dependencies.
- **Independent thinking.** Agents tend to back down when another agent objects, even wrongly. They weigh reviewer findings on the merits.
- **Never touch secrets**; `.env*` reads are denied in Claude's settings.

## Prompting tips that work

- **Give the goal and how it will be judged**, not every step: acceptance criteria, a failing test, a number to beat.
- **Attach the design or a screenshot** instead of describing it.
- **Say how much checking you want** if it differs from the default ("just make the change", "test this thoroughly").
- **Expect a follow-up round.** The best results usually come from one rough pass, then a targeted second request.
- **When requirements change mid-task**, say what stays the same ("everything not mentioned stays as it was").
- **Ask for a plan first** on anything big; ask for a time estimate if it matters.
- For a second opinion in Claude Code, ask for a review by the `code-reviewer` subagent (fresh context, read-only, at most two rounds). It uses Claude Code's built-in `/code-review` when it can and adds Nuxt checks (SSR and hydration, server routes, accessibility).

## Maintenance

- **Keep `AGENTS.md` short.** Every line costs context in every session. Move details into skills.
- **Audit the instructions now and then.** In Claude Code: `/doctor prompt-audit` finds outdated or conflicting rules in CLAUDE.md, AGENTS.md, skills and subagents. Remove rules written for older models.
- **When a new model ships**, run the evals (`docs/ai-evals/`) at a couple of effort levels before switching the team default. Start at medium effort; effort levels don't carry over between models.
- **Codex:** after cloning, trust the project in Codex and approve the format hook with `/hooks`.
- **Claude Code plugin:** for existing Nuxt projects without this starter, see https://github.com/razmatinyan/nuxt-ai-starter/tree/main/ai/plugin.
