# SAAD — Project Status

**Last updated:** Sat Dec 05 2026
**Current phase:** P4 — Interaction (contracts written; P4-T0 launched)
**Branch:** main (15 commits; tags: `verified/P0` only)
**Tree:** dirty — owner-only `opencode.jsonc` modified (B6 recurrence), stray root file, `docs/evidence/P0-T6/**` untracked.

## Phase status

| Phase | Status | Gate |
|-------|--------|------|
| P0 — Bootstrap | **Complete — G1 passed** (`verified/P0`) | G1 passed |
| P1 — Design System | **Integrated (code)** — no gate record | — |
| P2 — App Foundation | **Integrated (code)** — no gate record | — |
| P3 — 3D Core | **Integrated (code)** — gate NOT run; P3-T3 not delivered | — |
| P4 — Interaction | **In progress — P4-T0 launched** | — |
| P5 — Assets/Polish | Not started | — |
| P6 — Content | Not started | — |
| P7 — QA | Not started | — |
| P8 — Deploy | Not started | — |

## Verification record — live run 2026-12-05

`npm run verify:fast` — **exit 0**:

| Check | Result |
|-------|--------|
| typecheck (`tsc --noEmit`) | pass |
| lint (`eslint .`) | pass — **1 warning** (`src/ui/ViewportProvider.tsx:72`, react-refresh only-export-components) |
| test (`vitest run`) | pass — 1 file, 2 tests (`src/App.test.tsx`); no `src/world/**` or `src/input/**` tests exist |
| ownership-check | pass — 90 files, `range` basis, **no contract supplied (not an ownership verdict)** |
| placeholder-check | warn — 28 (22 `content/**` + 6 `src/app/ClassicView.tsx`) |

**Not run:** `verify:full` (E2E, bundle/asset budgets, passive-listener audit), `verify:gate`, `dep-audit`, `report-check` (no P1–P3 reports exist to check).

## P3 findings (verified against git, not reports)

- **F1** STATUS previously claimed `tag: verified/P2` and "G2 passed". Neither exists (tags: `verified/P0` only; no G2 evidence).
- **F2** No P3 completion reports. The only P2 report (`tasks/P2/P2-T1.report.md`) names files/deps that do not exist (`react-router-dom`, `src/WorldPlaceholder.tsx`) — it is not evidence.
- **F3** `bd226aa "P3: ..."` is a single phase commit (format deviation: should be `P<n>-T<id>: ...`), and it predates the P3 contracts (contracts are untracked).
- **F4** **P3-T3 not delivered:** no `src/input/**`, `stations.json`, registry, or navigate hook. `worldStore.cameraTarget` is set but never consumed by `WorldScene`; station select only opens a panel.
- **F5** Visible mojibake in shipped UI: `src/app/WorldView.tsx` (`GITHUB ???`, `LINKEDIN ???`, `degree} ???`). Comment mojibake in `WorldScene.tsx`.
- **F6** `opencode.jsonc` (Product-Owner-only) modified in working tree: model `opencode/big-pickle` → `freellmapi/auto`, comment mojibake. Unknown provenance. **Not staged or committed by orchestrator.**
- **F7** Stray untracked `ksP3<private-use>.md` at repo root is captured `git diff` output (shell redirection artifact).
- **F8** P3 contracts referenced non-existent deps/files (`gsap`, `react-router-dom`, `three-stdlib`, `Renderer.tsx`, `CameraRig.tsx`) — not executable as written.

## Blockers

- **B2 [open, owner action]** 22 `__PLACEHOLDER__` values in `content/`. Must be resolved before G-final/deploy.
- **B3 [accepted, owner decision]** Dev-only vitest/vite advisories; production deps clean. Gate criterion reworded by Owner (Option B).
- **B6 [reopened]** `opencode.jsonc` modified again in the working tree. Owner must confirm provenance; orchestrator will not commit it.
- **B8 [open, decision]** **P3 tag withheld.** `verified/P3` requires reports + `verify:full` + evidence manifest + reviewer PASS + owner approval. None exist. Options: (a) close P3 out properly, or (b) Owner waives the gate in writing.
- **B9 [open, folded into P4]** P3-T3 interaction pipeline missing; camera transitions + input deferred to P4 (P4-T1…T4).
- **B10 [open, owner action]** Confirm deletion of stray `ksP3<private-use>.md`; decide whether to commit `docs/evidence/P0-T6/**`.

## Task ledger — P3

| Task | Agent | Status | Notes |
|------|-------|--------|-------|
| P3-T1 | world-engineer | **integrated (code)** | Renderer/scene/tiers live in `WorldScene`/`QualityTier`; no report |
| P3-T2 | world-engineer | **integrated (code)** | `HubPlatform` + `Station` only; no `StationPort`/`Hotspot`; no report |
| P3-T3 | world-engineer | **NOT DELIVERED** | Registry/navigate/reduced-motion guard absent; superseded by P4 |

## Task ledger — P4

| Task | Agent | Status | Notes |
|------|-------|--------|-------|
| P4-T0 | world-engineer | **launched** | Shared intent/event contract extension (`src/contracts/types.ts`) |
| P4-T1 | world-engineer | ready (blocked by T0) | Input action bus + keyboard adapter |
| P4-T2 | world-engineer | ready (blocked by T0) | Camera rig + station transitions |
| P4-T3 | frontend-engineer | ready (blocked by T1) | UI wiring: Esc / M / ? / focus / aria-live + mojibake fix |
| P4-T4 | world-engineer | ready (blocked by T2) | WASD locomotion + mobile scroll navigation |
| P4-T5 | qa-engineer | ready (blocked by T1–T4) | Interaction E2E + P4 evidence |

## Verification-tooling caveat (still true)

`vite.config.ts:26` collects only `src/**/*.test.{ts,tsx}`. Tests under `tests/**` and `scripts/**` never run in `npm run test`. P4 contracts therefore require **colocated `src/**` tests**.

## Recent activity

- `bd226aa` P3 integrated (code) — scene renders; verify:fast green on 2026-12-05
- P3 gate **not** run; `verified/P3` withheld (B8)
- P4 contracts authored; P4-T0 launched
