# Module family merge plan (Abigail 2026-12-22)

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
