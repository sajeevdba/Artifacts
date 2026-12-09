#!/usr/bin/env bash
# Load goals + memory into context (stdout is added to the session).
root="${CLAUDE_PROJECT_DIR:-.}"
echo "## Project goal (from Rules/CLAUDE.md)"
sed -n '/^## Goal/,/^## /p' "$root/Rules/CLAUDE.md" | sed '$d'
echo
echo "## Team memory (memory/MEMORY.md)"
cat "$root/memory/MEMORY.md" 2>/dev/null || echo "(empty)"
