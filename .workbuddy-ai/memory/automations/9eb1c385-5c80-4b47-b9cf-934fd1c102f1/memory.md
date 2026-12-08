# Automation memory — KVPV one-improvement-per-run

## 2026-12-08 (run 1)
- Baseline: HEAD `385ae65c`, tree clean. Hook `.git/hooks/post-commit` auto-pushes branch + tags.
- Ran orchestrator workflow: baseline audit → pattern scan (`status()/learnedBasics()/...` inside `.sort/.filter/.map/.some/.find`) on 00-far-scope, 00-thienquan-scope, 02-scene, 06-range, 09-combat-engine, 09-modes, 11-auto-tianquan, 19-account-features, 44-red-navigator, 50-companion-combat, 58-idle-daily → **0 hits** (pattern already exhausted by earlier runs).
- Chose one improvement: `esm/modules/03-timeline.mjs:227 occurrences()` recomputed the -1/0/+1 day Date objects and ISO day string per registered slot (32 slots x 3 = 192 Date + 96 ISO strings) for only 3 distinct values. Hoisted to 3 precomputed entries.
- Build `9babe9fadb0f` (ESM `51328fd4b42d`, android same). Commit `e322b5e0`.
- Push state: origin/main still at `6e5bf813` (2026-12-05); HEAD 177 commits ahead → auto-push is NOT landing. Report honestly each run.
- Still open / not approved: `02-scene.conflict()` calls `KVPV_FAR_SCOPE.status()` twice (`:489`, `:498`); `09-combat-engine` calls `isValidRange()` at `:314` and `:341` inside one synchronous tick (second is provably redundant but it is a range gate → needs user approval); `09-combat-engine:373/377` computes the identical `.filter()` twice on the transform path; `06-range:138` allocates a 3-element array literal per `isValidRange()` hook call.
