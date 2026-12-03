---
name: Phase Gate Review
description: Checklist and evidence manifest rules for phase-end gate reviews.
---
# Phase Gate Review

## Gate checklist

Before requesting Product Owner approval:

1. [ ] All phase tasks status = `integrated`
2. [ ] `npm run verify:full` passes
3. [ ] Evidence manifest exists at `docs/evidence/P<n>.manifest.json`
4. [ ] Every acceptance criterion in every task maps to an evidence item
5. [ ] Every evidence item has: type (automated/manual/device), path, result
6. [ ] Reviewer has issued a phase-level PASS
7. [ ] No open BLOCKED tasks
8. [ ] STATUS.md updated
9. [ ] All ADRs from this phase are status: accepted or superseded
10. [ ] Git tag `verified/P<n>` prepared (applied after owner approval)

## Evidence manifest format

```json
{
  "phase": "P<n>",
  "date": "YYYY-MM-DD",
  "criteria": [
    {
      "task": "P<n>-T<nn>",
      "criterion": "<text>",
      "evidence_type": "automated | manual | device",
      "evidence_path": "<path to log, screenshot, or report>",
      "result": "pass | fail",
      "notes": ""
    }
  ]
}
```
