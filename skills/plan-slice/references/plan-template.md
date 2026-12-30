# <Slice / Feature Title> — Plan

## Use Cases

- **As a <player / developer / maintainer>**, I want <plain-English outcome or capability>, so <why it matters>.
- **As a <role>**, I want <second atomic outcome with zero file paths or code jargon>, so <benefit>.

## Key Decisions

- **<Plain-English decision title>:** <1-sentence what & why in plain English.>
  <details>
  <summary><em>Details</em></summary>

  - Exact file path, symbol, or signature detail.
  - Concrete edge cases, contrast values, or behavioural trade-offs.

  </details><br />
- **<Second plain-English decision title>:** <1-sentence what & why in plain English.>
  <details>
  <summary><em>Details</em></summary>

  - Technical detail attached directly to this bullet.

  </details>

## Execution Plan

<1–2 sentence slicing rationale explaining why this runs as 1 cohesive slice vs. N vertical slices (avoid horizontal repo-by-repo splits when a small cross-repo change fits one slice).>

### <Step or Repo Name>
<1–2 sentence plain-English summary of what this step delivers.>

<details>
<summary><em>Details</em></summary>

- **Files:** [FileA.ts](file:///path/to/FileA.ts) (`M`), [FileA.test.ts](file:///path/to/FileA.test.ts) (`M`).
- **Acceptance checks:** <Observable inputs, outputs, and edge cases proven by tests or preview.>
- **Verify:** `<static whole-repo validate / test command>`.

</details>

### <Next Step or Repo Name>
<1–2 sentence plain-English summary.>

<details>
<summary><em>Details</em></summary>

- **Files:** [FileB.ts](file:///path/to/FileB.ts) (`M`).
- **Acceptance checks:** <Observable checks.>
- **Verify:** `<static whole-repo validate / test command>`.

</details>

## Explicitly Deferred (YAGNI)

- <Deferred item or non-goal> — **<Phase / Slice / Dropped>** (<brief reason>)

## Repo State, Branches & Target PR Title

| Repo | Base Branch | Short-Lived Branch |
| :--- | :--- | :--- |
| `<repo>` | `<base>` | `<type>/<short-slug>` |

- **Target PR Title:** `<type>(<scope>): <imperative summary>`

### Planned Mutating Git Commands *(gated by "make it so")*
1. `git -C <repo> checkout -b <type>/<short-slug>`
