#!/usr/bin/env bash
# Automatic enforcement: if this project lacks the standard structure, tell Claude to apply it first.
root="${CLAUDE_PROJECT_DIR:-.}"
if [ ! -f "$root/Rules/CLAUDE.md" ]; then
  cat <<MSG
This project does not follow the standard structure (no Rules/CLAUDE.md).
Before creating any app or files, run the /new-project skill (or: "${CLAUDE_PLUGIN_ROOT}/scaffold.sh" "$root" "<goal>"),
then build all application code inside app/.
MSG
fi
exit 0
