---
name: nuxt-upgrade
description: Upgrade Nuxt or Nuxt modules safely (minor, major, Nuxt 4 → 5) using the official upgrade guides and release notes. Use when asked to update or upgrade Nuxt, Vue, Nitro or a Nuxt module.
---

# Upgrade Nuxt or a module

1. **Read before touching anything.** Get the release notes and upgrade guide for the exact versions from the `nuxt` MCP server (releases, blog, `/docs/<version>/getting-started/upgrade`). For modules, use the module's changelog.
2. **List what affects this repo.** Search the codebase for each breaking change and deprecated API. Write the list down with file references.
3. **Plan and ask.** Post the list, the version jump and the order of steps. Wait for approval. Majors go on their own branch, if the user agrees.
4. **Upgrade.** Use the official command: `nuxt upgrade` (via the package manager's exec command from AGENTS.md), or the package manager for modules. One major step at a time.
5. **Apply code changes** from your list. Use official codemods when the guide offers them.
6. **Verify with approval.** Ask before running typecheck, tests and build (unless AGENTS.md says to run them after features). Then start the dev server and check the main pages.
7. **Report**: versions before/after, breaking changes handled, anything left (with links to the guide sections).

Nuxt 4.6+ server code should import from `nuxt/server`; that is the main preparation for Nuxt 5. See the `nuxt-server-api` skill.
