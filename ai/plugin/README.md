# nuxt-ai: Claude Code plugin

The skills, subagents and format-on-edit hook from the Nuxt AI starter, packaged for **existing Nuxt projects**. Projects created from the template don't need it: the wizard copies the same skills into `.claude/skills/` (installing both would list every skill twice).

## Install

In Claude Code:

```
/plugin marketplace add razmatinyan/nuxt-ai-starter
/plugin install nuxt-ai@nuxt-ai-starter
```

To have teammates prompted automatically, add to the project's `.claude/settings.json`:

```json
{
	"extraKnownMarketplaces": {
		"nuxt-ai-starter": {
			"source": { "source": "github", "repo": "razmatinyan/nuxt-ai-starter" }
		}
	},
	"enabledPlugins": {
		"nuxt-ai@nuxt-ai-starter": true
	}
}
```

Skills are namespaced: `/nuxt-ai:verify`, `/nuxt-ai:commit`, and so on.

## What it expects from the project

- **Format hook**: runs the project's own ESLint (`node_modules/eslint`) on each edited file, after `nuxt prepare` has generated `.nuxt/eslint.config.mjs`. Without `@nuxt/eslint` it does nothing.
- **Skills** refer to `AGENTS.md` for commands, stack notes and the verification policy. Add one to the project (copy the template's and trim it).
- **Nuxt MCP server**: `claude mcp add --transport http nuxt https://nuxt.com/mcp`.

## Updating

Bump `version` in `.claude-plugin/plugin.json` when skills change, so installed copies update.
