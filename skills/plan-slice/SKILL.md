---
name: plan-slice
description: >-
  Use whenever writing or updating a Standard Slice or Multi-Slice plan
  artifact (including subsequent per-slice plans) to apply the reader-first
  5-section layout, plain-English use cases, and CommonMark details formatting.
---

# Plan Slice (Spec & Slice Plan Artifact)

Write every Standard Slice and Multi-Slice plan (including every subsequent per-slice plan in a multi-slice effort) to a dedicated user-facing artifact (e.g., `<slug>_plan.md`, per **Artifacts First**) and pause for **"make it so"** before editing repository files or running mutating git commands.

Read [references/plan-template.md](./references/plan-template.md) and match its exact section order and Markdown formatting.

## 1. Pre-Flight Inspection
1. Inspect every target repository read-only first (`git -C <repo> branch --show-current`, `git -C <repo> status -s`).
2. For unfamiliar or cross-repo work, delegate read-only codebase exploration (no shell commands; trace sibling consumers whenever `ingress-events-core` exports, types, or configs change).
3. Enforce the **Shared API / Domain Model Gate** (align upfront with 2–3 options before extending shared `ingress-events-core` types/signatures) and apply **YAGNI** across scope and slice boundaries.
4. For **Multi-Slice** plans, run `plan-challenger` before asking for **"make it so"**.

## 2. Plan Guardrails
Read [references/plan-template.md](./references/plan-template.md) and match its exact 5-section layout and Markdown formatting:
- **`## Use Cases`** must stay strictly jargon-free plain English (`- **As a <role>**, I want <outcome>, so <benefit>.`)—zero file paths, CLI commands, HTML tags, or code identifiers.
- **`## Execution Plan`** opens with a brief slicing rationale (prefer 1 cohesive slice over horizontal repo-by-repo splits when a small cross-repo change fits).
- Keep every `<details>` attached to its own bullet or `###` step (never detach technical details into a bottom summary or turn decisions into prose tables), with blank lines before and after top-level `<details>` blocks and around Markdown lists inside `<details>`.
- Never propose git commit commands or commit messages during planning (`Target PR Title` and branch-setup commands only).
- Keep chat messages brief: post only a clickable link to the plan artifact, a 1–3 line summary/verdict, and open questions or the **"make it so"** prompt.
