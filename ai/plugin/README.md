# nuxt-ai-skills: Claude Code plugin

The skills and subagents from the Nuxt AI starter, packaged for **existing Nuxt projects**. Projects created from the template don't need it: the wizard copies the same skills into `.claude/skills/` (installing both would list every skill twice).

## Install

In Claude Code:

```
/plugin marketplace add razmatinyan/nuxt-ai-starter
/plugin install nuxt-ai-skills@nuxt-ai-starter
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
		"nuxt-ai-skills@nuxt-ai-starter": true
	}
}
```

Skills are namespaced: `/nuxt-ai-skills:verify`, `/nuxt-ai-skills:commit`, and so on.

## What it expects from the project

- **Skills** refer to `AGENTS.md` for commands, stack notes and the verification policy. Add one to the project (copy the template's and trim it).
- **Nuxt MCP server**: `claude mcp add --transport http nuxt https://nuxt.com/mcp`.

## Format on edit

The hook that runs ESLint after every agent edit is a separate plugin, [nuxt-ai-format](../plugin-format-hook/README.md), because Anthropic's plugin directory only accepts command hooks from verified organizations:

```
/plugin install nuxt-ai-format@nuxt-ai-starter
```

## Updating

Bump `version` in `.claude-plugin/plugin.json` when skills change, so installed copies update.
