# KVPV Memory
Daily append-only.

## Build
- `esm/modules/*.mjs` source; build→FULL/ESM/MANIFEST; tests295; `build-android.cjs`; `live/verify.cjs`. `src/` snapshot; ext loads FULL.
- `compactRuntime` joins<=95, no minify; bundler→buildId. Host rebuild150ms: declare first, `receive` try/catch, `__safeInit`→`KVPV_INIT_ERRORS`.
- Never `delete window.KVPV_*`; `stop()` clears timers; `publish()` reasserts. `__captureESMFunction`+`api.mjs`; tests `installGlobals()`,`_O$`,`advance(200)`.
- Gates `MAP_SKILL_SWEEP(_COMMIT)`,`GAP_SKILL_RETREAT`,`PLAYER_ASK_AT`,`ENTRY_POLICY.manual`,`EVENT_PRIORITY`. **CẤM KNB**, fee/GM/forced holy2/3.
- MODE/TH300 stop latches `modeStopping`/`thStopping`; `72` push+continue; `40/55` stubs; `validHolyProcTag(value.holyProcTag)`; self-heal43/12.

## Combat
- `ASK_GAP=2000ms` default, clamp1..5000, live console override (`=3000` slower, `=8` old fast); TH/engine scan follows gap, cadence12+TH=12 AND5000ms; PvP77/78/80/81. DPS3/ask cap50ms `round_robin|damage_first`; `08` memo variety.
- Visual `1e9` default, `false`→99, skip attack anims. Burst auto-off/manual1500; never `thAllowed=burstActive||...`.
- Boss server immortal31/32; don't fake; opt90 learned skills. Companion `farSupport:true` skips verified-target range; opt-out `configure({farSupport:false})`. `SKILL_PACKAGE` auto MaThan+transform `.28`. Profile field `companionRole:'main'|'clone'` is explicit and wins over `profileSource`; clone keeps 97 modules but CLONE_SAFE. Disconnect-safe cast budget v`.29`: main 24/s, clone 10/s, castsPerPoll 4/1, minGap0, thanThu 6/3 at 15ms. Player stays ~10/s; don't raise companion budget back to 80.

## Movement/events
- `serverMs=_Sa.svrTime` fallback>12h. Entry62 100ms, ACK real scene change, retry.8→5s soft120, only `event_window_closed` stops, timeout no `attempts++`.
- Move-attack orbit200 arc12 lease `owner(true,radius)`, clamp `min+4..max-3`, yields08/09/84/12/85/23, noPvP.
- Far cast band300..310; **TQ exact306 / LL+PV exact307** via `goalFor`; readers00/08/09/11/16/17/04. Melee220..260/240 opt-in `configure({enabled:false})`/`__KVPV_FAR_STANDOFF_OFF`; restore `configure({enabled:true})`.
- All 3 far scopes stand-still; 08 radial recovery1500 to live goal; exact waypoint epsilon .001, cast band ±5 inside band (`tqCastBand`), not native `isValidRange`250; no SCAN/STRICT extras. Boss dodge: `combat()`→1039, impact1012 marker `skillId*10000`; learn delay, `v120Forecast` top, V12 one owner; side220..260 melee, radial<=325 far; cd1600, lead330, `stop()`. Server authority.

## Features
- MaThan09/13/79 all maps; `09` ins+actor; `79` notify opt budget4 doneKey1m; `13` wait1500.
- TQ focus ON blocks LL/PV; `KVPV_TQ_FOCUS.configure({enabled:false})` restores. TQ 3 waves → `KVPV_TQ_AUTO_CONTROL` sets native `m.auto=true`; explicit stop still wins.
- Xianfu red dot78 building2 collectible[2,3], `b[3]=0`, `b[1]` level, `b[8]` produced; retry blocked60s; no `continue` when `!ready`.
- Beast23 scene48 infinite3,49 phoenix/long; stall=exit once retry15s×8 `gaveUp`. LinhLung922 guard5s ACK `T00G/TdNf`.

## Telemetry
- Dashboard/diagnostics/party/module39 deleted; don't re-enable. Bundle `__KVPV_LIVE_BUILD` deterministic.
- Timers `UNIFIED29.timers(false)`, not V1; wake gap+deferred=starvation.
- Focus removed; `keepAwake` lifecycle+idle30s; pump2s,bounded3s; `core.cjs` needs addon reload. `TweenJS` client bug, keep unlimited; `01.setControls` drops obsolete.
