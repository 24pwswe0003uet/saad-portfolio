---
name: Task Contract Writing
description: Schema, examples, and rules for writing task contracts that the orchestrator assigns to subagents.
---
# Task Contract Writing

## Contract format

Every task contract is a Markdown file in `tasks/P<n>/` with YAML frontmatter.

### Required frontmatter fields

```yaml
id: P<n>-T<nn>           # Unique within the phase
phase: P<n>               # Phase number
objective: <string>        # One sentence: what this task achieves
assigned_agent: <agent-id> # One of: design-lead, frontend-engineer, world-engineer, asset-engineer, qa-engineer, reviewer
context:                   # Files the agent should read first
  - <path>
inputs: [<paths>]          # Files the agent will consume
depends_on: [<task-ids>]   # Tasks that must be integrated first
allowed_files: [<globs>]   # Paths the agent may edit
forbidden_files: [<globs>] # Paths the agent must not touch
new_dependencies: []       # NPM packages to install (require approval)
deliverables:              # What the agent must produce
  - <item>
acceptance_criteria:       # Measurable conditions for done
  - <criterion>
required_tests:            # Tests that must pass
  - <path>
report_path: tasks/P<n>/P<n>-T<nn>.report.md
status: draft              # draft → ready → in_progress → reported → verified → reviewed → integrated | blocked
attempts: 0
```

### Body

Add background, edge cases, and references below the frontmatter.

### Path-disjointness rule

No two in-progress tasks may have overlapping `allowed_files`. Check before marking a task `ready`.

### Completion report template

The agent writes to the `report_path`:

1. What was completed
2. Files modified (must match git diff)
3. Commands run with log paths
4. Test results
5. Acceptance criteria — PASS/FAIL with evidence for each
6. Remaining issues
7. Assumptions made
