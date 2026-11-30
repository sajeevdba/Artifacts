# claude-global

A versioned copy of my global Claude Code setup (`~/.claude/`): skills, engineering
rules, and two safety hooks. It lives in git so it can be built anywhere and synced
to any machine with one command.

## Install or sync on a Mac

```bash
cd ~/path/to/Artifacts && git pull
./claude-global/install.sh --dry-run   # see what would change
./claude-global/install.sh             # do it
```

Re-running it is how you sync updates. It is idempotent: a second run changes nothing.
Restart Claude Code afterwards. Needs `bash`, `tar` and `python3`
(on macOS, `xcode-select --install` if `python3` is missing).

### What the installer does, and does not do

1. **Backs up** every file it may touch (`settings.json`, `CLAUDE.md`, any skill folder
   with the same name, old guard hooks) to `~/.claude/backups/claude-global-<time>.tar.gz`.
   Undo with the `tar -xzf ...` line it prints. Skills that were newly added are not in
   the backup; delete those folders by hand if you undo.
2. **Skills** are copied to `~/.claude/skills/<name>/`. A skill you already have under the
   same name is **left alone** and reported, unless you pass `--force-skills`. Skills this
   installer put there before are updated in place (marked with `.claude-global-installed`).
3. **Hooks** scripts go to `~/.claude/hooks/claude-global/`.
4. **`settings.json`** is merged, never overwritten: new keys are added, existing values
   are kept, and hook commands are added to matching entries only if missing. If the file
   is not valid JSON the installer stops before changing anything.
5. **`CLAUDE.md`**: the rules go between `<!-- claude-global:begin -->` and
   `<!-- claude-global:end -->` markers. Your own text outside the markers is kept;
   the block is refreshed on each run.

It honours `CLAUDE_CONFIG_DIR` if you set one.

## What is in it

| Path | What |
|---|---|
| `CLAUDE.md` | Engineering rules and the skill routing table |
| `settings.fragment.json` | The hooks that get merged into `~/.claude/settings.json` |
| `hooks/guard-secrets.sh` | `PreToolUse` on `Edit\|Write\|MultiEdit\|NotebookEdit`: blocks edits to `.env`, `.env.*` (except `.example`/`.sample`/`.template`), `*.pem`, `*.key`, `credentials*`, SSH private keys |
| `hooks/guard-bash.sh` | `PreToolUse` on `Bash`: blocks `rm -rf` on `/`, `~`, `$HOME` or `..`; any force push (`-f`, `--force`, `--force-with-lease`, `+refspec`) to main/master or while on main/master; `git reset --hard` on main/master; `DROP TABLE/DATABASE/SCHEMA`, `TRUNCATE` |
| `skills/` | 16 skills, listed below |
| `install.sh`, `merge_settings.py` | Installer and JSON merger |
| `licenses/` | Upstream licenses for the vendored skills |

Both hooks exit `2` with a message on stderr, which stops the tool call and tells Claude
why. They need no `jq` or `python` and run in milliseconds. They are a safety net against
accidents, **not a security boundary**: text matching can be bypassed, so keep using
permission rules and backups.

## Skills and where they come from

| Skill | Source | Commit | License |
|---|---|---|---|
| `production-readiness` | Written for this package | n/a | n/a |
| `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `dispatching-parallel-agents`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `requesting-code-review`, `receiving-code-review`, `finishing-a-development-branch`, `using-git-worktrees`, `using-superpowers`, `diagnosing-superpowers` | [obra/superpowers](https://github.com/obra/superpowers) `skills/` | [`22f0b46`](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7) | MIT |
| `impeccable` (v4.12.0) | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) `.claude/skills/impeccable/` | [`89dd7ea`](https://github.com/pbakaus/impeccable/tree/89dd7ea1627fa5a68fc528212293fa9e46ee8972) | Apache-2.0 |

Files were copied unchanged. Things to know:

- **superpowers** is normally installed as a plugin, which adds a `SessionStart` hook that
  injects `using-superpowers` into every session. That hook is **not** installed here, to
  keep context small; the routing table in `CLAUDE.md` points at the skills instead. The
  skills refer to each other as `superpowers:<name>`; installed this way they are just
  `<name>`. `writing-skills` was left out because the built-in `skill-creator` covers it.
  `brainstorming` ships a small local Node server for visual mockups, used only on request.
- **impeccable**'s `scripts/impeccable` launcher downloads a prebuilt engine binary from
  the project's GitHub releases on first use and checks it against `engine-checksums.txt`.
  You can point `IMPECCABLE_BIN` at a binary you trust instead.

### Skipped, and why

| Asked for | Decision |
|---|---|
| `mattpocock/skills` | Overlaps superpowers (planning, TDD); add later only if something is missing |
| `anthropics/skills` (`skill-creator` etc.) | Already built into Claude Code |
| Security audit skill | Built-in `/security-review` covers it |
| "Claude BugHunter" | Built-in `/code-review` covers it; no verified repo under that name was used |
| Unslop, Hallmark, Taste Skill | One design skill (impeccable) only, to avoid conflicting instructions |
| Ponytail | Not inspected or installed; superpowers already covers the workflow area |

## Updating a vendored skill

```bash
git clone --depth 1 https://github.com/obra/superpowers /tmp/sp
rsync -a --delete /tmp/sp/skills/<name>/ claude-global/skills/<name>/
```

Then update the commit in the table above, review the diff, and open a PR.
