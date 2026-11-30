# Engineering rules (all projects)

## How to work
- Read the existing code, tests and the repo's `CLAUDE.md` before editing. Follow its conventions.
- Keep diffs minimal and on-task. Do not edit files the task does not need.
- Never add mock data, placeholder values or silent fallbacks to production code paths. If something real is missing, stop and say so.
- Validate input at every external boundary (forms, APIs, webhooks, files, env vars).
- Keep secrets out of front-end code, logs and git.
- Never say work is done, fixed or passing without running the verification commands (tests, typecheck, lint, build) and showing the result. If you could not run them, say so.

## Skill routing
| When | Use |
|---|---|
| Building a new feature or app | `brainstorming` then `writing-plans`, `test-driven-development`, and `production-readiness` |
| A bug, failing test or odd behavior | `systematic-debugging` before proposing a fix |
| Touching auth, APIs, DB schemas, secrets or user input | `/security-review` on the change |
| Before finalizing any non-trivial PR or feature | `/code-review`, then `verification-before-completion` |
| Building or changing user-facing frontend UI | `impeccable` |

Use a skill when its row applies. Skip it for trivial edits (typos, one-line config).
