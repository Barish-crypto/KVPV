# Module family merge plan (Abigail 2026-12-22)

> **Historical snapshot:** `04-engine.mjs`, `07-hitrun-compat.mjs` and the TQ113–119 family were deleted in the Singularity cleanup. Current runtime: `AGENTS.md` + `esm/manifest.json`.

Why TQ113/114/115/116 exist: each Thien Quan fix added a new versioned
global instead of editing one module. Debt, not design.

## Inventory (lane11 tree, esm/modules)
- TQ: KVPV_TQ112,113,114,115,117,118,119 (7 globals, all in
  04-engine; TQ112/113 also read by 08-range-evidence). All live:
  each has status/start/stop and internal S._tqNNN state. TQ116 absent.
- V8 family: KVPV_V8 + V81-V86, V861-V881 (27 globals, mostly
  04-engine, several read cross-module). Live, interdependent.
- V9 family: V92,V921,V922,V923,V924 (04-engine). Live.
- BOSS: KVPV_BOSS92, KVPV_BOSS921 (04-engine only). Live.
- EVENTS: EVENTS9 (04), EVENTS13/24/25 (05-event-manager, read by
  00-learning/00-module-scenarios/86/19). Live, cross-module.

## Merge order
1. TQ (done batch 1): canonical KVPV_TQ aggregator, legacy aliases
   kept; panel/schema should list KVPV_TQ only.
2. BOSS92/921 -> KVPV_BOSS_ENGINE alias, then migrate callers.
3. EVENTS9/13/24/25 -> KVPV_EVENTS canonical in 05.
4. V9xx -> KVPV_V9 canonical; V8xx last (largest, cross-module).
Each step: pin behavior before/after, keep alias one release,
remove alias only when grep shows zero readers.

## V-family verdict (2026-12-22, Abigail panel question)
Why added: each V8.x/V9.x layer was a feature plugin registering
tasks into the V8 queue (equip-best V82, free rewards V83/V84/V85,
quest/chest V86, Co Bao V863/V864, ... TQ dodge/telegraph/kite
TQ112-119). Layered because each fix shipped as a new global
instead of editing the previous layer.

| Family | Function | Verdict |
|---|---|---|
| V8 core + V81-V86 | queue + equip/rewards/quest plugins | KEEP, canonical KVPV_V8 |
| V861-V881 | feature layers (Co Bao, coverage, reports, strength...) | KEEP code, hide from panel, alias under V8 |
| V863 | legacy Co Bao, manual-only, V864 owns flow | HIDE panel; remove code only after live check |
| V9/V92x | tower/boss/event layers | KEEP, canonical KVPV_V9 |
| TQ112-119 | dodge/telegraph/geometry/kite/tune | MERGED canonical KVPV_TQ |
| BOSS92/921 | boss engine layers | MERGED canonical KVPV_BOSS_ENGINE |
| EVENTS9/13/24/25 | event managers | MERGE canonical KVPV_EVENTS |
None is dead code: all register tasks or are read cross-module.
Unchecked in panel = not in desktop schema start list, not unused.
