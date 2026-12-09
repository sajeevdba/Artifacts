#!/usr/bin/env bash
# Launch the team. Usage: ./run.sh "goal"   (no arg = interactive)
cd "$(dirname "$0")" || exit 1
if [ $# -gt 0 ]; then
  exec claude "Work as the agent team defined in .claude/CLAUDE.md. Goal: $*"
else
  exec claude
fi
