---
name: review-checkpoint
description: >-
  Use after completing a green checkpoint (before committing) to build
  an interactive Guided Review Walkthrough artifact, fold in independent
  reviewer findings, sync checkboxes 1-to-1 with git status -s as files are
  staged, and audit deferred items against repo roadmap docs.
---

# Review Checkpoint (Guided Review Walkthrough)

Run an interactive pre-commit review for uncommitted or staged changes on a **short-lived branch** (before handing off to `prepare-commits` for Branch Checkpoint Commits).

## 1. Pre-Flight Check
1. Inspect each touched repo with `git -C <repo> branch --show-current` and `git -C <repo> status -s`.
2. Confirm verification passed after the last edit (`validate:check` / `test` / `npm test`, plus `build` / `generate` / `prepare:data` whenever schemas, configs, data pipelines, or `ingress-events-core` exports changed).
3. Coordinate checkpoint-level independent review when warranted (non-trivial logic/architecture changes or >4-file diffs; skip for small 1–4 file mechanical edits):
   - Spawn `code-reviewer` (present-state only, no shell) with explicit changed file paths and symbols.
   - Spawn `parity-reviewer` for refactors, legacy migrations, or rule/architecture rewrites. If `parity-reviewer` lacks shell access, run whole-repo `git -C <repo> diff` in the parent and pass the saved diff snapshot path.

## 2. Checkpoint Review Brief Artifact Format (One Artifact per Checkpoint)
Always write the **Checkpoint Review Brief** to a single dedicated user-facing artifact (e.g., `checkpoint_review_brief.md` or `checkpoint_<n>_review_brief.md`, matching its chat link label) whenever the environment supports artifacts—never emit a second review report artifact for the same checkpoint, and post only a clickable link plus a 1–2 line summary and review prompt in chat.

Use one item or decision per bullet (never pack multiple decisions onto one line), omit empty sections or empty `Decisions Log` buckets, and use this 4-section layout (omit `Key Contract Changes` if purely mechanical/docs):

### `## Verdict & Status`
- One-line status with compact triage counts: e.g., `**Green — 1 Fix Now · 2 Your Call · 0 Deferred.**` (note independent reviewer pass/counts when reviewers ran).
- Standalone **Target PR Title** line.
- Repo/branch/validation table (scales cleanly from 1 to N repos):
  `| Repo | Short-Lived Branch → Long-Lived Base | Validation |`

### `## Key Contract Changes`
- 2–4 concise bullets highlighting new/modified types, APIs, heuristics, and design trade-offs so they can be challenged before committing.

### `## Review Walkthrough`
- Numbered task-checkboxes (`- [ ] **1.** ...` / `- [x] **1.** ...`) ordered **core → consumer → tests** (grouped under `### <repo>` subheadings when cross-repo), with clickable file links, git status (`A`/`M`/`D`), and a crisp 1-clause summary.
- Fold checkpoint-level independent review findings (`code-reviewer` / `parity-reviewer`, including any parity regressions) and hotspots directly as nested task-checkboxes under the relevant file(s), keeping the visible line plain-English (1-sentence impact + fix) and tucking deep technical detail into a single-line `  <details><summary>More detail</summary><ul><li>...</li></ul></details>` block **below** any nested `- [ ]` / `- [x]` checkboxes, tagged:
  - `🔴 **Fix Now**` — must resolve before the current checkpoint; include a 1-clause `*(e.g., ...)*` concrete real-data scenario showing the failure mode.
  - `🟡 **Your Call**` — design trade-off, scope choice, or heuristic needing developer input.
  - `⚪ **Deferred**` — explicitly parked for a future slice/phase (link to the roadmap doc once logged).

### `## Decisions Log`
- Live ledger tracking each decision under non-empty buckets (omit empty buckets):
  - **Pending Review:** unresolved `🟡 Your Call` or open items.
  - **Fix Now *(before this checkpoint commit)*:** items being resolved now.
  - **Next Checkpoint *(same branch)*:** polish/refactors to tackle right after committing the current checkpoint.
  - **Deferred *(future slice / phase)*:** items parked for a later slice or phase (with roadmap doc link).
  - **Accepted / Already Applied:** resolved findings and accepted design choices.

## 3. Stage-as-You-Review & 1-to-1 `git status -s` Sync
Keep the Review Brief artifact live and strictly 1-to-1 with `git status -s` throughout the interactive review:
1. As the developer reviews and stages files, run `git -C <repo> status -s` and sync file checkboxes (top-level items and any `Touched during #N cleanups` entries): staged with no unstaged working-tree edits = `[x]`; unstaged, modified, or untracked = `[ ]`.
2. Keep unresolved nested finding checkboxes `[ ]` visible under a staged parent until explicitly decided or fixed.
3. Whenever a mid-review fix touches a **new** file, immediately add it under the active walkthrough item (e.g., `- [ ] **Touched during #N cleanups:** ...`) **without renumbering later items** so conversation references remain stable.
4. Whenever a mid-review fix re-edits an **already-staged** file, immediately untick that item back to `[ ]` (and re-run validation) until re-reviewed and re-staged.
5. Update **Verdict & Status** counts and **Decisions Log** in place as items move from `Pending Review` / `Fix Now` to `Accepted / Already Applied`, `Next Checkpoint`, or `Deferred`.

## 4. Pre-Commit Deferral Doc Audit & Handoff
1. Before running `prepare-commits`, cross-check every **Deferred** item in the **Decisions Log** against persistent repo roadmap/planning docs (e.g., `docs/` migration plans or future-enhancements docs) and record missing items there so nothing is stranded only in ephemeral conversation artifacts. (If the repo has no roadmap doc, park deferred items in the active plan artifact and Handoff `Next Step`.)
2. Confirm zero **Fix Now** / **Pending Review** items remain and verification is green after the last edit.
3. Never run mutating git commands proactively—wait for explicit commit intent, then hand off to `prepare-commits` (Branch Checkpoint Commits) for checkpoint commit approval.
