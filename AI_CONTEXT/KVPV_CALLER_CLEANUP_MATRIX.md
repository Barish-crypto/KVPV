# KVPV — Caller Cleanup Matrix (D-05)

> Mode: **STRICT READ-ONLY**. Inventory only; no caller was edited.
>
> Scope: every direct `claim()`, `forceClaim()` and `withdraw()` through `W.KVPV.core.scene.combat` in `esm/modules/*.mjs`.

---

## 1. Inventory totals

| Operation | Call sites | Notes |
|---|---:|---|
| `claim()` | 22 | 14 distinct senders; some senders claim more than one channel. |
| `forceClaim()` | 4 | Three movement recovery senders in `08`, one player watchdog sender in `09-modes`. |
| `withdraw()` | 6 | Three guaranteed movement cleanups, one partial player cleanup, one dead call, one watchdog loop. |

Cleanup classes:

| Class | Count | Senders |
|---|---:|---|
| `forceClaim` + guaranteed `withdraw` in `finally` | 3 | `08-far-ring-recovery`, `08-centre-tap`, `08-centre-tap-exit` |
| Partial explicit cleanup | 1 | `81-tranh-ba-tu-phuong-pvp` |
| No dispatcher cleanup; TTL only | 14 | listed in section 3 |
| Dead withdrawal, no matching claim | 1 | `09-range-keeper310` |
| Dynamic cleanup loop | 1 | `09-modes` watchdog |

---

## 2. Full caller-to-withdraw matrix

| Sender | Claim sites | Force sites | Withdraw sites | Cleanup guarantee | Failed-operation leftovers |
|---|---:|---:|---:|---|---|
| `08-range-evidence` | `08-range-evidence.mjs:2631,2659,2690,2736` | `09-modes.mjs:694` (watchdog) | 0 | **No explicit cleanup** | Selector mismatch / early return leaves candidate. Watchdog force may add another candidate. |
| `08-far-ring-recovery` | 0 | `:3785` | `:3811` | **Yes**, `finally` at `:3810-3812` | If `forceClaim()` itself returns false, `:126` still wrote a candidate and `:3811` is skipped. |
| `08-centre-tap` | 0 | `:3909` | `:3915` | **Yes**, `finally` at `:3912-3915` | Same false-`forceClaim` caveat. |
| `08-centre-tap-exit` | 0 | `:3925` | `:3935` | **Yes**, `finally` at `:3928-3935` | Same false-`forceClaim` caveat. |
| `09-combat-engine` | `09-combat-engine.mjs:261` (movement), `:294` (player) | 0 | 0 | **No explicit cleanup** | Failed claim writes candidate; range/cooldown exits keep it. |
| `09-modes` watchdog | 0 | `:694` | `:692` (loop over `status()` rows) | **Partial** | Guard at `:687-688` skips live owner `priority >= 80`; lower-priority rows are removed. A failed `forceClaim()` can leave its own candidate. |
| `09-range-keeper310` | 0 | 0 | `:93` | Dead call | `withdraw()` returns `false`; no lane is created. |
| `12-basic-outside` | `:860` | 0 | 0 | **No explicit cleanup** | `release()` at `:860` is a local guard, not dispatcher. Skill-not-ready return at `:864` leaves candidate. |
| `23-beast-island` | `:887` | 0 | 0 | **No explicit cleanup** | Local `releaseBasicGuard()` is not dispatcher cleanup; range/position exits leave candidate. |
| `50-companion-combat` | `:651` (companion) | 0 | 0 | **No explicit cleanup** | Approach/skill-selection exits leave companion candidate. |
| `71-kiem-khieu-basic` | `:222` (movement), `:237` (player) | 0 | 0 | **No explicit cleanup** | Movement claim survives yields at `:231-235`; player claim survives many early returns. |
| `76-trutien-pvp-support` | `:138` (companion) | 0 | 0 | **No explicit cleanup** | Config/target/range exits at `:143-149` leave candidate. |
| `76-trutien-pvp` | `:358` | 0 | 0 | **No explicit cleanup** | Missing/basic/cooldown exits leave candidate. |
| `77-strongest-team-pvp` | `:148` | 0 | 0 | **No explicit cleanup** | Native/cooldown/target exits at `:149-153` leave candidate. |
| `78-tula-pvp` | `:255` | 0 | 0 | **No explicit cleanup** | `release()` at `:240` restores movement/dodge only; role/guard exits leave candidate. |
| `80-tienma-quyetchien-pvp` | `:251` | 0 | 0 | **No explicit cleanup** | `restoreMove()` is not dispatcher cleanup. |
| `81-tranh-ba-tu-phuong-pvp` | `:163` | 0 | `:147` | **Partial** | Claim-fail path `:163-165` does **not** call `releaseDispatch()`. Successful cast path `:188` returns without `releaseDispatch()`. Many early exits after claim do call it (`:167-175`, `:183-187`). |
| `84-basic310-universal` | `:108` (player), `:125` (movement) | 0 | 0 | **No explicit cleanup** | Both lanes rely on TTL. |
| `85-le-hoi-khu-thu-boss` | `:78` | 0 | 0 | **No explicit cleanup** | `releaseGuard()` is local; candidate survives. |
| `86-dinh-cao-basic-combo` | `:214`, `:223` | 0 | 0 | **No explicit cleanup** | Both claims rely on TTL. |

---

## 3. Confirmed dead and missing cleanup

### Dead withdrawal — `09-range-keeper310.mjs:93`

```js
function withdrawDispatch(){try{W.KVPV?.core?.scene?.combat?.withdraw?.('09-range-keeper310');}catch(e){S.error=String(e?.message??e);}}
```

No `claim()` or `forceClaim()` uses sender `09-range-keeper310`. Reproduced in isolation in `KVPV_DISPATCHER_REPRODUCTION.md` R8: the call returns `false` and creates no lane. This is benign but misleading.

### Missing cleanup — 14 senders

`08-range-evidence`, `09-combat-engine`, `12-basic-outside`, `23-beast-island`, `50-companion-combat`, `71-kiem-khieu-basic`, `76-trutien-pvp-support`, `76-trutien-pvp`, `77-strongest-team-pvp`, `78-tula-pvp`, `80-tienma-quyetchien-pvp`, `84-basic310-universal`, `85-le-hoi-khu-thu-boss`, `86-dinh-cao-basic-combo`.

All leave dispatcher candidates until TTL expiry or context change. Reproduced consequences:

- R1: renewed equal-priority candidate starves newcomer.
- R6: unwithdrawn owner blocks a newcomer for the full TTL.
- R5: even a **failed** claim leaves a candidate.

### Partial cleanup — `81-tranh-ba-tu-phuong-pvp`

`releaseDispatch()` at `:147` exists but is not unconditional. The claim-fail path at `:163-165` and successful transform/cast path at `:188` both return without it. This sender also uses priority `100`, so a leftover candidate has high arbitration impact.

### Guaranteed cleanup — three movement recovery senders

`08-far-ring-recovery`, `08-centre-tap` and `08-centre-tap-exit` place `withdraw()` in `finally`. The remaining caveat is source order in `forceClaim()`: a false verdict at `:127` still leaves the candidate written at `:126`, and these callers skip withdrawal when ownership was not acquired.

---

## 4. Classification

| Finding | Classification | Evidence |
|---|---|---|
| Failed `claim()` leaves candidate | **CONFIRMED** code, **REPRODUCED** R5 | `02-scene.mjs:110-112` |
| Missing withdrawals on 14 senders | **CONFIRMED** code | caller matrix above |
| Dead withdrawal | **CONFIRMED** code, **REPRODUCED** R8 | `09-range-keeper310.mjs:93` |
| Partial cleanup on priority-100 sender | **CONFIRMED** code | `81:147,163-165,188` |
| Runtime starvation from leftovers | **LIKELY**, not session-reproduced | R1/R6 plus priority ties |
| Wrong command from leftover candidate | **NOT REPRODUCED** | all traced claim-to-command paths are synchronous; no target-side evidence |

---

## 5. Consequence for stability

Cleanup gaps alone do not send wrong commands. They can:

1. keep a stale high-priority candidate alive for up to `1200ms`;
2. starve a legitimate same-priority sender until TTL expiry plus settle;
3. make `combat_dispatch_wait` more frequent, which triggers the `09-modes` watchdog;
4. increase the chance that the watchdog's forced claim at `:694` clears a lower-priority owner.

That chain is a plausible contributor to intermittent "nothing casts / wrong subsystem owns the lane" behavior, but the final runtime step is **LIKELY**, not proven.

No fixes were applied. Proposed smallest corrections are in `KVPV_MINIMAL_FIX_PLAN.md`.
