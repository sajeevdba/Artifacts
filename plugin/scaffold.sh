#!/usr/bin/env bash
# Apply the standard project structure to any project.
# Usage: scaffold.sh [target-dir] ["project goal"]   (default: current dir). Never overwrites existing files.
# The target folder's name becomes the project name. Rules/ is the real folder;
# .claude is a symlink to it so Claude Code still finds settings, hooks, agents, skills.
src="$(cd "$(dirname "$0")" && pwd)/template"
dst="${1:-.}"
mkdir -p "$dst" && dst="$(cd "$dst" && pwd)"
name="$(basename "$dst")"
cp -a --update=none "$src"/. "$dst"/ 2>/dev/null || cp -an "$src"/. "$dst"/ 2>/dev/null
# README: fill in the project name; replace only a missing/placeholder README
if [ ! -s "$dst/README.md" ] || [ "$(wc -c < "$dst/README.md")" -lt 40 ] || grep -q '{{PROJECT_NAME}}' "$dst/README.md"; then
  sed "s/{{PROJECT_NAME}}/$name/g" "$src/README.md" > "$dst/README.md"
fi
goal="$2"
if [ -n "$goal" ] && grep -q "^TODO: describe what this project is for." "$dst/Rules/CLAUDE.md"; then
  python3 - "$dst/Rules/CLAUDE.md" "$goal" <<'PY'
import sys
p,g=sys.argv[1],sys.argv[2]
s=open(p).read().replace("TODO: describe what this project is for.",g,1)
open(p,"w").write(s)
PY
fi
chmod +x "$dst"/run.sh "$dst"/hooks/*.sh
echo "Structure applied to $dst (project: $name)"
