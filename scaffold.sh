#!/usr/bin/env bash
# Apply the standard agent-team structure to any project.
# Usage: ./scaffold.sh [target-dir]   (default: current dir). Never overwrites existing files.
src="$(cd "$(dirname "$0")" && pwd)/template"
dst="${1:-.}"
mkdir -p "$dst" && (cp -r --update=none "$src"/. "$dst"/ 2>/dev/null || cp -rn "$src"/. "$dst"/ 2>/dev/null)
chmod +x "$dst"/run.sh "$dst"/.claude/hooks/*.sh
echo "Agent-team structure applied to $(cd "$dst" && pwd)"
