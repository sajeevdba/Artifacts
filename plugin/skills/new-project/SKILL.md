---
name: new-project
description: Create or standardize a project. Use whenever the user asks to create a new project or app, or to apply the standard structure to the current folder.
---
Apply the standard structure, then build inside it.

1. Run the bundled scaffold on the target folder (current folder if none given), passing the project goal if known:
   `"${CLAUDE_PLUGIN_ROOT}/scaffold.sh" <target-dir> "<one-line goal>"`
   It never overwrites existing files, and the folder name becomes the project name.
2. Read `Rules/CLAUDE.md` and confirm the goal is filled in; ask the user for it if it still says TODO.
3. Put ALL application code in `app/`. Never in the project root.
4. Continue the user's request using the team in `agents/` and the rules in `Rules/CLAUDE.md`.
