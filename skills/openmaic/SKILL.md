---
name: ai-prof
description: Guided setup and usage for AI Prof. Use when the user wants to clone the repo, configure API keys, start the service, or generate a classroom from requirements or a PDF.
user-invocable: true
---

# AI Prof Skill

## Rules
- Run one phase at a time and ask for confirmation before each state-changing step.
- Before any state-changing action, ask for confirmation.
- If local state already exists, show what you found and ask whether to keep it.
- Do not assume the agent model or API key will be reused by AI Prof.
- AI Prof classroom generation uses AI Prof server-side provider config.
- This skill must not rely on any request-time model or provider overrides.

## Phases

1. Clone the repo
2. Install dependencies (`pnpm install`)
3. Configure API keys in `.env.local`
4. Start the server (`pnpm dev`)
5. Generate a classroom from requirements or a PDF

## Running Locally

Clone, install, configure `.env.local` with at least one LLM provider API key, then run `pnpm dev`.