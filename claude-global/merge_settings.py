#!/usr/bin/env python3
"""Merge a settings fragment into a Claude Code settings.json without overwriting.

Rules:
- Objects merge key by key. A key that already exists with a different scalar
  value keeps the existing value (a note is printed).
- hooks.<Event> lists: a fragment entry whose matcher already exists gets only
  the hook commands it is missing; otherwise the entry is appended.
- Other lists: fragment items not already present are appended.
Running it twice gives the same file (idempotent).

Usage: merge_settings.py TARGET FRAGMENT [--dry-run]
"""
import json
import os
import sys
import tempfile


def merge_hook_event(existing, incoming):
    for entry in incoming:
        matcher = entry.get("matcher")
        same = next((e for e in existing if isinstance(e, dict) and e.get("matcher") == matcher), None)
        if same is None:
            existing.append(entry)
            continue
        same.setdefault("hooks", [])
        have = {h.get("command") for h in same["hooks"] if isinstance(h, dict)}
        for h in entry.get("hooks", []):
            if h.get("command") not in have:
                same["hooks"].append(h)
    return existing


def merge(dst, src, path=""):
    for key, val in src.items():
        here = f"{path}.{key}" if path else key
        if key not in dst:
            dst[key] = val
        elif path == "hooks" and isinstance(dst[key], list) and isinstance(val, list):
            merge_hook_event(dst[key], val)
        elif isinstance(dst[key], dict) and isinstance(val, dict):
            merge(dst[key], val, here)
        elif isinstance(dst[key], list) and isinstance(val, list):
            for item in val:
                if item not in dst[key]:
                    dst[key].append(item)
        elif dst[key] != val:
            print(f"  keep existing {here} (package wanted {json.dumps(val)})")
    return dst


def main():
    args = [a for a in sys.argv[1:] if a != "--dry-run"]
    dry = "--dry-run" in sys.argv
    if len(args) != 2:
        sys.exit(__doc__)
    target, fragment = args
    current = {}
    if os.path.exists(target) and os.path.getsize(target) > 0:
        with open(target) as f:
            try:
                current = json.load(f)
            except json.JSONDecodeError as e:
                sys.exit(f"ERROR: {target} is not valid JSON ({e}). Fix it first; nothing was changed.")
    if not isinstance(current, dict):
        sys.exit(f"ERROR: {target} is not a JSON object; nothing was changed.")
    with open(fragment) as f:
        frag = json.load(f)
    before = json.dumps(current, sort_keys=True)
    merged = merge(current, frag)
    if json.dumps(merged, sort_keys=True) == before:
        print(f"  {target}: already up to date")
        return
    if dry:
        print(f"  would update {target}")
        return
    d = os.path.dirname(os.path.abspath(target))
    fd, tmp = tempfile.mkstemp(dir=d, prefix=".settings.", suffix=".json")
    with os.fdopen(fd, "w") as f:
        json.dump(merged, f, indent=2)
        f.write("\n")
    os.replace(tmp, target)  # atomic
    print(f"  updated {target}")


if __name__ == "__main__":
    main()
