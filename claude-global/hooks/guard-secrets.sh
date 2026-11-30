#!/usr/bin/env bash
# PreToolUse guard for Edit|Write|MultiEdit|NotebookEdit.
# Blocks (exit 2) writes to secret files: .env, .env.* (except example/sample/template),
# *.pem, *.key, credentials*, private SSH keys. Reads hook JSON on stdin.
# Dependency-free on purpose: no jq/python needed.

input=$(cat)

# Pull file_path / notebook_path out of the JSON without a parser.
path=$(printf '%s' "$input" | tr '\n' ' ' \
  | sed -nE 's/.*"(file_path|notebook_path)"[[:space:]]*:[[:space:]]*"(([^"\\]|\\.)*)".*/\2/p')
[ -z "$path" ] && exit 0

name=${path##*/}
name_lc=$(printf '%s' "$name" | tr '[:upper:]' '[:lower:]')

case "$name_lc" in
  .env.example|.env.sample|.env.template|.env.*.example) exit 0 ;;
esac

case "$name_lc" in
  .env|.env.*|*.pem|*.key|credentials*|id_rsa|id_ecdsa|id_ed25519|id_dsa)
    echo "Blocked by global guard: '$path' looks like a secrets file. Edit it yourself, or put placeholders in .env.example instead." >&2
    exit 2 ;;
esac
exit 0
