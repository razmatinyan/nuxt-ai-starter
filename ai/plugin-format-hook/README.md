# nuxt-ai-format: format-on-edit hook for Claude Code

Agents write files directly, so your editor's format-on-save never runs for them. This plugin closes that gap: after Claude Code edits or writes a file, a hook runs the project's own ESLint with `--fix` on that file, so agent edits match the code you write yourself.

It is a separate plugin from `nuxt-ai-skills` (skills and subagents) because Anthropic's plugin directory only accepts command hooks from verified organizations. Install it from this repository's marketplace.

## Install

In Claude Code:

```
/plugin marketplace add razmatinyan/nuxt-ai-starter
/plugin install nuxt-ai-format@nuxt-ai-starter
```

## What it expects from the project

- `@nuxt/eslint` installed and `nuxt prepare` run once, so `.nuxt/eslint.config.mjs` exists. Without them the hook does nothing.
- Only files ESLint can lint (`.js`, `.ts`, `.vue`, `.css`, `.scss`, `.html` and variants) are touched. `node_modules`, `.nuxt`, `.output`, `.data`, `.nitro` and `dist` are skipped.
- The hook always exits 0: formatting never blocks an edit.

## Projects created with the starter

They don't need this plugin. The setup wizard copies the same script to `.agents/hooks/format-file.mjs` and registers it for Claude Code and Codex.
