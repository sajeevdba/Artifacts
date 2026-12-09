#!/usr/bin/env bash
# Apply the standard project structure to any project.
# Usage: ./scaffold.sh [target-dir]   (default: current dir). Never overwrites existing files.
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
chmod +x "$dst"/run.sh "$dst"/Rules/hooks/*.sh
echo "Structure applied to $dst (project: $name)"
