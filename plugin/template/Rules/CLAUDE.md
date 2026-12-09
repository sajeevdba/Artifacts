# Project rules

## Goal
<!-- One or two sentences. The session-start hook shows this every session. -->
TODO: describe what this project is for.

## Team workflow
1. `router` picks the next step.
2. `planner` writes the plan. `researcher` finds facts. `builder` writes the draft.
3. `reviewer` finds weak spots before anything is called done.
4. Repeat jobs follow `playbooks/`. Reusable abilities live in `skills/`.

## Structure
- All application code goes in `app/`. Never put app code in the project root.
- Team config lives in `Rules/`, `hooks/`, `agents/`, `skills/`; do not mix app code into them.

## Style
- Be concise and concrete. No filler.
- Cite sources for factual claims.
- Prefer small, reversible changes.

## Memory
- Read `memory/MEMORY.md` at the start of work.
- Append durable lessons to it at the end (one line each, dated).
