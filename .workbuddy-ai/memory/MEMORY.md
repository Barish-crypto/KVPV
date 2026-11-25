# KVPV V1 Memory
Daily logs append-only.

## Build
- `esm/modules/*.mjs` source; `npm run build`→FULL/ESM/MANIFEST; `npm test`289; `build-android.cjs`; `live/verify.cjs`. `src/` snapshot; extension loads FULL.
- `compactRuntime` safe joins<=95, no minify; bundler change→buildId. Host rebuild150ms: declare before use, `receive()` try/catch, `__safeInit` errors→`KVPV_INIT_ERRORS`.
- Never `delete window.KVPV_*`; `stop()` clears timers; `publish()` reasserts. `__captureESMFunction`+`api.mjs`; tests `installGlobals()`,`_O$`,`advance(200)`.
- Gates `MAP_SKILL_SWEEP(_COMMIT)`,`GAP_SKILL_RETREAT`,`PLAYER_ASK_AT`,`ENTRY_POLICY.manual`,`EVENT_PRIORITY`. `allowKNB=false`, no fee/GM/forced holy2/3.
- MODE/TH300 stop latches `modeStopping`/`thStopping`; `72` push+continue; `40/55` stubs; `validHolyProcTag(value.holyProcTag)`; self-heal43/12.

## Combat
- `ASK_GAP10`, TH/engine10ms, basic cadence12+TH=12 AND5000ms; PvP77/78/80/81. DPS3/ask cap75ms `round_robin|damage_first`; `08` memo variety.
- Visual `1e9` default, `false`→99, skip attack anims. Burst auto-off/manual1500; never `thAllowed=burstActive||...`.
- Boss server immortal buff31/32, don't fake; optional90 uses learned skills. Companion `farSupport:true` skips range check verified target; opt-out `configure({farSupport:false})`. `KVPV_SKILL_PACKAGE` auto MaThan+transform `.28`.

## Movement/events
- `serverMs=_Sa.svrTime` fallback>12h. Entry62 100ms, ACK real scene change, retry.8→5s soft120, only `event_window_closed` stops, timeout no `attempts++`.
- Move-attack orbit200 arc12 lease `owner(true,radius)`, clamp `min+4..max-3`, yields08/09/84/12/85/23, noPvP.
- Far ON300..310; LL/PV305; **TQ exact306** via `goalFor`; readers00/08/09/11/16/17/04.bdScope. Melee220..260/240 opt-in `configure({enabled:false})` or `__KVPV_FAR_STANDOFF_OFF`; restore `configure({enabled:true})`; keep240.
- TQ stand-still; only08 radial recovery `begin/ringRecovery`1500; cast by distance not native `isValidRange`250. Boss dodge ON: `combat()`→1039, impact1012 marker `skillId*10000`; learn delay, `v120Forecast` top, V12 lifecycle one owner; waypoint side220..260 only melee, radial-side<=325 far, never push goal; cd1600, lead330, `stop()`. Server authority.

## Features
- MaThan09/13/79 all maps; `09` ins+actor; `79` notify optional budget4 doneKey1m; `13` wait1500.
- Xianfu red dot78 building2 collectible[2,3], `b[3]=0`, `b[1]` level, `b[8]` produced; retry blocked60s; no `continue` when `!ready`.
- Beast23 scene48 infinite3,49 phoenix/long; stall=exit once retry15s×8 `gaveUp`. LinhLung922 guard5s ACK `T00G/TdNf`.

## Telemetry
- Dashboard/diagnostics/party/module39 deleted; don't re-enable/read. Bundle `__KVPV_LIVE_BUILD` deterministic.
- Timers `UNIFIED29.timers(false)`, not V1; wake gap+deferred=starvation not page-fixable.
- Focus removed; `keepAwake` lifecycle+idle30s; pump2s; bounded3s; `core.cjs` needs addon reload. `TweenJS` client bug, keep unlimited; `01.setControls` drops obsolete.
