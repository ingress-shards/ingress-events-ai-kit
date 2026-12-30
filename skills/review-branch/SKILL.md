---
name: review-branch
description: >-
  Use before opening or merging a PR (Outer Gate) to verify a clean branch,
  coordinate independent code and parity reviews, and emit a lean,
  plain-English Pre-PR Review Report on <base>...HEAD.
---

# Review Branch (Pre-PR Review)

Prepare a branch for PR/merge into its target long-lived branch (PR required when targeting `main`; optional for non-`main` integration branches) without duplicating `semantic-release` PR-title rules (handled by `prepare-commits` PR & Release Summary) or repeating Checkpoint Review Briefs (`review-checkpoint`).

## 1. Clean-Tree & Branch Check
1. Run `git -C <repo> branch --show-current` and `git -C <repo> status -s`.
2. If uncommitted or untracked changes exist, **stop and flag them**—dirty working-tree edits are missed by `git diff <base>...HEAD` and must be committed (or explicitly reviewed separately) first.

## 2. Verification & Diff Scope
1. Confirm a fresh full `validate` (or `npm test` in `ingress-events-ai-kit`) passed after the last edit. If not, run it before spawning reviewers.
2. Inspect branch scope with `git -C <repo> diff <base>...HEAD --stat` (default `<base>` is `main`; use the target **long-lived branch**, e.g., an active integration branch, when not targeting `main`).
3. If an open PR already exists, optionally enrich context with `gh pr view <branch|number> --repo ingress-shards/<repo>` and `gh pr checks <branch|number> --repo ingress-shards/<repo>`.

## 3. Coordinate Independent Reviewers (No Self-Certification)
- Spawn `code-reviewer` for non-trivial logic/architecture changes or >4-file diffs, passing explicit changed file paths and symbols *(present-state only, no shell; skip if already run cleanly at the final checkpoint with no subsequent edits)*.
- Spawn `parity-reviewer` for refactors, legacy migrations, or rule/architecture rewrites, passing the `<base>...HEAD` diff scope *(skip if already run cleanly at the final checkpoint with no subsequent edits)*. If `parity-reviewer` lacks shell access, run whole-repo `git -C <repo> diff <base>...HEAD` in the parent and pass the saved diff snapshot path.

## 4. Pre-PR Review Report Output
Always write the report to a dedicated user-facing artifact (`pre_pr_review_report.md`) whenever the environment supports artifacts—never paste the full report inline in chat—and link it in chat with only a 1–2 line verdict.

Read [references/pre-pr-report-template.md](./references/pre-pr-report-template.md) and follow these guardrails:
- Do **not** repeat `What Changed (Before → After)`, `Decisions Log`, or walkthrough file lists already reviewed via `review-checkpoint`; omit any empty section or severity group (omit `Review Triage` entirely when all counts are 0).
- One issue per triage item (prefix with `[Core]` / `[Map]` / `[Plugin]` in cross-repo reports); treat `B1` / `W1` / `S1` IDs strictly as **conversation-reference only**—never carry them into deferred items in roadmap docs, future plans, handoff blocks, or commit messages.
- Render triage entries as tight task checkboxes (`- [ ]` / `- [x]`, zero blank lines inside the list) so resolved items stay visible and greyed out; once fixed, list each modified file as a nested `- [ ]` checkbox **above** the single-line `<details>` line (CommonMark Type 6 HTML-block rule) and keep both synced 1-to-1 with `git status -s` (untick back to `[ ]` if a later edit makes a staged file `MM`).
- Never propose raw `git push` / `gh pr create` commands inside the report (mutating commands stay in `prepare-commits`).

## 5. Handoff
Once blockers and user-selected triage items are resolved, any branch-level **Deferred** items are audited against persistent repo roadmap docs (or parked in the active plan artifact and Handoff `Next Step` if none exists), and full `validate` (or `npm test`) re-passes, hand off to `prepare-commits` (PR & Release Summary) for the target base:
- **Targeting `main` (or merging into an integration branch via PR):** verify the Target PR Title and open a draft PR for Squash & Merge.
- **Targeting a non-`main` integration branch locally:** prepare the local Squash & Merge into that integration branch.
