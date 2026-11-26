# KVPV Memory
Daily append-only details live in `YYYY-MM-DD.md`; this file keeps durable invariants only.

## Build / safety
- Source of truth `esm/modules/*.mjs`; `npm run build` writes FULL/ESM/MANIFEST, `build-android.cjs` writes Android artifacts, `live/verify.cjs` checks the live bundle. `src/` is a snapshot only; extension loads FULL.
- `compactRuntime` joins lines at safe boundaries (<=95 chars) but never full-minifies. Build ID is deterministic from source. Host rebuilds ~150 ms after watched saves: declare variables before use, wrap `receive()` in try/catch, boot via `__safeInit` so errors land in `window.KVPV_INIT_ERRORS`.
- Never `delete window.KVPV_*`; `stop()` only clears timers and `publish()` reasserts globals. Use `__captureESMFunction` + `api.mjs`; tests use `installGlobals()`, `_O$`, `advance(200)`.
- Hard policy: **no KNB**, no fee/GM actions, no forced holy proc variety 2/3. Preserve `allowKNB=false`. Keep gates `MAP_SKILL_SWEEP(_COMMIT)`, `GAP_SKILL_RETREAT`, `PLAYER_ASK_AT`, `ENTRY_POLICY.manual`, `EVENT_PRIORITY`.
- `KVPV_MODE.stop()` / `KVPV_TH300.stop()` call each other: keep latches `modeStopping` and `thStopping`. Module `72` must `pendingModules.push(file); continue;`. Keep `40/55` idle stubs and self-heal `43.resetProfile()` / `12.resetAdaptive()`.

## Combat
- `KVPV_ASK_GAP_MS=500` default, clamp `1..5000`; console overrides allowed (`=2000` slower, `=8` old fast). TH/engine scan follows the gap; basic cadence 12 plus TH policy = 12 basics AND 5000 ms. PvP pools stay separate (`77/78/80/81`). DPS: three candidates per ask window, pacer cap 75 ms, `round_robin|damage_first`; `08` memoizes skill variety.
- Visual tween `1e9` (`false` -> 99); skip movement/idle/death/attack animations. Auto burst is off; manual burst uses `burstThGapMs=1500`, never bypass TH policy with `burstActive||...`.
- Server owns boss immortality (`attr_buff` 31/32, errors 133092/133093); do not fake it. Opt-in self-invincibility `90` uses learned skills only.
- Companion `farSupport:true` skips native range only after verified monster target; `configure({farSupport:false})` opts out. Skill package `.29` auto-adds Ma Thần + Biến Thân. Explicit `companionRole:'main'|'clone'` wins over `profileSource`. Disconnect-safe budgets: main 24/s, clone 10/s, castsPerPoll 4/1, minGap 0, Thần Thú 6/3 at 15 ms. Player stays ~10/s; do not restore 80/s companion budget.

## Movement / events
- `serverMs()` uses `_Sa.svrTime` (fallback if >12 h off). Entry `62`: 100 ms poll, ACK requires real scene change, retry 0.8->5 s, soft 120 tries, only `event_window_closed` stops, timeout must not increment `attempts`.
- Move-attack orbit 200 ms / arc 12 deg needs lease `owner(true,radius)`, radius clamped `min+4..max-3`; yields to `08/09/84/12/85/23`, never PvP.
- Far-ring cast band `300..310`; exact waypoints: Thiên Quan `306`, Linh Lung / Phù Văn `307` via `goalFor`. Readers: `00/08/09/11/16/17/04`. Melee `220..260 / goal 240` is opt-in with `configure({enabled:false})` or `__KVPV_FAR_STANDOFF_OFF`; restore with `configure({enabled:true})`.
- All three far scopes stand still; `08` radial recovery 1500 ms to live goal. Waypoint epsilon `.001`, cast gate uses `tqCastBand()` (band +/-5), not native `isValidRange()` 250. No SCAN/STRICT extras.
- Boss dodge: native `combat(skillId)` -> publish `1039`, impact `1012` marker `skillId*10000`; learn delay, `v120Forecast` high priority, V12 single owner. Side-dominant in `220..260` only for melee; radial <=325 for far 305/307. Cooldown 1600 ms, lead 330 ms, `KVPV_BOSS_DODGE.stop()` disables. Server remains authority.

## Features
- Ma Thần `09/13/79`: all maps, no scene check; `09` needs `_Ba._s3._ZJ.ins` + actor; `79` notify optional, budget 4/cycle, doneKey 1 min; `13` gate 1500 ms.
- Thiên Quan focus ON blocks Linh Lung/Phù Văn; `KVPV_TQ_FOCUS.configure({enabled:false})` restores. Three TQ waves auto-press native `m.auto=true` via `KVPV_TQ_AUTO_CONTROL`; explicit stop still wins.
- Xianfu furnace: red dot 78, building 2, collectible `[2,3]`, `b[3]===0`, `b[1]` level, `b[8]` produced; blocked retries after 60 s; do not `continue` on `!ready`.
- Beast `23`: scene 48 infinite (3 bosses), scene 49 floor 2 (Phượng Huyết / Long Phách / boss). Infinite run is a 3-hour entry cycle; Long Phách may wait 60 s, exit, then re-enter. Linh Lung 922 guard 5 s, ACK `T00G/TdNf`.

## Telemetry / UI
- Dashboard, report pipeline, diagnostics writer, party relay, and module `39` were deleted; do not re-enable. Bundle is identifiable by `window.__KVPV_LIVE_BUILD`.
- Use `KVPV_UNIFIED29.timers(false)`, not `KVPV_V1.timers.status()`. Large wake gap + rising `deferredDueCallbacks` means scheduler starvation, not callback cost.
- Focus features removed; keep lifecycle `keepAwake` + idle 30 s, pump 2 s bounded 3 s. `core.cjs` needs addon reload. Keep TweenJS unlimited and `01.setControls` dropping obsolete controls.
