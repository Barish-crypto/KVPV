# KVPV V1 — Codebase Audit (2026-12-30, build `c44ca47fb001`)

Canonical runtime source: `esm/modules/*.mjs` (120 modules, 119 initialized + 1 on-demand `09-boss-unified.js`, 77,926 lines by `wc -l esm/modules/*`; 78,046 by line-split counting that adds a trailing empty line per file). Generated artifacts (`KVPV_V1_FULL.js`, `KVPV_FULL_THIEN_QUAN.js`, `KVPV_PB_BOSS_DAILY.js`, `KVPV_V1_ESM.js`, `KVPV_SCAN_LIVE_PATCH.js`, `MANIFEST.json`, `edge-addon/core.js`, `android/`) are rebuilt, never hand-edited. `src/` is a legacy snapshot; `docs/client-architecture.md` and sibling lane docs are historical snapshots (see banners).

## Hard gates (do not change without explicit user authorization)

- Game client casts skills natively: no `selectSkill()` / `combat()` senders, combo/Skill Package/cast-stall, companion cast, PvP cast, or module 92 recursive cast (`AGENTS.md:7-11`, `.cursor/rules/singularity.mdc`).
- Position duty: 305 in Thiên Quan / Linh Lung / Phù Văn, 310 ordinary maps (`09-range-keeper310.mjs`).
- `allowKNB=false`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, `PLAYER_ASK_AT`, `01.safeContext()`, `exit(reason)`, one window = one sender, lanes `player|companion|movement|manual`.
- Unbounded TQ stay latch (`62-event-priority.mjs:340-355`, user "không giới hạn" 2026-12-30): once verified inside TQ with `KVPV_TQ_AUTO_CONTROL.requested===true`, `tqStay()` stays true through death-respawn / common-scene transitions until TQ auto is stopped; `canYield`/`enterOpening`/`tick` and `03-daily-core` bossnhom/timed-event dispatch all honor it (`tqStayLatched` exposed in status).
- Validation gate: `npm run build` (includes the deterministic discipline gate in `build.cjs:147-225`) + read-only scans. `npm test`, scenario checks, `live/verify.cjs`, browser/game require explicit authorization. `.git/hooks/post-commit` auto-pushes `main` in the background; tags are not auto-pushed (publish explicitly).

## Feature map — 3 giant modules (extraction units, 29.3% of LOC)

| Module | Lines | Banner / TOC | Feature groups (existing named banners) |
|---|---:|---|---|
| `01-red-dot-module.mjs` | 9,217 | 29 `/* ---- ... ---- */` banners | Catalog + bus + learner; watchdog; blocked retry queue; context gates (`safeContext`, `smeltContext`); Tiên Phủ; weapon/appearance illusion; treasure/free claims; Cổ Bảo/Thiên Kiếp; marriage; Phúc Oa; mail; tu luyện; Ngự Thú/Linh Thú; battlefield/Tomb; bag item use; smelt ACK + compose; Thần Thú/Ma Thần/SVIP; priority queue + pending ACK + tick; stop/start/register; Adventure; `redDots`/`rwGate`/`remainingWork` |
| `08-range-evidence.mjs` | 7,808 | TOC at `08-range-evidence.mjs:31-35`, 13 banners | `[1]` helper · `[2]` pure exports · `[3]` CFG/ring 310 · `[4]` ST (UCB, rotation, TH calibration, native dispatch, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, hotkey/cast path) · `[5]` native bind/unbind · `[6]` stall watchdog · `[7]` tick · `[8]` status · `[9]` recoverFarRing/centreTapTick/stop · `[10]` public API |
| `03-daily-core.mjs` | 5,866 | TOC at `03-daily-core.mjs:7-13`, 35 banners | Tự Vượt · Vinh Dự · Tranh Bá Đỉnh Cao · Tụ La 27 · Đạo Nguyên · timeline/sự kiện · Tiên Tôn · Luyện đồ 25 · Hồng Hoang · Tiên Duyên 925 · Thủy Tinh · Tổ đội/sao · Ghép trang bị · Tuyệt Học · job dispatch/follow/tick · `remainingWork` · `status` |

Giant function ratchet (`build.cjs:217-224`): 5 functions >420 lines remain frozen as extraction units; any new >420-line function fails the build. `11-auto-tianquan.mjs:autoVuotTick` was reduced 424 → 373 lines by extracting the 54-line `autoVuotPendingEntry` (byte-identical body, zero `return` coupling) and removed from the baseline.

R5 measurement (read-only, brace-matched line counts; `maxReturnFreeRun` = longest run without `return`, which upper-bounds any byte-identical extraction):

| Function | Lines | Needs ≥ | maxReturnFreeRun | Verdict |
|---|---:|---:|---:|---|
| `01-red-dot-module.mjs:6042 installSmeltAckEvents` | 959 | 539 | 952 | Flat 950-line registration list with only 4 `return` (wrapper only), but the bulk has **no feature banners** — splitting it into arbitrary numbered chunks would satisfy the line metric while degrading naming, so deliberately not split |
| `08-range-evidence.mjs:5984 tick` | 677 | 257 | 69 | Stateful hot tick, `return` every ~69 lines — no safe extraction |
| `22-confirm-popups.mjs:278 tick` | 531 | 111 | 379 | Has a 379-line return-free run, but it is a stateful popup-dispatch sequence with no named feature boundary — needs explicit approval + live verification |
| `08-range-evidence.mjs:3280 mapSkillSweep` | 514 | 94 | 107 | Policy-owned sweep (`MAP_SKILL_SWEEP(_COMMIT)`) — touching it needs explicit approval |
| `08-range-evidence.mjs:5259 bind` | 467 | 47 | 73 | Nested native-hook installer, 20+ `return`s inside closures — no safe extraction |

No remaining frozen function has a byte-identical, zero-`return`, feature-named extraction unit comparable to `autoVuotPendingEntry`; R5 stops here rather than manufacture a risky split.

## Measured release gates (`kvpv-release-scan.cjs --json`, 2026-12-30)

| Category | Status | Evidence |
|---|---|---|
| source-integrity | PASS | 120 declared = 120 on disk, 119 initialized |
| artifact-integrity | PASS | 7 artifacts atomic, `MANIFEST.json` sha256 matches FULL & ESM; 3 FULL aliases byte-identical |
| atomicity | scan FAIL (by design), build path verified | `build-edge-addon.cjs` no longer writes `edge-addon/manifest.json` at all (dead RSA bootstrap removed); `addonMutatesTrackedManifest=false`. Remaining scan issue is `.bak` deleted on success — recovery is `git checkout -- <artifact>`, intentionally not leaving untracked `.bak` files |
| determinism | FAIL (accepted policy) | `esbuild` pinned `0.28.2`, repeat builds identical; `rust-toolchain.toml` stays `channel="stable"` because only `stable-x86_64-pc-windows-msvc` is installed (`rustc 1.99.1`) and pinning `1.99.1` would force a rustup download in offline scratch builds; `MANIFEST.json.rustc` records the effective compiler. The 3 `Date.now()` hits (`build.cjs:24,46`, `live/desktop-controls.cjs:185`) are lock token/staleness only, not `buildId` inputs — weakening locks to satisfy the coarse scanner heuristic is rejected |
| traceability | FAIL | `MANIFEST.json` now carries `baseCommit` + `rustc`; Android regenerated in sync with `c44ca47fb001`; annotated tag `kvpv-v1-74097b7b12cb` → commit `c5bc6aa2` (previous build) **published** to `origin` (user authorization 2026-12-30 09:00). Only remaining scan issue: Android is built out-of-band and nothing enforces its sync |
| authorization | PASS | no deploy/publish/tag script; post-commit hook auto-pushes `main` only, tags require explicit `git push origin <tag>` |
| runtime-behaviour | BLOCKED | `new vm.Script()` parses only; no oracle in the tree; live tab needs explicit authorization |

## Contract `stop() with timers` classification (9 candidates, source review only)

`kvpv-review-scan.cjs:159` requires literal `function stop(`; method shorthand and named teardown functions are false positives. Confirmed by reading each module:

| Module | Verdict | Evidence |
|---|---|---|
| `02-scene.mjs` | false positive | `stop()` at `02-scene.mjs:3132` |
| `11-auto-tianquan.mjs` | false positive | `stop()` at `11-auto-tianquan.mjs:1694` calls `stopTimer()` |
| `13-transform-skills.mjs` | false positive | `stop()` at `13-transform-skills.mjs:280` clears `timer` |
| `17-linh-lung-th.mjs` | false positive | `stop(teardown)` at `17-linh-lung-th.mjs:189` calls `stopTimer()` |
| `58-idle-daily.mjs` | false positive | `stopWatcher()` at `58-idle-daily.mjs:30` clears `timer`; exported as `stop` at `58-idle-daily.mjs:45` |
| `00-skill-pacing.mjs` | false positive | `maStopOrbit()` at `00-skill-pacing.mjs:786` clears `orbit.timer`; exported as `stop` at `00-skill-pacing.mjs:994` |
| `43-context-brain.mjs` | false positive | `stopAutoPve()` at `43-context-brain.mjs:162` clears `autoPve.timer`/`initTimer`; `debugStop()` at `43-context-brain.mjs:2815` calls `debugRelayTeardown()` |
| `00-learning.mjs` | genuine P3 | `saveTimer=setTimeout` at `00-learning.mjs:1056` (self-nulling one-shot); `brainTimer=setInterval(...,60000)` at `00-learning.mjs:1100` with no clear/stop path — session-lifetime daemon, unref'd |
| `16-phu-van-th.mjs` | genuine P3 | `applyRetryTimer=schedule(retryApply,500)` at `16-phu-van-th.mjs:44` inside a poll until Phù Văn entry, no clear/stop path |

Both genuine items are P3 (no cast/scene/disconnect impact) and adding an uncalled `stop()` would be dead machinery under the minimal-code policy; they stay documented as accepted session-lifetime timers. `contract 9` is therefore **7 scanner false positives + 2 accepted P3**, not 9 missing teardowns.

## R1 — read-only console evidence (2026-12-30 08:58 local, no browser/game interaction)

Last 800 lines of `.kvpv-live/console.jsonl` (window 07:53:47–08:58:29 local, single `tabId=1013971899`): **0** stale pre-`f3238355` fingerprints (`[V8.6.6]`, `[TQ SMART112]`, `[TQ114..119]`, `[BOSS921]`, `[TU VUOT V3.3]`, `HITRUN`), **0** `[KVPV SCENE-EXIT]`, **0** `FAR-STAGE-EXIT`; **322** `[KVPV CONTEXT]` + **65** `[KVPV ATTR]` from `KVPV_LIVE_FULL.js`; **9** `[KVPV DEATH]` + **20** `重置死亡状态` + **24** `ReqEnterScene 0 1` → the observed exits are client death-respawn, not extension-requested. Conclusion: single current runtime, no manual F5 needed at this checkpoint. This is read-only log evidence, **not** a live-behaviour verification.

## Manual verification protocol (proposal — not executed)

Run only when the user authorizes live verification. All checks are read-only against `.kvpv-live/console.jsonl` and the game tab; never inject extra code.

1. **Build identity:** compare `MANIFEST.json.buildId` with `window.__KVPV_BUNDLE_BUILD` in console and `edge-addon` popup stamp; `KVPV_V1_FULL.js` sha256 must match `MANIFEST.json.sha256`.
2. **Single runtime:** confirm no stale pre-`f3238355` fingerprints (`[TQ SMART112]`, `[TQ114..119]`, `[BOSS921]`, `[V8.6.6]`, `[TU VUOT V3.3]`, `[HITRUN...]`) in recent console lines; if present, F5 the game tab (or reload extension/GPM browser).
3. **No unintended exits:** during Thiên Quan, expect 0 `[KVPV SCENE-EXIT]`, 0 `FAR-STAGE-EXIT`, 0 `[KVPV FREEZE]`, and no `ReqEnterScene 0 1` loop while boss alive; `重置死亡状态 0` within ~100 ms of an exit denotes client death-reset, not extension-requested exit.
4. **Position & cast:** character holds ring 305 in TQ/Linh Lung/Phù Văn (310 ordinary maps), native client casts skills, 0 `[KVPV INIT]` errors in `window.KVPV_INIT_ERRORS`.
5. **Tooling:** `npm run monitor` → `http://127.0.0.1:3939` loads with embedded token; `node live/doctor.cjs` (read-only) reports bundle sha OK; bridge `/api/health` requires bearer token and returns 403 without it.

## Open debt deliberately not touched

- `O2.3` state invariants for `T.pending` / `T.blocked` / `S.session` (415 ACK-state sites in `01-red-dot-module.mjs`; runtime assert without live verification is unsafe).
- `O2.1` 7 intentional multi-writer globals (guarded fallback stubs, adaptive governor, cross-sender save/restore pacing) — ratcheted in `build.cjs:155-175`.
- `O3.3` 11 duplicate groups / 1,905 chars (0.042%) — dedup would add a shared util module or change ownership, both forbidden by minimal-code / single-owner precedence.
- **Pruning ledger (R6 read-only reference audit, no deletion):** `src/` does not exist on disk (stale `AGENTS.md` mentions removed); `prototype/` 29 files / 271,961 B — **KEEP**: `tests/logic/data-event-adapters.test.mjs` and `tests/logic/data-progress-ledger.test.mjs` import directly from `../../prototype/lane17-data/{event-adapters,progress-ledger}.mjs`, and `docs/lane10-ux/*` + `docs/lane17-data.md` reference it; `tests/` 2,730 files / 3,989,423 B — **KEEP** (test surface; CI does not run `npm test` today, see `.github/workflows/ci.yml`, but deleting it destroys the manual verification harness); 3 FULL aliases are generated by design in one atomic write (`build.cjs:376-385`, untracked/ignored, byte-identical) — **KEEP**; `android/KVPV_ANDROID.user.js` + `.zip` 7,944,206 B — **KEEP** (regenerated in sync with `c44ca47fb001`, CI runs `node build-android.cjs` at `.github/workflows/ci.yml:100-110`). Net safe automatic deletion: **0 targets**.
