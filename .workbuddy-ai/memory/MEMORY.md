# KVPV Memory
Daily log `.workbuddy-ai/memory/YYYY-MM-DD.md` (append-only). Durable invariants only.

## Build/runtime
- Source `esm/modules/*.mjs`; build→FULL/ESM/MANIFEST + Android; `src/` snapshot; extension loads FULL.
- Host rebuilds ~150ms: declare before use, `receive()` try/catch, `__safeInit`, errors in `KVPV_INIT_ERRORS`; never `delete window.KVPV_*`; `stop()` clears timers only. Force-all `04-engine` before `05-event-manager`.
- No console paste of 3.7MB patch; use extension/F5. Native: queued writes + heartbeat; reload extension after `edge-addon/*` edits.
- Stale actor: one 60s reload keyed `sessionId|actor|reason`; only `contextActors.ready` actionable.

## Policy/arbitration
- No KNB/fee/GM/forced holy proc; `allowKNB=false`. Keep `MAP_SKILL_SWEEP(_COMMIT)`, `GAP_SKILL_RETREAT`, `PLAYER_ASK_AT`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`. Host defaults 97 ON; saved `false` wins.
- `KVPV_SCENE_ENTRY_GUARD` wraps `rqEtScene`, NO blanket rejection: block only explicit `lock()` or settled far ring (inside far-ring + mode OFF + TH300 stopped); unlock/expiry/resume frees; exit `0` + same-map allowed. Beast 48 locks only during 3h cooldown.
- Combat lanes `player|companion|movement`; win movement lane before mover/speed; `forceClaim()` emergency-only. Watchdog repairs `waiting_ready_skill_thuong_or_tuyet_hoc`/`combat_dispatch_wait`. TH300 start always `HITRUN_AUTO.rearm()`.

## Combat/movement
- One skill package `W.KVPV_SKILL_PACKAGE.applyToScope()` from `50-companion-combat`; no alternates. `KVPV_ASK_GAP_MS=100`, TH 12 basics AND 5000ms.
- Self-invincibility `90` learned skills, `hpPct=35`, skip self-target >35% in TQ/LL/PV. Budgets main 12/s, clone 5/s, Thần Thú 4/2@15ms.
- `84-basic310`/`71` claim movement before move/boost. `KVPV_TH300.recoverFarRing()` last resort: one 306/307 radial `moveTo` off-band or `fastCast()` on band; rearm retries 600ms. Watchdog runs from physical scope with mode OFF.
- Band 300..310, TQ 306, LL/PV 307, stand still; radial recovery 1500ms/eps .001. `09-range-keeper310` never withdraws in `ringRecovery()`; stall <0.5/1200ms → bounded radial retry. Profiles 306/307 @75ms.
- `reacquireFarTarget()` `selectTar(1,-1)` ≤1/s, no steal; key includes boss `occ/id`; release HitRun before reselect; target-id change = clean handoff. No-cast watchdog 4s/5s repairs target/TH300/HitRun/package.

## Features/dashboard
- TQ focus OFF default; ON blocks LL/PV auto-entry. Beast `23`: scene 48 (3 bosses/3h + cooldown lock), 49 quests, Long Phách 60s; Phượng Huyết live red-dot gate.
- Linh Lung 922 guard 5s on real mismatch only; `fighting` = `scope_ok`. Router physical key; `already_entered` skips until map change/force.
- Standalone `dashboard/server.cjs` (127.0.0.1:8765), not extension UI. `Chỉ TQ` = 12 modules + `scopeLock:'THIEN_QUAN'`; keep `50/07-th300/09-combat/09-range310/84-basic310/11-auto-tq/62-event-priority`; `Bật hết` = 97/97 + ALL. `Tất acc` = `actor:'*'`; `72` must accept `scopeLock`; `09-modes` refuses non-TQ.
