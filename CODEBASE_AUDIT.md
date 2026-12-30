# KVPV V1 — Codebase Audit (2026-12-30, build `3b6c79107acd`)

Canonical runtime source: `esm/modules/*.mjs` (120 modules, 119 initialized + 1 on-demand `09-boss-unified.js`, 78,046 lines). Generated artifacts (`KVPV_V1_FULL.js`, `KVPV_FULL_THIEN_QUAN.js`, `KVPV_PB_BOSS_DAILY.js`, `KVPV_V1_ESM.js`, `KVPV_SCAN_LIVE_PATCH.js`, `MANIFEST.json`, `edge-addon/core.js`, `android/`) are rebuilt, never hand-edited. `src/` is a legacy snapshot; `docs/client-architecture.md` and sibling lane docs are historical snapshots (see banners).

## Hard gates (do not change without explicit user authorization)

- Game client casts skills natively: no `selectSkill()` / `combat()` senders, combo/Skill Package/cast-stall, companion cast, PvP cast, or module 92 recursive cast (`AGENTS.md:7-11`, `.cursor/rules/singularity.mdc`).
- Position duty: 305 in Thiên Quan / Linh Lung / Phù Văn, 310 ordinary maps (`09-range-keeper310.mjs`).
- `allowKNB=false`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, `PLAYER_ASK_AT`, `01.safeContext()`, `exit(reason)`, one window = one sender, lanes `player|companion|movement|manual`.
- Validation gate: `npm run build` (includes the deterministic discipline gate in `build.cjs:147-225`) + read-only scans. `npm test`, scenario checks, `live/verify.cjs`, browser/game require explicit authorization. `.git/hooks/post-commit` auto-pushes `main` and tags in the background.

## Feature map — 3 giant modules (extraction units, 29.3% of LOC)

| Module | Lines | Banner / TOC | Feature groups (existing named banners) |
|---|---:|---|---|
| `01-red-dot-module.mjs` | 9,217 | 29 `/* ---- ... ---- */` banners | Catalog + bus + learner; watchdog; blocked retry queue; context gates (`safeContext`, `smeltContext`); Tiên Phủ; weapon/appearance illusion; treasure/free claims; Cổ Bảo/Thiên Kiếp; marriage; Phúc Oa; mail; tu luyện; Ngự Thú/Linh Thú; battlefield/Tomb; bag item use; smelt ACK + compose; Thần Thú/Ma Thần/SVIP; priority queue + pending ACK + tick; stop/start/register; Adventure; `redDots`/`rwGate`/`remainingWork` |
| `08-range-evidence.mjs` | 7,808 | TOC at `08-range-evidence.mjs:31-35`, 13 banners | `[1]` helper · `[2]` pure exports · `[3]` CFG/ring 310 · `[4]` ST (UCB, rotation, TH calibration, native dispatch, `GAP_SKILL_RETREAT`, `MAP_SKILL_SWEEP(_COMMIT)`, hotkey/cast path) · `[5]` native bind/unbind · `[6]` stall watchdog · `[7]` tick · `[8]` status · `[9]` recoverFarRing/centreTapTick/stop · `[10]` public API |
| `03-daily-core.mjs` | 5,866 | TOC at `03-daily-core.mjs:7-13`, 35 banners | Tự Vượt · Vinh Dự · Tranh Bá Đỉnh Cao · Tụ La 27 · Đạo Nguyên · timeline/sự kiện · Tiên Tôn · Luyện đồ 25 · Hồng Hoang · Tiên Duyên 925 · Thủy Tinh · Tổ đội/sao · Ghép trang bị · Tuyệt Học · job dispatch/follow/tick · `remainingWork` · `status` |

Giant function ratchet (`build.cjs:194-225`): 6 functions >420 lines are frozen as extraction units (`01-red-dot-module.mjs:6042 installSmeltAckEvents`, `08-range-evidence.mjs:5984 tick`, `22-confirm-popups.mjs:278 tick`, `08-range-evidence.mjs:3280 mapSkillSweep`, `08-range-evidence.mjs:5259 bind`, `11-auto-tianquan.mjs:1214 autoVuotTick`); any new >420-line function fails the build. Splitting them requires explicit approval.

## Measured release gates (`kvpv-release-scan.cjs --json`, 2026-12-30)

| Category | Status | Evidence |
|---|---|---|
| source-integrity | PASS | 120 declared = 120 on disk, 119 initialized |
| artifact-integrity | PASS | 7 artifacts atomic, `MANIFEST.json` sha256 matches FULL & ESM; 3 FULL aliases byte-identical |
| atomicity | scan FAIL (heuristic), build path verified | `build-edge-addon.cjs` RSA key bootstrap is now `require.main === module` only; `buildEdgeAddonCore()` has no writes. Scan still matches `writeFileSync(file` + `manifest.key` in the same file; `.bak` is deleted on success, recovery is git |
| determinism | FAIL | `esbuild` pinned `0.28.2`, repeat builds identical; `rust-toolchain.toml` stays `channel="stable"` (only `stable` installed, rustc 1.99.1) and `Date.now()` remains in lock staleness only, not in `buildId` inputs |
| traceability | FAIL | `MANIFEST.json` now carries `baseCommit` + `rustc`; Android regenerated in sync with `3b6c79107acd`; 0 git tags (creating a tag publishes via post-commit hook, so intentionally not created) |
| authorization | PASS | no deploy/publish/tag script; post-commit hook auto-pushes `main` + tags |
| runtime-behaviour | BLOCKED | `new vm.Script()` parses only; no oracle in the tree; live tab needs explicit authorization |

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
- **Pruning ledger (measured, not deleted):** `src/` does not exist on disk (legacy mention only in `AGENTS.md:17,41`); `prototype/` 29 files / 0.26 MB; `tests/` 2,730 files / 3.80 MB (CI gate); 3 FULL aliases are generated by design in one atomic write (`build.cjs:376-385`); `android/KVPV_ANDROID.user.js` + `.zip` (7.58 MB total) regenerated in sync with `3b6c79107acd`. Each candidate needs an explicit per-target decision before deletion.
