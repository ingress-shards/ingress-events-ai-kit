---
name: post-release-sync
description: >-
  Use when the user asks to sync local repositories with origin after a release,
  summarize repo/tag/branch status across Ingress Shards repos, or prune merged
  local branches.
---

# Post-Release Workspace Sync

Use the bundled cross-platform script [scripts/sync.mjs](./scripts/sync.mjs) instead of shell `xargs`/`grep` pipelines so it works identically on Windows and Linux across all **4** Ingress Shards repositories (`ingress-events-core`, `iitc-plugin-site-observer`, `ingress-shards.github.io`, `ingress-events-ai-kit`).

Resolve `<skill-dir>` as the directory containing this `SKILL.md` file. `--all` automatically locates sibling repositories from `cwd`, `dirname(cwd)`, or the kit's parent directory—so `ingress-events-ai-kit` does not need to live in the same parent folder as your code repositories.

## 1. Inspect Workspace First (Read-Only)
Always run `--dry-run` first (zero `.git/` writes; queries local Git state plus read-only `git ls-remote`) and write the compact sync summary and suggested sync plan to a user-facing artifact (`post_release_sync_plan.md`, per **Artifacts First**):

```bash
node "<skill-dir>/scripts/sync.mjs" --all --dry-run
```

Or target a single repository:

```bash
node "<skill-dir>/scripts/sync.mjs" --repo "<path-to-repo>" --dry-run
```

The `--dry-run` summary reports per repository:
- Active branch, working tree cleanliness, and sync disposition (`up to date`, `ready to sync`, or `skip` reason)
- Active branch vs. `main`/`origin/main` (`X ahead, Y behind`) when on a non-`main` branch
- Latest SemVer tag locally vs. on GitHub (via Git's native `versionsort.suffix=-`)
- Exact `main` status vs. GitHub (`in-sync`, `X behind`, `Y ahead`, `X ahead, Y behind (diverged)`, `behind (unfetched on GitHub)`, or missing)
- Open branches (plus `[worktree]` annotations for branches checked out in sibling worktrees)
- Prunable branches already merged into `main` (safe `git branch -d`) vs. `[gone]` branches whose remote was deleted on GitHub (likely squash-merged; flagged for manual `git -C <repo> branch -D <branch>` review)
- A tailored **Suggested Sync Plan** (including `fetch origin main:main` + `rebase main` steps when an active branch is behind `main`)

### Presentation Format (`post_release_sync_plan.md`)
Write the dry-run summary and **Suggested Sync Plan** to a dedicated user-facing artifact (`post_release_sync_plan.md`) whenever the environment supports artifacts—never dump full per-repo tables inline in chat—and post only a clickable link, a 1–3 line verdict (counts/names of ready, skipped, and up-to-date repos), and the `"make it so"` approval prompt in chat. Fall back to the same compact layout inline only when artifacts are unsupported.

Keep the artifact compact—**omit any row whose value is `none` or not applicable**, and **group skipped active-branch and clean up-to-date repos** rather than repeating full per-repo tables:

1. **Ready-to-sync / attention repos** *(ready, dirty, diverged, missing `main`, or repos with prunable/`[gone]` branches)* — one compact vertical key-value table per repo (repo name in top header cell, no `Field | Status` row; omit `none`/N/A rows):

   ```markdown
   | `<repo>` | |
   | :--- | :--- |
   | **Branch** | `<branch>` (clean / dirty) |
   | **Branch vs `main`** | X ahead, Y behind *(omit if on `main`)* |
   | **`main` vs GitHub** | in-sync / X behind / Y ahead *(omit if in-sync and no tag delta)* |
   | **Latest tag** | local / github *(omit if both `none` or already matching)* |
   | **Open branches** | ... *(omit if `none`)* |
   | **Prunable (`-d`)** | ... *(omit if `none`)* |
   | **Remote gone (`-D` review)** | ... *(omit if `none`)* |
   | **Action** | ... |
   ```

2. **Skipped (active branches)** — group into one concise bullet list (or compact table) showing repo, active branch (clean/dirty), `Branch vs main` / `main` status, and any rebase command when behind `main`. Omit section if empty.
3. **Up to date** — single comma-separated line (or one-liner with latest tag if relevant). Omit section if empty.
4. **Suggested Sync Plan** — exact `sync.mjs` command(s) for ready repos, rebase commands for behind active branches, and manual `git -C <repo> branch -D <branch>` commands for `[gone]` branches (omit empty subsections).

## 2. Execute Only After Approval
Because syncing checks out `main`, fast-forwards, refreshes local tags, and deletes merged branches, **never run without `--dry-run` until the user says `"make it so"`**:

```bash
node "<skill-dir>/scripts/sync.mjs" --all
```

## Safety Guards & What `sync.mjs` Does Per Repo
- **Auto-skips unsafe repos:** Repositories with a dirty working tree, an active unmerged branch checked out, an `ahead`/`diverged` local `main`, or a missing local/remote `main` are bypassed safely with a note.
- **For ready repos:**
  1. `git fetch origin --tags --force --prune --prune-tags` (syncs branches/tags and prunes deleted remote tags/refs in one pass)
  2. `git checkout main` (when on a merged/`[gone]` branch) and `git pull --ff-only origin main`
  3. Deletes local branches already merged into `main` via `git branch -d` (excluding `main`, the current branch, and sibling worktree branches)
  4. Prints manual `git -C <repo> branch -D <branch>` commands for any remaining `[gone]` branches (never auto-force-deletes with `-D`)
