# Ingress Events AI Kit

Shared AI coding rules, on-demand workflow skills, and deterministic command guardrail hooks for the **Ingress Shards** repositories (`ingress-events-core`, `iitc-plugin-site-observer`, and `ingress-shards.github.io`).

---

## Purpose

The three Ingress Shards repositories sit alongside each other as independent Git repositories rather than a single monolith. Without a shared kit, coding standards and release workflows had to be duplicated across each repository and kept in sync manually.

**Ingress Events AI Kit** solves that by keeping one version-controlled source of truth that:
1. **Reduces context overhead** — Always-on standards stay concise in `rules/AGENTS.md` (with built-in SOLID/IoC guidance, pragmatic Red-Green testing, and 3 scoped read-only `agents/` review/critique roles: `plan-challenger`, `code-reviewer`, and `parity-reviewer`, relying on the active environment's built-in research subagent for exploration), while multi-step runbooks live in 9 on-demand `skills/`.
2. **Enforces guardrails cleanly (minimal read-only floor hook)** — A minimal `PreToolUse` hook (`scripts/evaluate-command.mjs`) handles the 3 things rules alone can't: blocking `.secrets` in both shell commands and file-tool `--file` calls (`deny`), requiring `"make it so"` on non-read-only or complex `git`, any `gh`, and `sync.mjs` without `--dry-run` (`force_ask`), and auto-approving simple unchained read-only `git` commands and stack-matched whole-repo scripts (`auto_approve` via `scripts/guard-antigravity.mjs` in Antigravity, `allow` via `scripts/guard-claude.mjs` in Claude Code)—requiring zero manual UI setup. A `PostToolUse` hook automatically cleans up stray build artifacts (`tsconfig.tsbuildinfo`, `yarn-error.log`).
3. **Stays tool-agnostic** — Uses a flat, dual-compatible layout that works out of the box in both **Antigravity** and **Claude Code** while sharing the same rules, skills, and pure Node.js guardrail engine.

---

## What's Inside

```text
ingress-events-ai-kit/
├── AGENTS.md                       # Kit-specific stack, versioning & test layout conventions
├── plugin.json                     # Antigravity plugin manifest
├── hooks.json                      # Antigravity PreToolUse & PostToolUse hooks (cwd = plugin root)
├── .claude-plugin/plugin.json      # Claude Code plugin manifest
├── hooks/hooks.json                # Claude Code PreToolUse & PostToolUse hooks
├── rules/
│   └── AGENTS.md                   # Always-on organisation rules, SOLID/IoC & review policy
├── agents/
│   ├── plan-challenger.md          # Read-only adversarial plan critic pre-"make it so"
│   ├── code-reviewer.md            # Present-state-only independent code reviewer
│   └── parity-reviewer.md          # Before-vs-after parity matrix reviewer
├── scripts/
│   ├── evaluate-command.mjs        # Slim dynamic guardrail hook (zero deps)
│   ├── clean-artifacts.mjs         # PostToolUse build-artifact cleaner
│   ├── init-umbrella.mjs           # Generates optional local umbrella workspace shims
│   ├── guard-antigravity.mjs       # Thin Antigravity stdin/stdout adapter
│   └── guard-claude.mjs            # Thin Claude Code stdin/stdout adapter
├── skills/
│   ├── handoff/                    # Concise copy-pasteable session handoff block
│   │   ├── SKILL.md
│   │   └── references/handoff-template.md
│   ├── plan-slice/                 # Reader-first 5-section plan artifact layout
│   │   ├── SKILL.md
│   │   └── references/plan-template.md
│   ├── prepare-commits/SKILL.md    # semantic-release & Conventional Commits workflow
│   ├── review-checkpoint/          # Interactive Checkpoint Review Brief & deferral audit
│   │   ├── SKILL.md
│   │   └── references/checkpoint-brief-template.md
│   ├── review-branch/              # Pre-PR Outer Gate & Pre-PR Review Report
│   │   ├── SKILL.md
│   │   └── references/pre-pr-report-template.md
│   ├── post-release-sync/          # Cross-platform status summary & tag/branch sync across all 4 repos
│   │   ├── SKILL.md
│   │   ├── references/sync-plan-template.md
│   │   └── scripts/sync.mjs
│   ├── cross-repo-release/SKILL.md # Local sync-to-siblings.js & SemVer release flow
│   ├── season-setup/SKILL.md       # Start-of-season code impact check & manifest/blueprint build
│   └── weekend-data-update/SKILL.md# Post-weekend raw data ingestion & validation
├── tests/
│   ├── evaluate-command.test.mjs   # Core command & file guardrail unit tests
│   ├── hooks.test.mjs              # Antigravity/Claude hook & clean-artifacts tests
│   ├── sync.test.mjs               # post-release-sync CLI & git integration tests
│   ├── init-umbrella.test.mjs      # Umbrella workspace generator tests
│   └── kit-integrity.test.mjs      # Manifest, skill/agent registration, and safety scans
└── package.json                    # Minimal ESM manifest ("test", "init:umbrella")
```

---

## Expected Tools / Prerequisites

| Tool | Requirement | Used For |
| :--- | :--- | :--- |
| **Node.js 26+ (LTS)** | Required | Running kit guardrail hooks, `sync.mjs`, `init:umbrella`, and `node:test` |
| **Git** | Required | Repository inspection, branching, worktrees, and `post-release-sync` |
| **GitHub CLI (`gh`)** | Optional | Programmatic draft PR creation (`gh pr create --draft`) and optional PR checks (all `gh` commands require approval; PR review/merge stays manual on GitHub) |
| **Corepack / Yarn 4** | Repo-specific | TypeScript/Yarn repos (`ingress-events-core`, `iitc-plugin-site-observer`) |
| **Python 3** | Repo-specific | Geocoding scripts (`season-setup` in `ingress-events-core` / v1 map repo) |

---

## Installation

Clone this repository anywhere on your machine (for example, alongside your other Ingress Shards repositories under `~/projects/ingress-shards/`):

```bash
git clone https://github.com/ingress-shards/ingress-events-ai-kit.git
```

### Antigravity

Antigravity's `plugins.json` points to the **parent directory** containing your plugin folder (`<path-to-parent-dir>`) and scans one level deep. Using `include_only` ensures Antigravity skips any sibling code repositories in that parent folder and loads only `ingress-events-ai-kit`.

Create or update `~/.gemini/config/plugins.json`, replacing `~/projects/ingress-shards` with whichever parent directory contains your `ingress-events-ai-kit` clone:

```json
{
  "entries": [
    {
      "path": "~/projects/ingress-shards",
      "include_only": ["ingress-events-ai-kit"]
    }
  ]
}
```

> **Windows note:** `~/` resolves to `%USERPROFILE%` (e.g., `C:\Users\<you>\.gemini\config\plugins.json`).

Once saved, Antigravity automatically discovers `plugin.json`, `hooks.json`, `rules/AGENTS.md`, `agents/`, and `skills/` in your next conversation. You can inspect or toggle the plugin anytime from the **Customizations / Plugins** UI.

### Claude Code

Claude Code natively discovers `.claude-plugin/plugin.json`, `hooks/hooks.json`, `agents/`, and `skills/` directly from the repository root, and reads `CLAUDE.md` files natively (using `@AGENTS.md` if you reference repo `AGENTS.md` files).

1. **Load the plugin (skills + `PreToolUse` / `PostToolUse` Bash & file hooks):**
   ```bash
   claude --plugin-dir <path-to-ingress-events-ai-kit>
   ```
   *(Or copy the `PreToolUse` / `PostToolUse` blocks from `hooks/hooks.json` into `~/.claude/settings.json` with absolute paths to `scripts/guard-claude.mjs` and `scripts/clean-artifacts.mjs` if you prefer not to pass `--plugin-dir`.)*

2. **Load the shared organisation rules & repo conventions:**
   Add a one-line import to `~/.claude/CLAUDE.md`:
   ```markdown
   @<path-to-ingress-events-ai-kit>/rules/AGENTS.md
   ```
   When working inside any of the 3 product repos with Claude Code, either add `@AGENTS.md` to a local `CLAUDE.md` (or `.claude/CLAUDE.md`) or reference the repo's `AGENTS.md` directly.

### Optional Multi-Repo Workspace Setup

Each of the four repositories is completely standalone. If you prefer opening all four sibling folders together under one local umbrella directory (not a Git repo), run `init:umbrella` to generate the three local shim files (`package.json`, `.yarnrc.yml`, and `AGENTS.md`) dynamically from sibling `ingress-events-core` so Yarn versions never drift:

```bash
npm --prefix <path-to-ingress-events-ai-kit> run init:umbrella -- --dry-run
npm --prefix <path-to-ingress-events-ai-kit> run init:umbrella
```

Existing files are preserved unless `--force` is passed (pass `--dir <path>` to target a different parent directory).

---

## Zero-Config Auto-Approval

Both **Antigravity** and **Claude Code** auto-approve safe read-only commands and whole-repo validation scripts via `scripts/evaluate-command.mjs` (`PreToolUse` returns `auto_approve` in Antigravity and `allow` in Claude Code) with **zero manual UI or settings copy-paste required**. *(Do not hand-edit `~/.gemini/config/config.json`; Antigravity's Language Server manages it atomically.)*

---

## Guardrail Hook Behaviour

The `PreToolUse` hook (`scripts/evaluate-command.mjs`) is a **workspace-scoped cooperative mistake-catcher and read-only floor**: outside Ingress Shards workspaces it passes commands through untouched (`ask`). Inside Ingress Shards workspaces it enforces `.secrets` protection, requires approval on mutating/complex `git`, any `gh`, or live `sync.mjs`, auto-approves simple unchained read-only `git` and stack-matched whole-repo checks, and defers everything else (`ask`):

| Rule | Action | Why |
| :--- | :--- | :--- |
| Shell commands or file tools (`--file`) targeting `.secrets` | **Deny** | Prevent secret values leaking, being modified, or being staged |
| Non-read-only or complex `git` commands, or any `gh` command | **Force Ask** | Require explicit `"make it so"` approval |
| `sync.mjs` invoked without `--dry-run` (or chained) | **Force Ask** | Executes mutating git commands across repos |
| Simple unchained stack-matched whole-repo scripts (`validate`, `validate:check`, `lint`, `test`, `test:unit`, `build`, `generate`, `prepare:data`), `node --test`, `sync.mjs --dry-run`, and read-only `git` subcommands | **Auto-Approve (`auto_approve` / `allow`)** | Zero-prompt execution for safe whole-repo checks and read-only `git` inspection |
| All other commands (unlisted scripts, cross-stack commands, `git fetch`, chained non-git/gh commands, etc.) | **Ask** (`reason` in Antigravity / `{}` in Claude Code) | Antigravity attaches `Not in ingress-events-ai-kit allowlist (evaluate-command).` so prompts prove the hook ran; Claude Code emits `{}` passthrough so native permission rules still apply |
| `PostToolUse` after `build` / `validate` (`scripts/clean-artifacts.mjs`) | **Auto-clean** | Removes stray `tsconfig.tsbuildinfo` & `yarn-error.log` |

---

## Testing & Maintenance

Zero `npm install` is required — tests use Node's built-in test runner (`node:test`):

```bash
npm --prefix <path-to-ingress-events-ai-kit> test
```
