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
Always write the report to a dedicated user-facing artifact (e.g., `pre_pr_review_report.md`) whenever the environment supports artifacts—never paste the full report inline in chat—and link it in chat with only a 1–2 line verdict. Keep it lean and decision-focused—do **not** repeat `Key Contract Changes`, `Decisions Log`, or walkthrough file lists already reviewed via `review-checkpoint`, and **omit any empty section or severity group**:
1. **Verdict & Status (2–3 lines):** Short-Lived Branch → Long-Lived Base, Target PR Title, validation pass/fail, 1-line parity status (when `parity-reviewer` ran), and compact triage counts.
2. **Review Triage (only if findings exist, right under Verdict):** Include only non-empty severity groups among **Blockers** (`B1`, …), **Warnings** (`W1`, …), and **Suggestions** (`S1`, …)—omit empty groups, and omit **Review Triage** entirely when all counts are 0 (the verdict line already states there are none). Write each item in **plain English**—short bold title + clickable file link, 1 sentence on why it matters (with a 1-clause `*(e.g., ...)*` concrete scenario for blockers), and 1 sentence on the proposed fix (avoid dense implementation jargon).
3. **Parity Gaps (only if regressions exist):** Include a table only if `parity-reviewer` found dropped or regressed behavior; omit when clean.
4. **Review Walkthrough (optional):** Include numbered task-checkboxes (`- [ ]`) ordered core → consumer → tests at the bottom **only** for branches that skipped `review-checkpoint`; omit otherwise.

## 5. Handoff
Once blockers and user-selected triage items are resolved, any branch-level **Deferred** items are audited against persistent repo roadmap docs (or parked in the active plan artifact and Handoff `Next Step` if none exists), and full `validate` (or `npm test`) re-passes, hand off to `prepare-commits` (PR & Release Summary) for the target base:
- **Targeting `main` (or merging into an integration branch via PR):** verify the Target PR Title and open a draft PR for Squash & Merge.
- **Targeting a non-`main` integration branch locally:** prepare the local Squash & Merge into that integration branch.
