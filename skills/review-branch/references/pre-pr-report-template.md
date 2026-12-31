# Pre-PR Review Report — <Branch / Scope>

## Verdict & Status

- **Branch:** `<short-lived-branch>` → `<long-lived-base>`
- **Target PR Title:** `<type>(<scope>): <imperative summary>`
- **Plan:** [<plan_name>.md](file:///path/to/plan.md) *(omit if Fast Track / no plan artifact)*
- **Checkpoint Brief(s):** [checkpoint_1_review_brief.md](file:///path/to/checkpoint_1_review_brief.md), [checkpoint_2_review_brief.md](file:///path/to/checkpoint_2_review_brief.md) *(omit if skipped)*
- **Points to review:**
  - `<N>` Blockers *(omit line if 0)*
  - `<N>` Warnings *(omit line if 0)*
  - `<N>` Suggestions *(omit line if 0; state `None` if all 0)*
- **Validation:** `<repo>`: fresh full `validate` passed *(plus 1-line parity status when `parity-reviewer` ran)*

## Review Triage

### Blockers
- [ ] **B1 `[Repo]` — <Plain-English title>** — <1-sentence impact & fix.>
  - [ ] [File.ts](file:///path/to/File.ts) (`M`) — <File-level fix summary once fixed (always above `<details>`).>
  <details><summary><em>Details</em></summary><ul><li>Code references, before/after context, and concrete failure scenario.</li></ul></details><br />
- [ ] **B2 `[Repo]` — <Second blocker title>** — <1-sentence impact & fix.>
  <details><summary><em>Details</em></summary><ul><li>Technical context (omit trailing <code>&lt;br /&gt;</code> after the last item).</li></ul></details>

### Warnings
- [ ] **W1 `[Repo]` — <Plain-English title>** — <1-sentence impact & fix.>
  <details><summary><em>Details</em></summary><ul><li>Technical context.</li></ul></details>

### Suggestions
- [ ] **S1 `[Repo]` — <Plain-English title>** — <1-sentence optional polish.>
  <details><summary><em>Details</em></summary><ul><li>Technical context.</li></ul></details>

## Parity Gaps *(omit if parity-reviewer did not run or found no gaps)*

| Source Clause / Behaviour | Target Location | Gap & Impact | Status |
| :--- | :--- | :--- | :--- |
| <Original behaviour> | [File.ts](file:///path/to/File.ts) | <Plain-English regression> | Open / Fixed & staged / Dropped / Deferred |

## Review Walkthrough

- [ ] [FileA.ts](file:///path/to/FileA.ts) (`M`) — <Crisp 1-clause summary (include section only when `review-checkpoint` was skipped).>

## Merge & Release Readiness

- **Target:** Squash & Merge `<short-lived-branch>` → `<long-lived-base>` with `<type>(<scope>): <imperative summary>` *(mutating push/PR commands stay in `prepare-commits` once all Blockers/Warnings are resolved)*.
