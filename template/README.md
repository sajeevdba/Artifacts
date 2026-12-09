# Agent Team

A standard Claude Code project layout: rules, guardrails, a small team of agents,
reusable skills, playbooks for repeat jobs, and memory that persists between runs.

```
.claude/
  CLAUDE.md      rules + style
  settings.json  permissions + hook wiring
  hooks/         guardrails (session-start, pre-tool-use, post-tool-use, stop)
  agents/        planner, researcher, builder, reviewer, router
  skills/        research, writing, design
playbooks/       repeat jobs (content, product, growth)
memory/          MEMORY.md = what the team learned
run.sh           launch the team:  ./run.sh "your goal"
```

Edit `.claude/CLAUDE.md` first: set the project goal and style rules.
