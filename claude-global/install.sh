#!/usr/bin/env bash
# Install or update the claude-global package into ~/.claude, safely.
#
#   ./install.sh            install / update (safe to re-run; it is how you sync)
#   ./install.sh --dry-run  show what would change, change nothing
#   ./install.sh --force-skills  also replace skills you already had under the same name
#
# What it does:
#   1. Backs up every file it may touch to ~/.claude/backups/claude-global-<time>.tar.gz
#   2. Copies skills into ~/.claude/skills/ (never replaces a skill it did not install,
#      unless --force-skills)
#   3. Copies guard hooks into ~/.claude/hooks/claude-global/
#   4. Merges hooks into ~/.claude/settings.json (adds keys, never overwrites)
#   5. Writes the rules into a marked block of ~/.claude/CLAUDE.md (your own text stays)
# Needs: bash, tar, python3.
set -euo pipefail

PKG="$(cd "$(dirname "$0")" && pwd)"
CLAUDE_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
DRY=0; FORCE=0
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=1 ;;
    --force-skills) FORCE=1 ;;
    -h|--help) sed -n '2,17p' "$0"; exit 0 ;;
    *) echo "Unknown option: $a" >&2; exit 1 ;;
  esac
done
MARK=".claude-global-installed"
BEGIN="<!-- claude-global:begin (managed by claude-global/install.sh; edits inside are replaced) -->"
END="<!-- claude-global:end -->"

command -v python3 >/dev/null || { echo "ERROR: python3 is required (macOS: xcode-select --install)." >&2; exit 1; }
run() { if [ "$DRY" = 1 ]; then echo "  [dry-run] $*"; else "$@"; fi; }

echo "Installing claude-global from $PKG into $CLAUDE_DIR"
[ "$DRY" = 1 ] && echo "(dry run: nothing will be changed)"
mkdir -p "$CLAUDE_DIR"

# Preflight: refuse to start if settings.json is broken, so nothing is half-installed.
if [ -s "$CLAUDE_DIR/settings.json" ] && ! python3 -c 'import json,sys; json.load(open(sys.argv[1]))' "$CLAUDE_DIR/settings.json" 2>/dev/null; then
  echo "ERROR: $CLAUDE_DIR/settings.json is not valid JSON. Fix it first; nothing was changed." >&2
  exit 1
fi

# ---- 1. Backup ------------------------------------------------------------
ts=$(date +%Y%m%d-%H%M%S)
backup="$CLAUDE_DIR/backups/claude-global-$ts.tar.gz"
to_backup=()
for f in settings.json CLAUDE.md hooks/claude-global; do
  [ -e "$CLAUDE_DIR/$f" ] && to_backup+=("$f")
done
for s in "$PKG"/skills/*/; do
  n=$(basename "$s"); [ -e "$CLAUDE_DIR/skills/$n" ] && to_backup+=("skills/$n")
done
if [ ${#to_backup[@]} -gt 0 ]; then
  echo "1. Backing up ${#to_backup[@]} item(s) to $backup"
  if [ "$DRY" = 0 ]; then
    mkdir -p "$CLAUDE_DIR/backups"
    tar -czf "$backup" -C "$CLAUDE_DIR" "${to_backup[@]}"
  fi
else
  echo "1. Nothing existing to back up"
fi

# ---- 2. Skills ------------------------------------------------------------
echo "2. Skills"
run mkdir -p "$CLAUDE_DIR/skills"
for s in "$PKG"/skills/*/; do
  n=$(basename "$s"); dst="$CLAUDE_DIR/skills/$n"
  if [ ! -e "$dst" ]; then
    echo "  + $n"
  elif diff -rq -x "$MARK" "$s" "$dst" >/dev/null 2>&1; then
    echo "  = $n (unchanged)"; continue
  elif [ -e "$dst/$MARK" ] || [ "$FORCE" = 1 ]; then
    echo "  ~ $n (updated)"; run rm -rf "$dst"
  else
    echo "  ! $n: you already have a different skill with this name; skipped (use --force-skills to replace)"
    continue
  fi
  run cp -R "$s" "$dst"
  if [ "$DRY" = 0 ]; then date -u +%FT%TZ > "$dst/$MARK"; fi
done

# ---- 3. Hook scripts --------------------------------------------------------
echo "3. Hook scripts -> $CLAUDE_DIR/hooks/claude-global/"
run mkdir -p "$CLAUDE_DIR/hooks/claude-global"
for h in "$PKG"/hooks/*.sh; do
  run cp "$h" "$CLAUDE_DIR/hooks/claude-global/"
  run chmod +x "$CLAUDE_DIR/hooks/claude-global/$(basename "$h")"
done

# ---- 4. settings.json -------------------------------------------------------
echo "4. Merging hooks into settings.json"
dry_flag=(); [ "$DRY" = 1 ] && dry_flag=(--dry-run)
python3 "$PKG/merge_settings.py" "$CLAUDE_DIR/settings.json" "$PKG/settings.fragment.json" ${dry_flag[@]+"${dry_flag[@]}"}

# ---- 5. CLAUDE.md -----------------------------------------------------------
echo "5. CLAUDE.md managed block"
target="$CLAUDE_DIR/CLAUDE.md"
block="$(printf '%s\n%s\n%s\n' "$BEGIN" "$(cat "$PKG/CLAUDE.md")" "$END")"
if [ "$DRY" = 1 ]; then
  if [ -f "$target" ] && grep -qF "claude-global:begin" "$target"; then echo "  [dry-run] would refresh the block"; else echo "  [dry-run] would append the block"; fi
else
  BLOCK="$block" python3 - "$target" <<'PY'
import os, re, sys
path = sys.argv[1]
block = os.environ["BLOCK"]
text = open(path).read() if os.path.exists(path) else ""
pat = re.compile(r"<!-- claude-global:begin.*?<!-- claude-global:end -->", re.S)
if pat.search(text):
    new = pat.sub(lambda m: block, text, count=1)
    msg = "refreshed block"
else:
    new = (text.rstrip("\n") + "\n\n" if text.strip() else "") + block + "\n"
    msg = "appended block (your existing text kept above it)" if text.strip() else "created"
if new != text:
    open(path, "w").write(new); print("  " + msg)
else:
    print("  already up to date")
PY
fi

# ---- Verify -----------------------------------------------------------------
if [ "$DRY" = 0 ]; then
  echo "Verifying"
  python3 -c 'import json,sys; json.load(open(sys.argv[1]))' "$CLAUDE_DIR/settings.json" && echo "  settings.json is valid JSON"
  bad=0
  for s in "$PKG"/skills/*/; do
    f="$CLAUDE_DIR/skills/$(basename "$s")/SKILL.md"
    if ! head -1 "$f" | grep -q '^---$' || ! sed -n '2,10p' "$f" | grep -q '^name:' || ! sed -n '2,10p' "$f" | grep -q '^description:'; then
      echo "  ! $f: missing name/description frontmatter"; bad=1
    fi
  done
  [ "$bad" = 0 ] && echo "  all skills have name + description frontmatter"
  [ ${#to_backup[@]} -gt 0 ] && echo "Undo: tar -xzf '$backup' -C '$CLAUDE_DIR'"
  echo "Done. Restart Claude Code to load the new skills and hooks."
fi
