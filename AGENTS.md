# ingress-events-ai-kit

Shared AI coding rules, on-demand workflow skills, review subagents, and guardrail hooks for Ingress Shards repositories.

## Stack & Commands
- **Stack:** Zero-dependency Node.js ESM (Node 26+ (LTS), `"type": "module"`) + **NPM** (`npm`). **Never** use `yarn`.
- **Validate:** `npm test` (`node --test` running `tests/*.test.mjs`). No build or ESLint step.

## Repo Conventions
- **Versioning:** Manual `"version": "0.1.0"` kept in sync across `package.json`, `plugin.json`, and `.claude-plugin/plugin.json` (no `semantic-release`).
- **Portability:** Dual-compatible with Antigravity and Claude Code—keep `rules/AGENTS.md`, `agents/*.md`, and `skills/*/SKILL.md` strictly tool-agnostic (no IDE-specific tool names, model names, or slash commands) and never commit personal usernames or machine-specific paths.
- **DRY Skills & Templates:** Keep `SKILL.md` focused on workflow steps and non-obvious guardrails; let `references/*-template.md` own exact artifact headings, tables, and formatting without repeating them in prose.
- **Test layout:** Focused `node:test` suites under `tests/` (`evaluate-command.test.mjs`, `hooks.test.mjs`, `sync.test.mjs`, `init-umbrella.test.mjs`, `kit-integrity.test.mjs`).
