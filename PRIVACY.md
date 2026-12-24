# Privacy

Last updated: 2026-12-24

This covers the Claude Code plugins in this repository (`nuxt-ai-skills` and `nuxt-ai-format`) and the `create-nuxt-ai-starter` command.

## What the author collects

Nothing. There is no telemetry, analytics or account, and the author runs no server that receives data from users. The only place the author sees anything about use is what GitHub and npm show every maintainer: stars, issues and download counts.

## What the plugins do

- **nuxt-ai-skills** is instructions only: skill files and two subagent definitions. It contains no code that runs and makes no network requests of its own.
- **nuxt-ai-format** runs your project's own ESLint on files Claude Code has just edited, on your machine. It makes no network requests and sends nothing anywhere.
- **create-nuxt-ai-starter** downloads the starter template from GitHub, then runs the setup wizard and your package manager locally. It sends no usage data to the author.

## What Claude Code does

When you use the skills, Claude Code handles your conversation, code and tool results under Anthropic's own terms and privacy policy. When you ask the `nuxt-docs-researcher` agent to look something up, Claude Code may fetch documentation pages, such as nuxt.com, with its own tools. That is Claude Code's behavior, not code in these plugins.

## Questions

Open an issue: https://github.com/razmatinyan/nuxt-ai-starter/issues
