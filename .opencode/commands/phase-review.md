---
description: Run the phase-end gate review.
agent: orchestrator
---
Run the phase gate review for phase $1.

1. Load the phase-gate-review skill.
2. Run npm run verify:full.
3. Validate the evidence manifest at docs/evidence/$1.manifest.json.
4. Check that all tasks in tasks/$1/ have status integrated.
5. Launch the reviewer for an independent phase review.
6. Compile the gate summary.
7. Present the results and request Product Owner approval.
