#!/usr/bin/env node
// PostToolUse hook (Edit|Write|MultiEdit): run `eslint --fix` on the one file
// that was just edited, if it belongs to an app that has ESLint installed.
// Never blocks: remaining lint problems are reported back to Claude as context.
import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const LINTABLE = /\.(js|jsx|mjs|cjs|ts|tsx)$/

let input = {}
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}') } catch { process.exit(0) }

const file = input.tool_input?.file_path
if (!file || !LINTABLE.test(file) || !existsSync(file)) process.exit(0)
if (file.includes(`${path.sep}node_modules${path.sep}`)) process.exit(0)

// Walk up from the file to the nearest folder with package.json + local eslint.
const repoRoot = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd()
let dir = path.dirname(path.resolve(file))
let appDir = null
while (dir.startsWith(repoRoot)) {
  if (existsSync(path.join(dir, 'package.json'))) { appDir = dir; break }
  const up = path.dirname(dir)
  if (up === dir) break
  dir = up
}
if (!appDir) process.exit(0)
const eslintBin = path.join(appDir, 'node_modules', '.bin', 'eslint')
if (!existsSync(eslintBin)) process.exit(0) // deps not installed: skip quietly

const res = spawnSync(eslintBin, ['--fix', '--no-warn-ignored', file], {
  cwd: appDir, encoding: 'utf8', timeout: 20000,
})
if (res.status === 1) {
  // Lint errors that --fix could not resolve: tell Claude, don't block.
  const out = (res.stdout || '') + (res.stderr || '')
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext: `ESLint still reports problems in ${path.relative(repoRoot, file)}:\n${out.trim().slice(0, 4000)}`,
    },
  }))
}
process.exit(0)
