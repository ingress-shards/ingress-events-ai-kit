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
Always write the **Checkpoint Review Brief** to a single dedicated user-facing artifact (`checkpoint_review_brief.md` or `checkpoint_<n>_review_brief.md`, matching its chat link label) whenever the environment supports artifacts *(except trivial 1-file Fast Track briefs, which stay inline per `rules/AGENTS.md`)*—never emit a second review report artifact for the same checkpoint, and post only a clickable link plus a 1–2 line summary and review prompt in chat.

Read [references/checkpoint-brief-template.md](./references/checkpoint-brief-template.md) and follow these guardrails:
- Omit empty sections and zero-count buckets (omit `What Changed` only if purely mechanical/docs; omit unnecessary `code-reviewer` boilerplate; do not duplicate the plan's repo/branch table).
- Give `Fix Now` (`F1`, …), `Needs Your Input` (`I1`, …), and any surfaced `Deferred` review points (`D1`, …) short IDs strictly for **conversation-reference only**—never carry those ephemeral IDs into deferred entries in `Decisions Log`, repo roadmap docs (`docs/`), future plans, handoff blocks, commit messages, or code comments (always write a standalone plain-English description when deferring or persisting).
- Include a 1-clause `*(e.g., ...)*` concrete failure scenario on `Fix Now` items; order `Review Walkthrough` **core → consumer → tests** (1-to-1 with `git status -s`); keep `Planned Atomic Commits` subjects-only (never propose mutating git commands until `prepare-commits` + `"make it so"`).

## 3. Stage-as-You-Review & 1-to-1 `git status -s` Sync
Keep the Review Brief artifact live and strictly 1-to-1 with `git status -s` throughout the interactive review:
1. As the developer reviews and stages files, run `git -C <repo> status -s` and sync walkthrough checkboxes: staged with no unstaged working-tree edits = `[x]`; unstaged, modified, or untracked = `[ ]`.
2. Keep `## Fix Now` / `## Needs Your Input` checkboxes `[ ]` until fixed and staged (or explicitly decided/deferred and logged in **Decisions Log**).
3. Whenever a mid-review fix touches a **new** file, append it under the relevant `### <repo>` walkthrough group (or add a `- [ ] **Touched during review cleanups:** ...` entry).
4. Whenever a mid-review fix re-edits an **already-staged** file, immediately untick it back to `[ ]` (and re-run validation) until re-reviewed and re-staged.
5. Update **Points to review** counts (dropping zero buckets) and **Decisions Log** in place as items resolve.

## 4. Pre-Commit Deferral Doc Audit & Handoff
1. Before running `prepare-commits`, cross-check every **Deferred** item in the **Decisions Log** against persistent repo roadmap/planning docs (e.g., `docs/` migration plans or future-enhancements docs) and record missing items there so nothing is stranded only in ephemeral conversation artifacts. (If the repo has no roadmap doc, park deferred items in the active plan artifact and Handoff `Next Step`.)
2. Confirm zero **Fix Now** / **Pending Review** items remain and verification is green after the last edit.
3. Never run mutating git commands proactively—wait for explicit commit intent, then hand off to `prepare-commits` (Branch Checkpoint Commits) for checkpoint commit approval.
