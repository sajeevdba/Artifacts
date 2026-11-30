#!/usr/bin/env node
// Stop hook: a fast verification gate.
// Runs only when source files changed in the working tree (staged, unstaged or
// untracked). For each app with changed sources it runs, if present in
// package.json: typecheck, test (unit only, never e2e), lint, then build.
// On failure it exits 2 so Claude fixes the problem before finishing.
// Loop guard: if this Stop was already triggered by this hook, let it stop.
import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const SOURCE = /\.(js|jsx|mjs|cjs|ts|tsx|css|html|json)$/
const IGNORE = /(^|\/)(node_modules|dist|build|coverage)\/|package-lock\.json$|(^|\/)\.claude\//
const BUDGET_MS = 50000 // stay under the 60s hook timeout in settings.json

let input = {}
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}') } catch { /* no stdin */ }
if (input.stop_hook_active) process.exit(0)

const root = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()
const git = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: root, encoding: 'utf8' })
if (git.status !== 0) process.exit(0)

const changed = git.stdout.split('\n').filter(Boolean)
  .map((l) => l.slice(3).split(' -> ').pop().replace(/^"|"$/g, ''))
  .filter((f) => SOURCE.test(f) && !IGNORE.test(f) && existsSync(path.join(root, f)))
if (changed.length === 0) process.exit(0)

// Group changed files by their nearest package.json folder.
const apps = new Set()
for (const f of changed) {
  let dir = path.dirname(path.join(root, f))
  while (dir.startsWith(root)) {
    if (existsSync(path.join(dir, 'package.json'))) { apps.add(dir); break }
    if (dir === root) break
    dir = path.dirname(dir)
  }
}

const started = Date.now()
const failures = []
for (const app of apps) {
  const rel = path.relative(root, app) || '.'
  if (!existsSync(path.join(app, 'node_modules'))) {
    console.error(`[verify] ${rel}: node_modules missing, skipped (run npm ci in ${rel}).`)
    continue
  }
  const scripts = JSON.parse(readFileSync(path.join(app, 'package.json'), 'utf8')).scripts || {}
  const steps = ['typecheck', 'test', 'lint', 'build'].filter((s) => scripts[s] && !/e2e|playwright|cypress/i.test(scripts[s]))
  for (const step of steps) {
    const left = BUDGET_MS - (Date.now() - started)
    if (left < 2000) { console.error(`[verify] time budget used up, skipped ${rel}: ${step}`); continue }
    const res = spawnSync('npm', ['run', '--silent', step], {
      cwd: app, encoding: 'utf8', timeout: left, env: { ...process.env, CI: 'true' },
    })
    if (res.status !== 0) {
      const why = res.error?.code === 'ETIMEDOUT' ? 'timed out' : `exit ${res.status}`
      const out = ((res.stdout || '') + (res.stderr || '')).trim().split('\n').slice(-40).join('\n')
      failures.push(`✗ ${rel}: npm run ${step} (${why})\n${out}`)
    }
  }
}

if (failures.length) {
  console.error(`Verification failed. Fix these before finishing:\n\n${failures.join('\n\n')}`)
  process.exit(2)
}
process.exit(0)
