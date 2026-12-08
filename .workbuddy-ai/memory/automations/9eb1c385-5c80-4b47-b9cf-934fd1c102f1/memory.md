# Automation memory — KVPV one-improvement-per-run

## 2026-12-08 (run 1)
- Baseline: HEAD `385ae65c`, tree clean. Hook `.git/hooks/post-commit` auto-pushes branch + tags.
- Ran orchestrator workflow: baseline audit → pattern scan (`status()/learnedBasics()/...` inside `.sort/.filter/.map/.some/.find`) on 00-far-scope, 00-thienquan-scope, 02-scene, 06-range, 09-combat-engine, 09-modes, 11-auto-tianquan, 19-account-features, 44-red-navigator, 50-companion-combat, 58-idle-daily → **0 hits** (pattern already exhausted by earlier runs).
- Chose one improvement: `esm/modules/03-timeline.mjs:227 occurrences()` recomputed the -1/0/+1 day Date objects and ISO day string per registered slot (32 slots x 3 = 192 Date + 96 ISO strings) for only 3 distinct values. Hoisted to 3 precomputed entries.
- Build `9babe9fadb0f` (ESM `51328fd4b42d`, android same). Commit `e322b5e0`.
- Push state: origin/main still at `6e5bf813` (2026-12-05); HEAD 177 commits ahead → auto-push is NOT landing. Report honestly each run.
- Still open / not approved: `02-scene.conflict()` calls `KVPV_FAR_SCOPE.status()` twice (`:489`, `:498`); `09-combat-engine` calls `isValidRange()` at `:314` and `:341` inside one synchronous tick (second is provably redundant but it is a range gate → needs user approval); `09-combat-engine:373/377` computes the identical `.filter()` twice on the transform path; `06-range:138` allocates a 3-element array literal per `isValidRange()` hook call.

## 2026-12-08 (run 2)
- Baseline: HEAD `a6fcf032`, tree clean. Auto-push now lands: remote main was exactly HEAD after the commit (`git ls-remote`).
- Pattern scan (same-line duplicate `__getKVPVn().status()/inside()/hold()` inside one line, all modules): 0 hits. Then audited `.sort()` comparators outside `04-engine` → found the real class: expensive helper called inside a comparator.
- Chosen: `esm/modules/08-range-evidence.mjs:1340` (`strongestThGapBasic`) and `:1297` (`cosmicRank`) recomputed `apexRobustDamage`/`cosmicScore` twice per comparison; each call allocates 3 arrays (`filter`/`slice`/`reduce`) + a nested `sort` (`:1113-1122`). Fixed by precomputing `Map<id,score>` once per row before `sort`. Same root cause, one improvement.
- Build `d6164e8b3edb` (V1 + ESM + Android). Commit `5c7205f6`, pushed by hook.
- Lesson for next runs: the `status()/learnedBasics()`-in-loop pattern is exhausted; the productive class now is "pure helper with array allocation called inside a sort comparator" (look for `apex*`, `score`, `rank`, `cost` helpers in comparators) and repeated `basicRotation()`/`learnedBasics()` rebuilds inside `status()` objects (e.g. `08-range-evidence:5059` still calls `strongestThGapBasic()` on every `status()`).
- Still open: `02-scene.conflict()` double `KVPV_FAR_SCOPE.status()`; `09-combat-engine:314/341` double `isValidRange()` (range gate → approval); `09-combat-engine:373/377` double `.filter()` (transform path only); `06-range:138` 3-element array literal per native hook call; `08-range-evidence:5059` `strongestThGapBasic()` inside `status()`.

## 2026-12-08 (run 3)
- Baseline: HEAD `018bb17c`, tree clean, `origin/main...HEAD` = 0/0.
- Pattern scan this run: `.sort(` comparators outside 04-engine (0 new), `basicRotation()/learnedBasics()/skillNames()` per-row in `.filter/.map/.some/.find` across all modules → exactly 1 hit: `08-range-evidence.mjs:4016`.
- Chosen: `08-range-evidence:4016` (basicOnly selector branch) called `basicRotation()[0]` inside the filter callback ⇒ one full `learnedBasics()` chain per native row. Hoisted to `primaryBasic` before the filter.
- Build `5753f3cdd378` (ESM `dfe6430eb86f`, Android same). Commit `5f2316b8`, hook pushed, remote main = HEAD.
- Note: the per-row `basicRotation()` class is now exhausted (only 4016 existed). Next productive classes: (a) `06-range.mjs:124/138` constant array literals inside the native `isValidRange` hook; (b) `09-combat-engine.mjs:338` `ring(target)` re-resolves `KVPV_FAR_SCOPE.status()` because `scope` is not passed; (c) `08-range-evidence:3905` `primaryBasicId()` per-row when `rotation.length===0`.
- User follow-up in the same session: "sửa lại tuyệt học trước" — ambiguous (policy revert vs bug); asked for clarification, no code change made for it.
- Follow-up resolved in the same session: user chose "đảo lại: TH cast trước" ⇒ `08-range-evidence.mjs:772` `towerBasicFirst:false` (weave), comment updated, build `771a842a0022`, commit `93e5c701`, pushed. This is a policy flip, not a perf change — do not revert it without a new explicit user order.

## 2026-12-08 (run 4, PvP dodge follow-up chain)
- Baseline HEAD `6dea6abd`, tree clean, remote == local.
- User chain this session (not perf work): "tất cả chỗ nào có pk pvp đều phải né" → 76 default on, 78 arms observer, 80/81 import+arm (`edc97f1b7ffa`); "dùng skill này để chỉnh né" x2 → camp-war band 650 + TH may interrupt a plain walk (`8e65e89edb39`), then listen to every enemy role in a camp war (`d9f58694212c`); "gán vào gói skill phafafn này" → bind dodge policy into `KVPV_SKILL_PACKAGE` (`fcc40954`, build `4c5147a448a4`).
- The package binding: `packageRuntime.dodgeBasic` → `autoSkills` → `P.dodgeBasic`; `packageDrift().dodgeBasic` (false when 75 not loaded, so `packageAuto` cannot loop); `applySkillPackage()` → `setDodgeBasic()`; `configure({dodgeBasic})`; `status().applied.pvpDodge`. Also fixed `75.start()` resetting `S.dodgeBasic=true` on every arena arm (now only when `opts.dodgeBasic` is passed) — without that the package policy was erased seconds after apply.
- Lesson: when a module's `start(opts)` unconditionally writes a policy flag, any package-level `configure` for that flag is silently undone by every re-arm. Check `start()` write-set before claiming a setting is package-owned.
- Still open (unchanged): `02-scene.conflict()` double `KVPV_FAR_SCOPE.status()`; `09-combat-engine:314/341` double `isValidRange()` (range gate → approval); `09:373/377` double `.filter()`; `06-range:138` array literal per native hook; `08:3905` `primaryBasicId()` per row; `08:5059` `strongestThGapBasic()` inside `status()`. Movement contention between 75 and 78/80/81 still unmeasured (needs live run, not authorized).

## 2026-12-09 (run 5, pet cast speed)
- Baseline HEAD `346703a2`, tree clean, remote == local. Task: "pet cast thường nhanh, skill pet native cooldown".
- Root cause found in `50-companion-combat.mjs`: one lane gap (`petMinGapMs=200`) throttled *every* pet cast including basic 8012, and `cooldownWaitMs()` had no lane argument so a pet skill not in `COMPANION_CD_MS` got `cd=0` (asked on every 1 ms scan) while 8012 got `200×0.05=10 ms`.
- Fix (one file): `rate.petBasicGapMs:100` (also in the 3 package rate literals + `configure` validation), `rateAllow(key,burst,id)` picks that gap only for the pet basic, `cooldownWaitMs(id,lane)` returns 0 for the pet basic and `scale=1` (native) for pet skills, `rotatePetBasicSkill()` now records `nativeDuration[row[2]]` for every pet row in a single allocation-free pass. `status().petBasic{gapMs,cooldownMs,casts,backoffMs,lastId}` added.
- Build `6419d1419c71` (ESM `ba343fb418e2`, Android same). Commit `a94bca97`, hook pushed, remote main = HEAD (`0 0`). Source-review only — no live measurement (not authorized).
- Lesson: `rate.backoffMs` (+30/reject, −5/accept, cap 300) is the built-in self-tuning mechanism; prefer lowering a gap and letting backoff find the floor over hard-coding a "safe" value.
- Still open: unchanged list from run 4, plus the known asymmetry `08:2652` TH raw mean vs `:2657` basic robust (needs approval, it is an arbitration rule).
