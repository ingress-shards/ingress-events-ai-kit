---
name: handoff
description: >-
  Use when wrapping up a session, splitting a complex slice after plan
  approval, or handing off work to a fresh conversation with a concise,
  copy-pasteable Handoff block.
---

# Session Handoff

Read [references/handoff-template.md](./references/handoff-template.md) and emit a concise, scannable, copy-pasteable **Handoff** block directly in chat.

## Guardrails
- Use tight bullets only (no narrative prose); omit empty sections.
- Link to active plan and review artifacts instead of repeating their context or tables.
- Never copy ephemeral review reference IDs (`F1`/`I1`/`D1`, `B1`/`W1`/`S1`) into **Next Step** or **Open Risks / Questions**—write standalone plain-English descriptions.
- Never read raw `transcript.jsonl` / `transcript_full.jsonl` files to build a handoff—rely on repo state, active artifacts, and the current conversation.
