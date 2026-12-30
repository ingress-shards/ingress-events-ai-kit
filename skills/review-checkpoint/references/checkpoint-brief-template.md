# Checkpoint Review Brief — <Slice / Scope>

## Verdict & Status

- **Plan:** [<plan_name>.md](file:///path/to/plan.md) *(omit if Fast Track / no plan artifact)*
- **Points to review:**
  - `<N>` Fix Now *(omit line if 0)*
  - `<N>` Needs Your Input *(omit line if 0)*
  - `<N>` Deferred *(omit line if 0; omit sub-list and state `None` if all 0)*
- **Validation:**
  - `<repo>`: `<N>` files / `<N>` tests, `tsc`, `eslint`, build *(adapt per repo)*

## What Changed (Before → After)

| Area | Before | After |
| :--- | :--- | :--- |
| <Behaviour or surface area> | <Previous behaviour> | <Updated behaviour> |

## Fix Now

- [ ] 🔴 **F1 — <Plain-English title>** — <1-sentence impact & fix *(e.g., concrete failure scenario)*>.
  <details><summary><em>Details</em></summary><ul><li>File/line context and exact fix notes.</li></ul></details>

## Needs Your Input

- [ ] 🟡 **I1 — <Plain-English decision title>** — <1-sentence trade-off or scope choice *(quick Fix Now in [File.ts](file:///path/to/File.ts) or Defer)*>.
  <details><summary><em>Details</em></summary><ul><li>Technical context explaining the options.</li></ul></details><br />
- [ ] 🟡 **I2 — <Second decision title>** — <1-sentence trade-off or scope choice>.
  <details><summary><em>Details</em></summary><ul><li>Technical context (omit trailing <code>&lt;br /&gt;</code> after the last item).</li></ul></details>

## Review Walkthrough

### `<repo>`
<1-line plain-English summary of what changed in this repo.>

- [ ] [FileA.ts](file:///path/to/FileA.ts) (`M`) — <Crisp 1-clause summary.>
- [ ] [FileA.test.ts](file:///path/to/FileA.test.ts) (`M`) — <Crisp 1-clause summary.>

## Decisions Log

- **Accepted / Already Applied:**
  - <Resolved finding or accepted design choice.>
- **Next Checkpoint *(same branch)*:**
  - <Follow-up polish/refactor after committing this checkpoint (omit bucket if empty).>
- **Deferred *(future slice / phase)*:**
  - <Parked item with roadmap doc link (plain English only — never carry ephemeral F1/I1/D1 reference IDs into deferred items or roadmap docs; omit bucket if empty).>

## Planned Atomic Commits

- **`<repo>`** *(subjects only — omit section if not yet ready; mutating git commands stay in `prepare-commits`)*
  - `<type>(<scope>): <atomic commit subject 1>`
  - `<type>(<scope>): <atomic commit subject 2>`
