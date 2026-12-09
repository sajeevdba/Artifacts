#!/usr/bin/env bash
# Check action: block clearly destructive shell commands. Exit 2 = block.
cmd=$(python3 -c 'import sys,json; print(json.load(sys.stdin).get("tool_input",{}).get("command",""))' 2>/dev/null)
if echo "$cmd" | grep -Eq 'rm -rf (/|~|\$HOME)( |\*|$)|git push.*--force|git reset --hard|mkfs|dd if=|:\(\)\{'; then
  echo "Blocked by pre-tool-use guardrail: $cmd" >&2
  exit 2
fi
exit 0
