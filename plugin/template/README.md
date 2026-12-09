# {{PROJECT_NAME}}

The standard Claude Code layout for this project: rules, guardrails, a small team of agents,
reusable skills, playbooks for repeat jobs, and memory that persists between runs.

```
{{PROJECT_NAME}}/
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
