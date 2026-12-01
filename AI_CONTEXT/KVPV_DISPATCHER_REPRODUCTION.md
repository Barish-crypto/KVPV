# KVPV — Dispatcher Reproduction (D-01 / D-04 / D-05)

> Mode: **STRICT READ-ONLY**. No source file, dispatcher rule, timer, priority, lock or caller was modified.
>
> Harness: Node ESM, `globalThis.window = globalThis`, direct import of `createCombatDispatcher` from `esm/modules/02-scene.mjs`, mocked monotonic `now()`, mocked `context()`, `settleMs = 250`, `ttlMs = 1200`. No game command, native hook, real target or patch bundle was used. Every recorded "command" is a local string in the harness.

---

## 1. Source semantics under test

| Location | Behavior |
|---|---|
| `esm/modules/02-scene.mjs:74-78` | `createCombatDispatcher({now, context, settleMs=250, ttlMs=1200})`; validates `ttlMs >= settleMs`. |
| `:80-81` | Internal state: `contextKey`, `lanes`. |
| `:83-87` | `laneFor()` creates `{candidates, owner, ownerSince}` for `player`, `companion`, `movement`. |
| `:89-92` | `refreshContext()` clears **all** lanes whenever `String(context())` changes. |
| `:94-102` | `select()` removes candidates with `expiresAt <= at`, then sorts by `priority desc`, `firstSeen asc`, `sender asc`. Owner change resets `ownerSince = at`. |
| `:104-113` | `claim()` writes the candidate at `:111` **before** `select()` decides the verdict at `:112`. |
| `:110-111` | `previous = lane.candidates.get(sender)` is read **before** `select()` pruning; `firstSeen` is reused when priority is unchanged. |
| `:119-130` | `forceClaim()` repeats the same write-before-verdict order at `:126-127`; backdates `ownerSince = at - settleMs` at `:128`. |
| `:132-141` | `withdraw()` deletes a candidate and re-selects. It returns `false` when the candidate does not exist. |
| `:143-157` | `status()` triggers `select()` and therefore prunes expired candidates. |
| `:159` | `reset()` clears context key and lanes. |
| `:161` | Frozen API is `{claim, forceClaim, withdraw, status, reset}` — no token, revoke, generation or revalidation method. |

---

## 2. Reproduction matrix

| ID | Case | Result | Classification |
|---|---|---|---|
| R1 | Two callers, same lane, equal priority | **REPRODUCED** | Dispatcher-level starvation mechanism |
| R2 | Expired candidate re-entry reuses stale `firstSeen` | **REPRODUCED** | Dispatcher-level arbitration defect |
| R2-CONTROL | Same case with an intervening `status()` after expiry | **REPRODUCED** | Confirms R2 depends on absent pruning |
| R3 | Two `forceClaim()` calls in one timestamp | **REPRODUCED** | Multiple successful preemptions |
| R4 | Context change after successful claim | **REPRODUCED** at dispatcher level | Production command-after-invalidation **NOT REPRODUCED** |
| R5 | Failed `claim()` leaves candidate | **REPRODUCED** | Code-level leak |
| R6 | Missing `withdraw()`, TTL-only cleanup | **REPRODUCED** | Code-level starvation mechanism |
| R7 | Repeated dispatcher construction | **REPRODUCED** for dispatcher instances | Full module re-init **NOT REPRODUCED** |
| R8 | Dead withdrawal | **REPRODUCED** | Benign no-op |
| R9 | Async overlap with artificial `await` | **REPRODUCED** only with injected await | Production overlap **NOT REPRODUCED** |
| R10 | Expired claim used after TTL | **REPRODUCED** only with simulated deferral | Production deferral **NOT REPRODUCED** |

---

## 3. D-04 — candidate lifecycle

### R1 — renewed equal-priority incumbent blocks newcomer

Sequence:

```text
t=0     A claim(50)  -> false; owner=A; firstSeen(A)=0
t=250   A claim(50)  -> true;  candidate(A) renewed to 1450
t=300   B claim(50)  -> false; A wins by firstSeen=0
t=1201  B claim(50)  -> false; A still live until 1450
t=1451  B claim(50)  -> false; A pruned, owner changes to B, fresh settle
t=1701  B claim(50)  -> true
```

Recorded state at `t=300`:

```json
{"owner":"A","settlingMs":0,"candidates":["A:50:1150ms","B:50:1200ms"]}
```

Conclusion: a sender that keeps claiming retains the original `firstSeen`. A newcomer with the same priority cannot take the lane until the incumbent candidate fully expires **and** completes a new settle window. Runtime occurrence is **LIKELY**, not directly observed.

### R2 — stale `firstSeen` survives expiry

Sequence:

```text
t=0     A claim(50)  -> false; firstSeen(A)=0, expiresAt=1200
t=200   B claim(50)  -> false; firstSeen(B)=200, expiresAt=1400
t=1301  A claim(50)  -> true;  owner remains A, settlingMs=0
```

No dispatcher operation ran between `t=200` and `t=1301`, so expired candidate `A` was still present when `claim()` executed `:110`. Because priority was unchanged, `:111` reused `firstSeen = 0`, outranking live `B(firstSeen=200)`.

Recorded state after `t=1301`:

```json
{"owner":"A","settlingMs":0,"candidates":["A:50:1200ms","B:50:99ms"]}
```

Control:

```text
t=1201  status() prunes A; owner becomes B
t=1301  A claim(50) -> false; A now has firstSeen=1301
```

Classification: **REPRODUCED** mechanism; runtime occurrence **LIKELY**, because normal dispatcher traffic usually prunes expired candidates before re-entry.

### R3 — concurrent `forceClaim()`

```text
t=250  A claim(50)       -> true
t=260  B forceClaim(80)  -> true
t=260  C forceClaim(90)  -> true
```

Final lane:

```json
{"owner":"C","settlingMs":0,"candidates":["A:50:1190ms","B:80:1200ms","C:90:1200ms"]}
```

Each `forceClaim()` verifies only that its own call currently wins, then backdates `ownerSince`. Sequential calls in one JS turn can therefore each return `true`; the last/highest priority wins. The P0-2 watchdog guard in `09-modes.mjs:687-688` reduces one caller-side path but does not change this dispatcher behavior.

---

## 4. D-01 — claim-to-command interval

All traced production claim-to-command paths are single synchronous JavaScript turns. Representative paths:

| Claim site | Intermediate work | Native command | Async boundary |
|---|---|---|---|
| `08-range-evidence.mjs:2631` | `selectSkill()` `:2632`, selector check `:2634` | `r.c.combat(id)` `:2636` | none |
| `08-range-evidence.mjs:2659` | `selectSkill()`, radius/allowed check `:2662-2663` | `r.c.combat(id)` `:2664` | none |
| `08-range-evidence.mjs:2690` | `MAP_SKILL_SWEEP` `:2692`, commit `:2693` | `r.c.combat(skill)` `:2698` | none |
| `08-range-evidence.mjs:2736` | selector check `:2737-2738` | `r.c.combat(id)` `:2741` | none |
| `09-combat-engine.mjs:294` | target/range/cooldown validation `:295-341` | `combat.combat(...)` `:343` / `:374` | none; `tick()` at `:236` has no `await` |
| `50-companion-combat.mjs:651` | approach/preview/skill selection `:653-773` | `combat.combat` `:783` | none |
| `84-basic310-universal.mjs:108` | guard/cooldown/skill selection `:109-139` | native cast in same function | none |

Consequence: the classic `claim() -> await -> command` TOCTOU race was **NOT REPRODUCED** in production. Dispatcher ownership is still admission-only because no caller rechecks `status()` before the command, but the current synchronous windows do not expose the gap.

Artificial R9:

```text
A claim -> true; await injected; B claim -> true; both "commands" recorded
```

This proves the mechanism is unsafe if an async boundary is ever introduced; it does **not** prove current instability.

Context case R4:

```text
t=250  claim(A) -> true
context changes to ctx2
status() -> lanes {}
caller still holds the earlier true
```

No production caller was observed holding this boolean across a context change.

---

## 5. D-05 — cleanup behavior

R5 confirms that a failed claim leaves a candidate:

```text
A admitted at t=250
t=300 B claim(50) -> false
status: ["A:50:1150ms", "B:50:1200ms"]
```

This follows source order at `:110-112`: candidate write precedes verdict.

R6 confirms TTL-only cleanup:

```text
A admitted at t=250, never withdrawn
t=400 B claim(50) -> false
status owner = A
```

R8 confirms the dead withdrawal at `09-range-keeper310.mjs:93`:

```text
withdraw('09-range-keeper310') -> false
lanes: {}
```

R7 confirms two dispatcher instances with the same context key can both admit owners. This is a dispatcher-level fact only; full repeated module initialization with orphan loops was established in the earlier scheduler audit, not re-run here.

---

## 6. Answer to the request

- **Are confirmed dispatcher weaknesses connected to instability?** They are capable of producing lane starvation, stale arbitration and preemption, and the code-level mechanisms are reproduced. The specific claim-to-command TOCTOU race is **not** reproduced because current call paths are synchronous.
- **Is dispatcher arbitration the sole cause?** No. Scheduler orphan loops, context invalidation and target/ownership state outside the dispatcher remain independent shared causes.
- **What is proven?** Dispatcher-level mechanisms R1–R8, plus R9/R10 only under artificial deferral.
- **What is not proven?** Real game commands sent after ownership loss, real async overlap, real target-invalidation damage, and runtime starvation attributed to a specific player session.

No fixes were applied. See `KVPV_MINIMAL_FIX_PLAN.md` for proposed corrections only.
