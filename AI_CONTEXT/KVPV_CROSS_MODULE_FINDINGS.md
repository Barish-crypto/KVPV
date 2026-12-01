# KVPV — Cross-Module Concurrency Findings

> Mode: **STRICT READ-ONLY**. No source file, dispatcher rule, timer, priority, lock or caller was modified.
>
> Objective: decide whether confirmed dispatcher weaknesses explain the observed multi-subsystem instability, instead of treating the dispatcher as the sole root cause.

---

## 1. Executive conclusion

The dispatcher contributes **real but bounded** risk:

- **CONFIRMED / REPRODUCED**: it is an admission gate only; failed claims leave candidates; stale `firstSeen` can be reused after TTL; unwithdrawn candidates starve equal-priority senders; multiple `forceClaim()` calls can all return `true`; context changes wipe lanes without revoking an already returned boolean.
- **NOT REPRODUCED in production**: a command sent after ownership loss through an async gap. Every traced claim-to-command path in this pass is a single synchronous JS turn.
- **LIKELY shared causes outside the dispatcher**: live-patch orphan loops, init without `old.stop()`, manual stop-list, target/context invalidation without rollback, and high-priority cleanup gaps.
- **Verdict**: dispatcher cleanup and arbitration defects are plausible amplifiers, not a proven sole root cause. The smallest shared cause consistent with multiple simultaneous failures remains lifecycle/context invalidation without rollback, with orphan timers as a second independent cause.

---

## 2. Shared-state ownership map

| State | Owner / writer | Readers | Conflict risk |
|---|---|---|---|
| `lanes` inside `createCombatDispatcher` (`02-scene.mjs:80-161`) | dispatcher only via `claim/forceClaim/withdraw/status/reset` | all combat callers through `scene.combat` | No external mutation, but no ownership token and no post-admission revalidation. |
| Dispatcher context string (`02-scene.mjs:237-251`) | derived from actor, map, scene, far-scope kind/current/floor | `refreshContext()` `:89-92` | Change clears all lanes; previously admitted callers keep their boolean. |
| `W.KVPV_TH300_RUNNING` | `08-range-evidence` | `71-kiem-khieu-basic.mjs:231`, `84-basic310-universal`, `09-combat-engine.mjs:264` | Boolean can outlive a stopped/reloaded scanner; no dispatcher involvement. |
| `W.KVPV_MODE` | `09-modes` | PVP/basic modules | Mode handoff can outlive a lane claim. |
| Native `combat.target` | native game, reacquire/select helpers | `08`, `09-combat-engine`, `50`, `71`, PVP modules | Target can change after claim; most callers re-read target before cast, but not dispatcher ownership. |
| `W.KVPV_PLAYER_ASK_AT` | `08:2739`, `71:245-246`, watchdog reset `09-modes:676` | skill pacing gates | Shared 50ms/100ms ask window across modules; independent of dispatcher. |
| `KVPV_MOVE_ATTACK` owner/flags | `23-beast-island:893`, movement modules | `08`, `84`, `71` | Movement-lane bypass described in X-07. |
| `KVPV_V1.timers` registry | `runtime-v1.js` | live patch | Registry is not reset on live patch; orphan loops from earlier scheduler audit. |

---

## 3. Findings

### X-01 — Dispatcher protects admission only

**Classification:** `CONFIRMED` mechanism; production command-after-loss `NOT REPRODUCED`.

**Evidence:** `02-scene.mjs:104-141` returns booleans but exposes no token/revoke/revalidate. Callers such as `08-range-evidence.mjs:2631-2636`, `09-combat-engine.mjs:294-343` and `50-companion-combat.mjs:651-783` never call `status()` again before the native command.

**Reproduction:** `KVPV_DISPATCHER_REPRODUCTION.md` R4/R9/R10. With an injected `await`, two admitted callers both reach a mocked command. Without injection, all 25 traced production paths are synchronous.

**Severity:** HIGH as latent risk; MEDIUM for current runtime because no async gap was found.

**Minimal correction:** Do not add a token manager. If an async boundary is ever introduced, add a caller-local `status()` recheck immediately before that native command. Current behavior needs no dispatcher change solely for this finding.

**Regression risk:** A recheck calls `status()`, which prunes expired candidates; that can alter arbitration timing. Apply only to a path with a demonstrated async boundary.

---

### X-02 — Failed `claim()` / `forceClaim()` leaves a candidate

**Classification:** `CONFIRMED` code; `REPRODUCED` R5.

**Evidence:**

```text
02-scene.mjs:110  previous lookup
02-scene.mjs:111  candidate write
02-scene.mjs:112  verdict

02-scene.mjs:125  previous lookup
02-scene.mjs:126  candidate write
02-scene.mjs:127  verdict
```

**Reproduction:** `claim('B',50)` returned `false`, yet `status()` showed `B:50:1200ms`.

**Severity:** MEDIUM.

**Minimal correction:** Move pruning before the `previous` lookup, and delete the just-written candidate when the verdict is `false` and no live previous candidate existed.

**Regression risk:** MEDIUM. Deleting a renewed candidate could remove a legitimate lease. The condition must distinguish "new candidate created by this call" from "existing candidate refreshed by this call".

---

### X-03 — Stale `firstSeen` survives TTL

**Classification:** `CONFIRMED` code path; `REPRODUCED` R2 + control; runtime occurrence `LIKELY`.

**Evidence:** `02-scene.mjs:110-111` reads `previous` before `select()` pruning at `:112 -> :94-96`. If no dispatcher operation occurs after expiry, the expired object is still readable and `firstSeen` is reused.

**Reproduction:** A expired at `1200`, B claimed at `200`, A reclaimed at `1301` with `firstSeen=0` and won immediately. With `status()` at `1201`, A lost that advantage.

**Severity:** MEDIUM.

**Minimal correction:** Prune expired candidates before reading `previous` in both `claim()` and `forceClaim()`.

**Regression risk:** LOW–MEDIUM. A reconnecting sender loses historical priority and may need a fresh settle. That is likely intended but changes arbitration timing.

---

### X-04 — Multiple successful `forceClaim()` owners in one turn

**Classification:** `CONFIRMED` dispatcher behavior; `REPRODUCED` R3; runtime impact `LIKELY`.

**Evidence:** `02-scene.mjs:119-130`. `forceClaim()` checks only its own win condition then backdates `ownerSince`. Callers at `08:3785/3909/3925` and watchdog `09-modes:694`.

**Reproduction:** At `t=260`, `forceClaim(B,80)` and `forceClaim(C,90)` both returned `true`; final owner `C`.

**Severity:** HIGH when the watchdog and movement recovery run near the same tick.

**Minimal correction:** Keep dispatcher semantics unchanged. Extend the existing caller-side guard pattern at `09-modes.mjs:687-688` to any live owner before clearing, instead of adding a new coordinator.

**Regression risk:** HIGH if broadened blindly: a genuinely stuck owner could survive and recovery could stall. Requires verified timeout evidence before changing the guard.

---

### X-05 — Cleanup gaps and TTL-only starvation

**Classification:** `CONFIRMED` code; `REPRODUCED` R1/R6; runtime starvation `LIKELY`.

**Evidence:** 14 claim-only senders listed in `KVPV_CALLER_CLEANUP_MATRIX.md`; `81-tranh-ba-tu-phuong-pvp` has partial cleanup; `09-range-keeper310.mjs:93` is a dead withdrawal.

**Reproduction:** Unwithdrawn owner `A` blocked equal-priority `B` until TTL expiry plus settle. A failed claim also left a candidate.

**Severity:** HIGH for `priority=100` and `priority=80` senders, MEDIUM elsewhere.

**Minimal correction:** Add explicit `withdraw()` in `finally` for the highest-impact claim-only senders first: `08-range-evidence`, `71`, `76`, `78`, `80`, `84`. Remove the dead `09-range-keeper310` withdrawal. Complete `81` cleanup on claim-fail and successful-cast exits.

**Regression risk:** MEDIUM. Immediate release after a cast can allow another sender in the same tick. That is normally correct after command issuance, but must be checked against PVP pacing and `W.KVPV_PLAYER_ASK_AT`.

---

### X-06 — Context invalidation wipes lanes but not caller action

**Classification:** `CONFIRMED` mechanism; `REPRODUCED` R4; production symptom `NOT REPRODUCED`.

**Evidence:** `02-scene.mjs:89-92` clears all lanes on actor/map/scene/far-scope change. No caller rechecks the previously returned boolean.

**Timeline:**

```text
T0 claim(A) returns true
T1 actor/map/far-scope context changes
T2 status()/claim() clears lanes
T3 caller still holds true from T0
```

In production, T0→command is synchronous, so T1 cannot normally occur between them. The risk becomes real with native re-entrancy, live patch, or future async insertion.

**Severity:** HIGH latent, LOW current.

**Minimal correction:** No dispatcher change. Revalidate target/context at the native command boundary only in paths with observed re-entrant hooks.

**Regression risk:** MEDIUM if applied to every path because `status()` mutates arbitration by pruning.

---

### X-07 — Movement-lane bypass

**Classification:** `CONFIRMED` code; runtime conflict `POSSIBLE`.

**Evidence:**

- `23-beast-island.mjs:887` claims **player** lane at priority 85, then calls `mover.moveTo(...)` at `:895` under `KVPV_MOVE_ATTACK` ownership, not a movement-lane claim.
- `85-le-hoi-khu-thu-boss.mjs:78` claims player lane and its local `releaseGuard()` does not release a movement lane.
- `86-dinh-cao-basic-combo.mjs:214/223` claim player lane and use local `restoreMove()`.
- By contrast `08`, `09-combat-engine:261`, `71:222` and `84:125` use the movement lane.

**Severity:** MEDIUM.

**Minimal correction:** Do not reroute in this phase. After authorization, route the specific `moveTo()` calls through the existing movement lane in `scene.combat`, without creating a new mover manager.

**Regression risk:** HIGH. Movement timing, orbit behavior and `KVPV_MOVE_ATTACK` ownership are coupled to boss combat and far-ring recovery.

---

### X-08 — Watchdog preemption can still clear lower-priority owners

**Classification:** `LIKELY`.

**Evidence:** `09-modes.mjs:679-695`. P0-2 guard at `:687-688` preserves live owners with `priority >= 80`; owners below 80 are still withdrawn at `:692` before `forceClaim(...,80)` at `:694`.

**Timeline:**

```text
T0 lower-priority player owner casts in its own synchronous turn.
T1 another tick reports combat_dispatch_wait.
T2 watchdog reads status rows.
T3 watchdog withdraws owners below 80.
T4 watchdog forceClaim('08-range-evidence',80) returns true.
T5 victim's next claim attempt fails; candidate may remain.
```

Important correction to the earlier hypothesis: T0's command has already run by T1, so this is **not** an in-flight command steal. It affects subsequent admissions and can create `combat_dispatch_wait` loops.

**Severity:** HIGH for starvation / repeated wait, MEDIUM for wrong command.

**Minimal correction:** Prefer no dispatcher change. If runtime evidence confirms stall, require a verified stuck owner (`expiresInMs > 0` and no cast progress for a bounded window) before clearing, using existing watchdog state.

**Regression risk:** HIGH. Too strict a guard can block far-ring recovery; too loose a guard repeats the original priority-100 preemption bug.

---

### X-09 — Repeated initialization and orphan loops

**Classification:** `CONFIRMED` from earlier scheduler audit; dispatcher-level `REPRODUCED` R7; end-to-end live patch `NOT RE-RUN` in this pass.

**Evidence:** `KVPV_SCHEDULER_AUDIT.md` S-01 identifies init-time self-arming without `old.stop()` in `11-auto-tianquan`, `17-linh-lung-th`, `31-map-task-radar`, `00-skill-async-observer`, `43-context-brain`; `build.cjs` `prepareUpdate` uses a manual stop-list.

**Reproduction:** R7 shows two dispatcher instances with the same context key can both admit owners. Full module re-initialization was not re-executed here.

**Severity:** HIGH.

**Minimal correction:** Add `old.stop()` to the confirmed modules and extend the existing live-patch stop-list. Do not add a scheduler manager.

**Regression risk:** MEDIUM. Some modules intentionally hand off state; stopping too early could drop a running task.

---

### X-10 — Target invalidation during execution

**Classification:** `POSSIBLE`; `NOT REPRODUCED`.

**Evidence:** `78-tula-pvp` separates target selection from cast across ticks; `09-combat-engine` re-reads `combat.target` and validates target/range/cooldown before casting; `08-range-evidence` rechecks target identity in several loops. No call was observed sending a command to a provably invalid target after claim.

**Severity:** MEDIUM.

**Minimal correction:** Do not change target logic yet. If observed, add one target-identity recheck at the native command site in `78` only.

**Regression risk:** MEDIUM. Extra target reads can trigger native side effects in some hooks.

---

## 4. Correlated failure chain

The most defensible chain across modules is:

```text
claim-only sender leaves candidate (X-05)
  -> equal/higher-priority lane stays occupied up to TTL (X-02/X-03)
  -> other modules report combat_dispatch_wait
  -> watchdog clears lower-priority owners and forceClaims (X-08)
  -> context/target/mode state may already have moved on (X-06/X-10)
  -> orphan timers from repeated init can repeat the sequence with stale closures (X-09)
```

This explains simultaneous abnormalities better than any single dispatcher defect. However, only the first two steps and the forceClaim acceptance are reproduced in isolation; the full chain is **LIKELY**, not proven.

---

## 5. What is explicitly not concluded

- No proof that a real native command was sent after dispatcher ownership was lost.
- No proof that `forceClaim()` caused a wrong target or wrong skill.
- No proof that stale `firstSeen` occurred in the user's live session.
- No claim that scheduler orphan loops are dispatcher bugs; they are an independent shared cause.
- No source changes, no fixes, no priority or timing changes were made.

See `KVPV_MINIMAL_FIX_PLAN.md` for proposed corrections only.
