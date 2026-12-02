---
name: review-branch
description: >-
  Use before opening or merging a PR (Outer Gate) to verify a clean branch,
  coordinate independent code and parity reviews, and emit a structured Human
  PR Review Guide on <base>...HEAD.
---

# Review Branch (Pre-PR Outer Gate)

Prepare a branch for human review and merge without duplicating `semantic-release` PR-title rules (handled by `prepare-commits` Mode B).

## 1. Clean-Tree & Branch Check
1. Run `git -C <repo> branch --show-current` and `git -C <repo> status -s`.
2. If uncommitted or untracked changes exist, **stop and flag them**—dirty working-tree edits are missed by `git diff <base>...HEAD` and must be committed (or explicitly reviewed separately) first.

## 2. Outer Gate Verification & Diff Scope
1. Confirm a fresh full `validate` (or `npm test` in `ingress-events-ai-kit`) passed after the last edit. If not, run it before spawning reviewers.
2. Inspect branch scope with `git -C <repo> diff <base>...HEAD --stat` (default `<base>` is `main`; use the integration base such as `v2` when targeting a long-lived integration branch).
3. If an open PR already exists, optionally enrich context with read-only `gh pr view` and `gh pr checks`.

## 3. Coordinate Independent Reviewers (No Self-Certification)
- Spawn `code-reviewer` for non-trivial logic/architecture changes or >4-file diffs, passing explicit changed file paths and symbols (present-state only, no shell).
- Spawn `parity-reviewer` for refactors, legacy migrations, or rule/architecture rewrites, passing the `<base>...HEAD` diff scope.
- When reviewers return warnings or suggestions, write them to a dedicated review report artifact (where supported) for user triage instead of pasting verbose raw logs in chat.

## 4. Human PR Review Guide Output
Write the guide to a dedicated artifact (where supported) and link it in chat with a 1–2 line verdict; use separate bullets per item (never pack multiple decisions onto one line):
1. **Verdict & Verification:** Branch, `<base>...HEAD` totals, full `validate`/`npm test` result, and readiness verdict (`Ready` / `Needs Fixes` / `Needs Triage`).
2. **Key Decisions & Trade-Offs:** 2–3 separate concise bullets on non-obvious choices made on this branch.
3. **Hotspots / Questions:** Separate bullets calling out specific files/lines or trade-offs warranting extra human eyes (omit if none).
4. **Review Order:** Single numbered table merging diff stat and top-down review order (`# | File | Status | Delta`, ordered contracts/rules → core logic → tests/mechanical, without per-file prose noise).
5. **Review Triage:** Grouped **Blockers**, **Warnings**, and **Suggestions** (linking to the review report artifact if created).

## 5. Handoff
Once blockers and user-selected triage items are resolved and full `validate` (or `npm test`) re-passes, hand off to `prepare-commits` (**Mode B**) to verify the Target PR Title and open the draft PR.
