---
name: prepare-commits
description: >-
  Use when preparing branch checkpoint commits ("Prepare git commits"),
  verifying a Squash & Merge PR title for semantic-release, or proposing a
  draft PR across ingress-events-core, iitc-plugin-site-observer,
  ingress-shards.github.io, or ingress-events-ai-kit.
---

# Prepare Git Commits & PR Summary

## 1. Pre-Flight Check
Before drafting commits or a PR summary:
1. Inspect active branch and tree status with `git -C <repo> branch --show-current` and `git -C <repo> status -s`.
2. Review pending changes with whole-repo `git -C <repo> diff` / `diff --stat` (or `diff <base>...HEAD` for PR summaries); single-file `git diff` is fine when targeted. *(Stray build artifacts are cleaned automatically by the `PostToolUse` hook.)*
3. Confirm verification passed after the last edit: fast inner-loop checks (`validate:check` / `npm test`) for **Branch Checkpoint Commits**, or a fresh full `validate` (`npm test` in `ingress-events-ai-kit`) for **PR & Release Summary**.
4. **Deferral doc audit:** Cross-check every **Deferred** item in the active Review Brief against persistent repo roadmap docs (e.g., `docs/` migration or future-enhancements plans) so nothing is stranded only in ephemeral conversation artifacts (or park them in the active plan artifact and Handoff `Next Step` if the repo has no roadmap doc).

## 2. Branch Checkpoint Commits
Use on **short-lived branches** for reviewed green **checkpoints** (never blind/unreviewed commits):
- If uncommitted multi-step, refactor, or shared-API edits landed directly on a **long-lived branch** (`main` or an active integration branch), propose `git -C <repo> checkout -b <branch>` before committing.
- Keep messages concise (Git 50/72: imperative subject ideally ≤ 50 chars, hard cap 72; brief optional body using short single-line `-m` paragraphs with no literal newlines in shell commands).
- Split logically distinct changes into atomic commits and stage **explicit file paths only** (never `git add .` or `git add -A`; skip `git add` for files already staged during `review-checkpoint`, and unstage later commit groups with `git -C <repo> restore --staged <files>` first if splitting already-staged files across multiple commits).
- Skip `semantic-release` tag checks on short-lived branches and in `ingress-events-ai-kit`.

## 3. PR & Release Summary (Squash & Merge Default)
Use once a branch is ready for PR/merge (after `review-branch` Outer Gate on short-lived branches for Standard / Multi-Slice work):
- **Default strategy:** All Ingress Shards repos **Squash & Merge** into the target **long-lived branch**—via PR using the PR title as the squash commit subject when targeting `main` (the only branch that publishes releases/deployments), or locally/via PR when squashing a short-lived branch into a non-`main` integration branch (prerelease/alpha versions are never published; PRs run CI checks and build downloadable `dist` artifacts where applicable).
- **Verify Target PR Title against `semantic-release` rules** *(product repos only; skip tag checks in `ingress-events-ai-kit` and never edit `"version": "0.0.0-semantically-released"`)*:
  - `feat:` → **minor** bump (`1.16.0` → `1.17.0`)
  - `fix:`, `refactor:`, `ci:`, `docs(README):` → **patch** bump (per repo `release.config.cjs`)
  - `feat!:` / `fix!:` or `BREAKING CHANGE:` footer → **major** bump (`1.16.0` → `2.0.0`)
  - Scope `(no-release)` (e.g., `chore(no-release):`) → **no release**
  - Other `docs:`, `chore:`, `test:`, `style:` → no release unless paired with a releasing type
  - *Release tag check (only when on `main` or explicitly requested):* `git -C <repo> tag --sort=-v:refname` (run `git -C <repo> fetch --tags` first only if local tags may be stale).
- **Breaking-change warning (Squash & Merge):** Because GitHub Squash & Merge uses the PR title as the commit subject, breaking changes **must** either include `!` in the PR title (e.g., `feat!: ...`) or have the `BREAKING CHANGE:` footer pasted into GitHub's squash commit body box.
- **Rare Rebase & Merge branches:** If a branch will be rebased instead of squashed, every commit on the branch must follow Conventional Commits individually.
- **Draft PR creation (optional `gh` CLI):**
  - Check authentication with `gh auth status` (never pass `-t` / `--show-token`).
  - If authenticated, propose exact gated push + `gh pr create --draft --repo ingress-shards/<repo> --base <base> --head <branch> --title "<PR title>" --body "<short summary>"` commands (single-line, no literal newlines). Never approve or merge PRs via `gh`—review, approval, and merge stay manual on GitHub.
  - If `gh` is unavailable or unauthenticated, provide the **PR Title**, short **PR Body**, and GitHub compare URL (`https://github.com/ingress-shards/<repo>/compare/<base>...<branch>?expand=1`).

## 4. Output Format & Approval Gate
Present a concise plan containing:
- **Branch Checkpoint Commits:** Logical commit groups, exact commit message(s), and exact `git -C <repo> add <files>` + `git -C <repo> commit -m "..."` commands.
- **PR & Release Summary:** Verified **PR Title**, short **PR Body** (what/why + verification + review summary), and exact `git -C <repo> push -u origin <branch>` + `gh pr create --draft --repo ingress-shards/<repo> ...` commands (or compare URL fallback)—or exact local Squash & Merge commands when targeting a non-`main` integration branch without a PR.

Do **not** execute any mutating `git` or `gh` commands until the user explicitly replies **"make it so"**.
