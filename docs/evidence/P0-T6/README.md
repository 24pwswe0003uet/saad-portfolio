# P0-T6 evidence (attempt 2 apply)

## What this folder contains

- `dep-audit.mjs` / `dep-audit.test.mjs` — **attempt-1 provenance copies** (staged by the previous assignee). These were **copied** (not moved) into `scripts/verify/` per contract.
- This README — records the real run observed during attempt 2.

## Real run (observed)

- Timestamp (from tool output): `2026-12-04T17:10:56.225Z`
- Command: `node scripts/verify/dep-audit.mjs --pretty` (Windows, PowerShell/cmd host; node v24.15.0)
- Exit code: `1`
- Overall status: `fail` (because vulnerabilities fail; license scan passes)
- License scan: `pass` — `packagesChecked: 442` (prod 3, dev 439), `allowed: 442`, `notAllowed: 0`, `unknown: 0`, `unrecognized: 0`, `violations: []`. Source of truth: `package-lock.json "packages" map` (lockfileVersion 3). Root excluded: `saad-portfolio@0.0.0` (private:false, license:null).
- Vulnerability scan: `fail` — `2 high/critical, 3 moderate or lower` (totals: critical 1, high 1, moderate 3, low 0, info 0, total 5). High/critical: `vitest` (critical, direct, range <=4.1.10), `vite` (high, transitive, range <=6.4.3).
- Observed resolved versions (from dep-audit output): `vite 6.4.6`, `vitest 2.1.9`. `tinypool` observed from `package-lock.json` `packages["node_modules/tinypool"].version` = `2.2.0` (read-only observation).

## Concurrency note

P0-T5 was installing/mutating the tree during this task. The vuln finding count shifted across runs (an earlier run at `2026-12-04T17:04:15.562Z` reported 6 findings including `tinypool` critical; later runs reported 5). License package count and vuln verdict **must be re-confirmed after P0-T5 integrates**. No dependency-tree-mutating command was run by this task.

## Test run

- `node scripts/verify/dep-audit.test.mjs` — 27/27 pass, exit 0. Repeated 3 times with identical pass/fail counts (27 pass, 0 fail).
