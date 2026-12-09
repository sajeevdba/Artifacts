#!/usr/bin/env bash
# Review result: log every file the team writes/edits.
root="${CLAUDE_PROJECT_DIR:-.}"
f=$(python3 -c 'import sys,json; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))' 2>/dev/null)
[ -n "$f" ] && echo "$(date -u +%FT%TZ) edited $f" >> "$root/memory/activity.log"
exit 0
