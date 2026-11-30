# Artifacts repo

## Surface type
**Consumer web/mobile app, static frontend only.** No backend, no database, no accounts, no API keys.
For `production-readiness`: the consumer-surface rules (mobile responsiveness, error screens) apply.
Auth/RLS, rate limiting, DB migrations and server secrets are not applicable until a backend is added.
Camera frames and cube colors stay on the device; nothing is uploaded. Keep it that way unless asked.

## Layout
- `rubik-solver/` — Rubik's Cube solver (the only app so far)
  - `src/App.jsx` — screens: home, scan, check, solve/steps
  - `src/components/` — `Camera.jsx` (camera + 3x3 overlay + photo fallback), `FaceGrid.jsx`, `CubeView.jsx` (cube picture + arrows)
  - `src/lib/cube.js` — cube model, validation, plain-English step text
  - `src/lib/color.js` — sticker color detection
  - `src/lib/solver.js` + `src/solver.worker.js` — cubejs (Kociemba) in a Web Worker
- `.claude/` — repo hooks (see below)

## Stack
Vite 5, React 18 (JSX, no TypeScript), Tailwind CSS 3, cubejs, ESLint 9 (flat config). npm with `package-lock.json`. Node 20+.

## Commands (run inside `rubik-solver/`)
| Task | Command |
|---|---|
| Install | `npm ci` |
| Dev server | `npm run dev` (http://localhost:5173; camera needs HTTPS or localhost) |
| Build | `npm run build` (static output in `dist/`) |
| Lint | `npm run lint` |
| Typecheck | none (plain JS); `npm run build` is the compile check |
| Tests | none yet. If you add them, add a `test` script (unit only, e.g. Vitest) and the Stop hook will run it |

## Conventions
- Step text is plain English, never cube notation (no R, U', F2) in anything the user sees.
- Scan order is Front, Right, Back, Left, Top, Bottom; steps are described holding the scanned front and top.
- Move arrow color is hot pink `#ff2d95` (not a cube color). Keep high contrast and phone-first layouts.
- Vite `base: './'` so `dist/` works on any static host. Don't change it.

## Hooks in `.claude/settings.json`
- **PostToolUse (Edit/Write):** `eslint --fix` on the edited JS/JSX file only. Skips quietly if `node_modules` is missing. Leftover errors are fed back as context, never blocking.
- **Stop:** only when source files changed in the working tree. Runs whichever of `typecheck`, `test`, `lint`, `build` exist in that app's `package.json` (e2e scripts are skipped), within a 50s budget and a 60s hook timeout. A failure exits 2 so Claude fixes it; `stop_hook_active` stops it from looping.
