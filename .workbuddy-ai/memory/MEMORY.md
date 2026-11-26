# KVPV Memory
Daily details: `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only). Only durable invariants here.

## Build / safety
- Truth is `esm/modules/*.mjs`; `npm run build` -> FULL/ESM/MANIFEST; `build-android.cjs` -> Android. `src/` is a snapshot; extension loads FULL. Build ID is deterministic.
- Host rebuilds ~150ms after watched saves: declare before use, `receive()` in try/catch, boot via `__safeInit`, errors in `window.KVPV_INIT_ERRORS`. Never `delete window.KVPV_*`; `stop()` clears timers only.
- Hard policy: no KNB / fee / GM / forced holy proc; keep `allowKNB=false`, gates `MAP_SKILL_SWEEP(_COMMIT)`, `GAP_SKILL_RETREAT`, `PLAYER_ASK_AT`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`.
- Keep `modeStopping` + `thStopping` latches. Module `72` must `pendingModules.push(file);continue;`. Keep `40/55` idle stubs; self-heal `43.resetProfile()`, `12.resetAdaptive()`.

## Combat
- `KVPV_ASK_GAP_MS=100` default (clamp 1..5000). TH policy: 12 basics AND 5000ms. PvP pools separate. 5 candidates per ask, pacer 75ms, `round_robin|damage_first`.
- Visual tween `1e9` (`false` -> 99); skip move/idle/death/attack animations. Auto burst off; manual burst `burstThGapMs=1500`, never bypass TH policy. `08.animationCall()` legacy fallback must declare `scope/inTower/inTQ`; losing them throws on all three far rings when global visual is disabled.
- Server owns boss immortality; never fake it. Self-invincibility `90` uses learned skills only. Keep profile `hpPct=35` (never 99): a high threshold makes `90` re-select self every poll and steals the far-ring boss target. In TQ/LL/PV combat modes `90` skips self-target casts above 35% HP; genuine low HP and manual `request()` still work.
- Companion budgets: main 12/s, clone 5/s, castsPerPoll 2/1, minGap 0, Thần Thú 4/2 @15ms; player ~10/s. Explicit `companionRole` wins. `farSupport:true` skips native range only after verified target. Skill package `.31` auto-adds Ma Thần + Biến Thân, restores the tower Tuyệt Học gate, keeps tower jump opt-in.
- Catalog: 8006 jump is opt-in everywhere, including both towers; no auto-enable that can break the fixed ring. 5611-5614 = Phúc Oa, 7701-7712 = Thần Thú.

## Movement / events
- `serverMs()` uses `_Sa.svrTime`. Entry `62`: 100ms poll, ACK must be real scene change, retry 0.8->5s, soft 120, only `event_window_closed` stops.
- Move-attack 200ms / arc 12deg needs lease; yields to `08/09/84/12/85/23`, never PvP.
- Far-ring cast band 300..310; exact goals TQ `306`, Linh Lung / Phù Văn `307` via `goalFor`. Melee 220..260 / 240 is opt-in `configure({enabled:false})`. All three stand still; `08` radial recovery 1500ms, epsilon .001, cast via `tqCastBand()` not native 250 range. `09-modes` also drops every native inward waypoint while on band, even when `ringRecovery()` is armed; only radial/outward correction to the exact goal passes. If the native boss target is lost, `09-modes.reacquireFarTarget()` calls `selectTar(1,-1)` at most once/second on all three scopes; never steal a valid target. On a floor/wave generation change, force one native re-select per key even if loose scope eligibility still passes; `08.eligible()` must delegate to `KVPV_FAR_SCOPE.eligible()` instead of comparing a target's `occ` with itself.
- After a wave/floor change a leftover `type=1` monster is invalid unless `KVPV_FAR_SCOPE.eligible()` accepts it; reselect on eligibility failure (not on a live-monster heuristic). Tower/TQ HitRun rearms after 3s when the same boss/wave key exists but the owner is not `FIGHT`; `lastTqRetryAt` resets on scope change, stop, and arm. Standing still on the ring must still call `fastCast(r)`; never return before casting just because exact-goal epsilon missed. Bounded `09` no-cast watchdog (4s window / 5s cooldown) recovers a stopped controller while preserving actor/dead/UI/event/manual/hidden gates. Recovery must be direct: reselect native target, restart `KVPV_TH300.start('SCAN')` or `repairPolling()`, start `KVPV_HITRUN1`/`HITRUN_AUTO` when needed, then sync; never rely only on handoff helpers that can be blocked by their own 3s cooldown. `farWatchdog.lastReason` reports the recovery actions. `ring_recovery_in_progress` must be distance-progress gated: after 1200ms with <0.5 change, stop the mover and re-issue the radial waypoint (bounded retries), otherwise the actor can idle outside 300..310 forever. A stopped HitRun keeps its old `bossId`; stop it before restarting or it safety-stops again on "Boss target lost".
- Boss dodge: native `combat()` -> `1039`, impact `1012` marker `skillId*10000`; learn delay, V12 single owner, cooldown 1600ms, lead 330ms, `stop()` disables. Server stays authority.

## Features
- Ma Thần `09/13/79`: all maps; `79` budget 4/cycle, doneKey 1m; `13` gate 1500ms.
- TQ focus is OFF by default; ON blocks Linh Lung/Phù Văn auto-entry, but `KVPV_FAR_SCOPE.status()` still reports the physical tower scope; restore entry with `KVPV_TQ_FOCUS.configure({enabled:false})`. Three TQ waves auto-press via `KVPV_TQ_AUTO_CONTROL`, and `enterFromCommon()` can set native stage-auto from a common scene with the same wave/event/manual/lease gates. `KVPV_EVENT_PRIORITY.hold()` returns an object or null — always test truthiness, never `===true`. Automatic event holds defer only inside Linh Lung / Phù Văn / Trừ Tiên / Expedition; Thiên Quan keeps its original event-yield path because deferring it hid the hold from `11-auto-tianquan` and let stage-auto press.
- Xianfu furnace: red dot 78, building 2, collectible `[2,3]`, `b[3]===0`, blocked retry 60s.
- Beast `23`: scene 48 infinite (3 bosses, 3h cycle), scene 49 floor-2 quests, Long Phách wait 60s. Linh Lung 922 guard 5s.
- `KVPV_MAP_TASK_ROUTER` lives in `31-map-task-radar`: physical map is the route key, three tower scopes delegate to `11/17/25` controllers, generic maps use registered handlers or safe sync of `29/31`. Always preserve event/manual/profile/actor/UI/death gates on first entry; after a route is acknowledged, same-key ticks skip all router gate checks (`already_entered`) until map changes or `force:true`. Only exception: a bounded 3s recovery re-arm (`same_key_rearm:`) calls the delegated controller directly when it stopped on its own, without re-running entry gates. No RPC/spend/lease.

## Telemetry
- Dashboard/reports/diagnostics/party relay/module `39` deleted; do not re-enable. Live bundle: `window.__KVPV_LIVE_BUILD`.
- Use `KVPV_UNIFIED29.timers(false)`, not `KVPV_V1.timers.status()`. Big wake gap + rising deferred callbacks = starvation.
- Focus features removed; keep keepAwake / idle 30s / pump 2s (max 3s), TweenJS unlimited, `01.setControls` drops obsolete controls.
