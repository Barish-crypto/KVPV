# KVPV V1 Project Memory

## Architecture
- 129 ESM modules in `esm/modules/`, bundled via `build.cjs` into `KVPV_V1_FULL.js` (~82K lines)
- Rust/WASM core (`rust-core/src/lib.rs`) embedded as Base64 in JS bundle
- Edge browser extension (Manifest V3) using Chrome DevTools Protocol
- Node.js test runner: `node --test tests/*.test.mjs` (or `npm test`)
- Build: `npm run build`

## Key Module Patterns
- Modules use `__captureESMFunction(fn, name)` wrapper (passthrough, sets function name)
- Modules set their API on `window` (e.g., `W.KVPV_TQ_MA_THAN = Object.freeze({...})`)
- `api.mjs` provides getters like `getKVPV_TQ_MA_THAN()` → `globalThis.KVPV_TQ_MA_THAN`
- Tests must use `installGlobals()` pattern to mock `globalThis.window` and other globals
- When multiple modules register 100ms timers, tests must track timer count to find the right one

## Important Globals
- `KVPV_MAP_SKILL_SWEEP` — gate function returning selected skill ID or -1
- `KVPV_MAP_SKILL_SWEEP_COMMIT` — commit function
- `KVPV_GAP_SKILL_RETREAT` — retreat function
- `KVPV_PLAYER_ASK_AT` — timestamp of last player ask (100ms gap gate)
- `KVPV_ENTRY_POLICY.manual` — true when user is manually controlling
- `KVPV_EVENT_PRIORITY.hold()` — true when a higher-priority event is active

## Key Constants (09-combat-engine.mjs)
- `basicSkillIds = new Set([8001,8002,8003,8004,8005])`
- `basicFastPollReasons = new Set([...fastPollReasons, 'native_cooldown', 'native_cooldown_unknown'])`
- `fastPollReasons = new Set(['native_cast_requested', ...])`
- Poll intervals: basic=1ms, fast=4ms, default=16ms

## Test Writing Notes
- Mock window object must use `_O$` (with dollar sign) not `_O` for `_Ba._rJ._O$.ins`
- Transform path needs `advance(200)` to pass `ask_gap_100` gate
- Ma Than module's `scope()` checks actor ID validity, not target validity

## KNB Spending Audit (Complete)
- `KVPV_SPENDING_POLICY.allowKNB = false` — central gate in `00-spending-policy.mjs`, frozen
- `INSPIRE_KNB_MAPS = new Set()` in `20-daily-trial.mjs` — empty, no maps authorized for KNB inspire
- `disableNativeKnbInspire()` actively disables native auto-KNB-inspire panels
- ALL 129 modules report `allowKNB: false` in their status objects
- No module sets `allowKNB: true` anywhere in the codebase
- Red-dot RPC handlers (rankPet, rankRide, riseMgcShow, etc.) all check `bag.getItemCountById(item) >= need` before calling
- `promoteKeepsakeRank` explicitly rejects KNB item 90140001
- `c_sendXunBao(0,true,false,type,false)` — only free first attempt
- `13-transform-skills.mjs` line 205: comment "Only call the original FREE-strength native button, never buy strength or use KNB"
- `79-mathan-rage.mjs` line 5: "Không mua và không gọi BuyTransformingStrength"
- No `buyStrength|buyRage|buyEnergy|buyTimes|buyTicket|buyItem|addBuyTimes|purchaseItem|payFor` calls found
- No `BuyTransformingStrength` calls found (only mentioned in comments)
- `22-confirm-popups.mjs` detects paid text patterns and leaves for manual confirmation
- Game protocol sends: TocT, TBhT, Tmei, TWeb, TBhu, TdKp, TXio — all free/material-only operations
- **CRITICAL FIX**: `disableBulkBless()` was setting `bollZiDong`/`_bolZD` to `true` before calling `rankRide()`/`rankPet()`. When `true`, game client auto-buys missing upgrade stones with KNB. Fixed to set `false` instead. Also removed `bulkBless` bypass in `eligible` check for mountState(12) and linhThuState(3) — now requires `have >= need` strictly. Tick loop checks `.ready` before continuing bulk-bless cycles.
