---
description: Begin a new phase. Creates branch and loads phase spec.
agent: orchestrator
---
Start phase $1.

1. Read STATUS.md for current state.
2. Verify the previous phase gate is passed.
3. Create branch phase/$1-<name>.
4. Load the phase specification from the blueprint.
5. Decompose into task contracts using the task-contract-writing skill.
6. Write contracts to tasks/$1/.
7. Update STATUS.md.
8. Report the task list and dependency graph.
