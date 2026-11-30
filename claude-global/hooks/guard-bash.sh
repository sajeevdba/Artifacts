#!/usr/bin/env bash
# PreToolUse guard for Bash. Blocks (exit 2) a short list of destructive commands.
# This is a safety net against accidents, not a security boundary: text matching
# can be bypassed, so keep permission rules and backups too.
# Reads hook JSON on stdin. Dependency-free: no jq/python needed.

input=$(cat)
flat=$(printf '%s' "$input" | tr '\n' ' ')
cmd=$(printf '%s' "$flat" | sed -nE 's/.*"command"[[:space:]]*:[[:space:]]*"(([^"\\]|\\.)*)".*/\1/p')
cwd=$(printf '%s' "$flat" | sed -nE 's/.*"cwd"[[:space:]]*:[[:space:]]*"(([^"\\]|\\.)*)".*/\1/p')
[ -z "$cmd" ] && exit 0

block() { echo "Blocked by global guard: $1. If you really mean it, ask the user to run it themselves." >&2; exit 2; }

current_branch() {
  [ -n "$cwd" ] && [ -d "$cwd" ] || return
  git -C "$cwd" branch --show-current 2>/dev/null
}

# Split on ; && || | so each sub-command is checked on its own.
segments=$(printf '%s' "$cmd" | sed -E 's/(\&\&|\|\||;|\|)/\n/g')

while IFS= read -r seg; do
  seg=$(printf '%s' "$seg" | sed -E 's/^[[:space:]]+//; s/^(sudo|command|exec|nohup)[[:space:]]+//')

  # rm -rf on /, /*, ~, ~/, $HOME (flags in any order or split: -rf, -fr, -r -f, --recursive --force)
  if printf '%s' "$seg" | grep -qE '^rm[[:space:]]'; then
    if printf '%s' "$seg" | grep -qE '(^|[[:space:]])(-[a-zA-Z]*r[a-zA-Z]*|-R|--recursive)([[:space:]]|$)' \
      && printf '%s' "$seg" | grep -qE '(^|[[:space:]])(-[a-zA-Z]*f[a-zA-Z]*|--force)([[:space:]]|$)' \
      && printf '%s' "$seg" | grep -qE '[[:space:]](/|/\*|~|~/|~/\*|\$HOME|\$HOME/|\$\{HOME\}|\$HOME/\*|\.\./?)([[:space:]]|$)'; then
      block "recursive force delete of a root, home or parent directory"
    fi
  fi

  # git push --force / -f / --force-with-lease / +refspec to main or master
  if printf '%s' "$seg" | grep -qE '^git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+push([[:space:]]|$)'; then
    if printf '%s' "$seg" | grep -qE '(^|[[:space:]])(-f|--force|--force-with-lease(=[^[:space:]]*)?|--force-if-includes|-[a-zA-Z]*f[a-zA-Z]*)([[:space:]]|$)|[[:space:]]\+[^[:space:]]+'; then
      if printf '%s' "$seg" | grep -qE '(^|[[:space:]:+/])(main|master)([[:space:]]|$)'; then
        block "force push to main/master"
      fi
      # No branch named: block if the current branch is main/master.
      br=$(current_branch)
      if [ "$br" = main ] || [ "$br" = master ]; then
        if ! printf '%s' "$seg" | grep -qE 'push([[:space:]]+-[^[:space:]]+)*[[:space:]]+[^-[:space:]][^[:space:]]*[[:space:]]+[^-[:space:]]'; then
          block "force push while on $br"
        fi
      fi
    fi
  fi

  # git reset --hard while on main/master
  if printf '%s' "$seg" | grep -qE '^git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?[[:space:]]+reset([[:space:]].*)?[[:space:]]--hard'; then
    br=$(current_branch)
    if [ "$br" = main ] || [ "$br" = master ]; then
      block "git reset --hard on $br"
    fi
  fi
done <<EOF
$segments
EOF

# SQL that drops or empties whole tables/databases (checked on the full command).
if printf '%s' "$cmd" | grep -qiE '(^|[^a-z_])(drop[[:space:]]+(table|database|schema)|truncate[[:space:]]+(table[[:space:]]+)?[a-z_"`])'; then
  block "DROP TABLE/DATABASE/SCHEMA or TRUNCATE"
fi

exit 0
