# Artifacts

The standard Claude Code layout for this project: rules, guardrails, a small team of agents,
reusable skills, playbooks for repeat jobs, and memory that persists between runs.

```
Artifacts/
  Rules/           CLAUDE.md (rules + style) and settings.json (permissions + hook wiring)
                   (also linked as .claude/ so Claude Code finds it)
  hooks/           guardrails (session-start, pre-tool-use, post-tool-use, stop)
  agents/          planner, researcher, builder, reviewer, router
  skills/          research, writing, design
  app/             the actual app code (source, tests, package manifest)
  playbooks/       repeat jobs (content, product, growth)
  memory/          MEMORY.md = what the team learned
  run.sh           launch the team:  ./run.sh "your goal"
```

Edit `Rules/CLAUDE.md` first: set the project goal and style rules.

## Make it automatic for every project (one-time install)

This repo also ships the standard as a Claude Code plugin (`plugin/`).

```
/plugin marketplace add sajeevdba/Artifacts
/plugin install project-standard --marketplace sajeevdba/Artifacts
```

After that, in any folder: if it lacks `Rules/CLAUDE.md`, a session-start hook tells Claude to
apply the structure first (the `/new-project` skill runs `plugin/scaffold.sh`), then build in `app/`.
Manual use: `plugin/scaffold.sh <dir> "<goal>"`. The master template is `plugin/template/`.
