---
name: production-readiness
description: Use when building a new feature or app meant for real users, or before calling such work done. Checks auth, validation, secrets, rate limits, migrations, errors, tests, and (for consumer web/mobile only) UX basics.
---

# Production readiness

Work is not "done" until every applicable item below is either met or explicitly
reported as not met, with the reason. Never mark an item met without evidence
(a file you read, a command you ran, a test that passed).

## Step 1: Decide what applies

Read the repo's `CLAUDE.md` for its **Surface Type**. If it has none, infer it
from the code and say which you picked:

- **Consumer web/mobile**: a UI that members of the public use.
- **Internal web**: a UI for staff only.
- **Backend API / service**, **CLI**, **library**, **data or AI pipeline**.

Then mark each item below as *applies* or *not applicable (reason)*. A static
site with no backend has no sessions, RLS or migrations: say so and move on,
do not invent a backend to satisfy the list.

## Step 2: Always mandatory (where the architecture has the part)

1. **Authentication and session lifecycle.** Real sign-in, not a hard-coded
   user. Sessions expire, sign-out invalidates them server-side, tokens are
   not stored where scripts on the page can read them unless unavoidable.
2. **Authorization.** Every read and write checks the caller may touch that
   record (row-level security, ownership checks, or role checks on the server).
   Hiding a button is not authorization.
3. **Input and schema validation at every external boundary.** Forms, API
   bodies, query strings, webhooks, file uploads, env vars at startup. Validate
   on the server with a schema (zod, pydantic, etc.); verify webhook signatures.
4. **Secrets stay secret.** None in front-end bundles, logs, error messages,
   or git. Only `.env.example` with placeholder values is committed.
5. **Rate limiting and abuse protection** on auth, signup, password reset,
   expensive or paid endpoints, and anything that sends email/SMS.
6. **Safe data changes.** Migrations are versioned and reversible (or have a
   written rollback). Multi-step writes are atomic (a transaction) or
   idempotent and retry-safe.
7. **Structured errors and observability.** Errors are caught at boundaries,
   logged with context (no secrets, no personal data), and returned to users
   as safe messages. There is some way to see failures in production.
8. **Custom 404 and error responses.** No stack traces or framework default
   pages shown to users.
9. **Verification passes.** The repo's tests, typecheck, linter and build all
   run clean. Paste the commands you ran and their result. New logic has tests.

## Step 3: Conditional (consumer web/mobile surfaces only)

Apply these only when the surface type is consumer web/mobile. Do not push
them onto backend APIs, CLIs, libraries or pipelines.

10. **Mobile responsive** at 360px wide with no sideways scroll; tap targets
    at least 44px.
11. **Analytics** for the key funnel events, respecting consent where required.
12. **Privacy policy and terms** pages linked from the footer or signup.
13. **Self-serve account deletion** that really deletes or anonymises data.
14. **Onboarding**: a first-run path that gets a new user to the core action.

## Explicitly not allowed

- **No silent mocks or placeholders in production paths.** No fake data,
  `TODO` stubs, or "fallback" values that hide a failure. If something real is
  missing, fail loudly and tell the user.
- **No unverified "done" claims.** "Should work" is not done.
- **No unrequested edits.** Do not touch files outside the task to tick a box;
  list the gap instead.

## Step 4: Report

End with a short table: item, status (met / not met / n/a), evidence or reason.
List every *not met* item as a follow-up the user must decide on.
