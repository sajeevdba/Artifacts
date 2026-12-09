#!/usr/bin/env bash
# Wrap up: remind to record lessons, stamp the session end.
root="${CLAUDE_PROJECT_DIR:-.}"
echo "$(date -u +%FT%TZ) session ended" >> "$root/memory/activity.log"
exit 0
