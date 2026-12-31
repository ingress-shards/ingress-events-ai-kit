# Post-Release Sync Plan

## Needs Attention

| `<repo>` | |
| :--- | :--- |
| **Branch** | `<branch>` (clean / dirty) |
| **Branch vs `main`** | `<X>` ahead, `<Y>` behind *(omit if on `main`)* |
| **`main` vs GitHub** | in-sync / `<X>` behind / `<Y>` ahead *(omit if in-sync and no tag delta)* |
| **Latest tag** | local / github *(omit if both `none` or matching)* |
| **Open branches** | `<branches>` *(omit if `none`)* |
| **Prunable (`-d`)** | `<branches>` *(omit if `none`)* |
| **Remote gone (`-D` review)** | `<branches>` *(omit if `none`)* |
| **Action** | `<ready to sync / skip reason>` |

## Skipped *(active branches)*

- **`<repo>`** — `<branch>` (clean / dirty), `<X>` ahead, `<Y>` behind `main` *(include rebase command if behind `main`; omit section if empty)*

## Up to Date

`<repo-1>`, `<repo-2>` *(omit section if empty; note latest tag if relevant)*

## Suggested Sync Plan *(gated by "make it so")*

### Sync Ready Repos
```bash
node "<skill-dir>/scripts/sync.mjs" --all
```

### Rebase Behind Active Branches *(omit if none)*
1. `git -C <repo> fetch origin main:main`
2. `git -C <repo> rebase main`

### Manual Squash-Merge Cleanup *(review before running; omit if none)*
1. `git -C <repo> branch -D <gone-branch>`
