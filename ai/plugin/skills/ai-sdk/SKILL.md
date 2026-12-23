---
name: ai-sdk
description: Building AI features (chat, streaming text, structured output, tool calling) with the Vercel AI SDK in Nuxt. Use when adding or changing anything that calls an LLM.
---

# AI features with the AI SDK

The project has `ai`, `@ai-sdk/vue` and `@ai-sdk/anthropic` installed.

## Before writing code

The AI SDK API changes between majors. Read the current docs first: https://ai-sdk.dev/llms.txt (Nuxt guide: https://ai-sdk.dev/docs/getting-started/nuxt). Don't write AI SDK code from memory.

## Rules

- **Models are called from the server only** (`server/api/`). The API key (`ANTHROPIC_API_KEY`) stays server-side, read via `runtimeConfig` or `process.env`, never in `runtimeConfig.public`.
- Stream to the client: server returns the AI SDK's UI message stream response; the page uses the `@ai-sdk/vue` `Chat` class.
- Keep the model id in one place (a server util or runtime config), so switching models is one change.
- Validate and limit user input (length, rate limiting) before sending it to a model; auth-protect the route.
- Tools: define each with a schema (Zod), validate, and keep side effects server-side with authorisation checks.
- Structured output: use the SDK's schema-based object generation instead of parsing JSON from text.
- Handle errors and aborts (`AbortSignal`) and show a useful message in the UI.
- Never log full prompts or responses that contain personal data.
